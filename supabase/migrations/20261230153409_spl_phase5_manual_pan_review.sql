-- Track voluntary PAN self-check reporting separately from trusted provider verification.
-- Never store PAN, DOB, names, OTPs, images, or provider tokens here.
alter table public.spl_kyc_cases
  add column manual_result text,
  add column manual_reported_at timestamptz,
  add column manual_review_status text not null default 'not_submitted',
  add column manual_reviewed_at timestamptz,
  add column manual_reviewed_by uuid references auth.users(id) on delete set null,
  add constraint spl_kyc_manual_state_check check (
    (manual_review_status = 'not_submitted' and manual_result is null and manual_reported_at is null
      and manual_reviewed_at is null and manual_reviewed_by is null)
    or (manual_result is not null and manual_result in ('match_reported','issue_reported')
      and manual_reported_at is not null and (
        (manual_review_status = 'awaiting_review' and manual_reviewed_at is null and manual_reviewed_by is null)
        or (manual_review_status in ('reviewed','follow_up') and manual_reviewed_at is not null)
      ))
  );
create index spl_kyc_manual_queue_idx on public.spl_kyc_cases (manual_review_status, manual_reported_at desc, request_id)
  where manual_review_status <> 'not_submitted';

-- Extend the existing owned-request RPC; all prior actions/response fields remain supported.
create or replace function public.spl_kyc_self(p_action text default 'status')
returns jsonb language plpgsql security definer set search_path = pg_catalog,pg_temp as $$
declare uid_ uuid:=auth.uid(); c public.spl_kyc_cases%rowtype;
begin
  if uid_ is null or public.is_account_active() is not true then
    raise exception 'Active account required' using errcode='42501';
  end if;
  if p_action='request' then
    insert into public.spl_kyc_cases(user_id) values(uid_) on conflict(user_id) do nothing;
  elsif p_action='cancel' then
    delete from public.spl_kyc_cases where user_id=uid_ and attempt is null;
  elsif p_action in ('report_match','report_issue') then
    update public.spl_kyc_cases
      set manual_result=case when p_action='report_match' then 'match_reported' else 'issue_reported' end,
          manual_reported_at=clock_timestamp(),manual_review_status='awaiting_review',
          manual_reviewed_at=null,manual_reviewed_by=null
      where user_id=uid_ and pan_status in ('required','rejected')
        and manual_review_status in ('not_submitted','follow_up');
    if not found then raise exception 'No eligible request; refresh your KYC status' using errcode='55000'; end if;
  elsif p_action is distinct from 'status' then
    raise exception 'Invalid action' using errcode='22023';
  end if;
  select * into c from public.spl_kyc_cases where user_id=uid_;
  return jsonb_build_object('user_id',uid_,'request_id',c.request_id,'requested_at',c.requested_at,
    'acknowledged_at',c.acknowledged_at,'pan_status',coalesce(c.pan_status,'required'),
    'face_status',coalesce(c.face_status,'locked'),'checked_at',c.checked_at,
    'manual_result',c.manual_result,'manual_reported_at',c.manual_reported_at,
    'manual_review_status',coalesce(c.manual_review_status,'not_submitted'),
    'manual_reviewed_at',c.manual_reviewed_at);
end $$;
revoke execute on function public.spl_kyc_self(text) from public,anon;
grant execute on function public.spl_kyc_self(text) to authenticated;

-- Privileged implementation in non-exposed schema. The public RPC is SECURITY INVOKER.
-- Both entry points check the session's active administrator role inside the implementation.
create schema spl_phase5_private;
revoke all on schema spl_phase5_private from public,anon,authenticated;
grant usage on schema spl_phase5_private to authenticated;
create function spl_phase5_private.kyc_admin_review(
  p_offset integer, p_filter text, p_action text, p_request_id uuid, p_reported_at timestamptz
) returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare actor uuid:=auth.uid(); result jsonb;
begin
  if actor is null or not exists (
    select 1 from public.user_roles r join public.profiles p on p.id=r.id
    where r.id=actor and r.role in ('admin','super_admin') and p.account_status='active'
  ) then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_filter is null or p_filter not in ('all','awaiting_review','reviewed','follow_up')
    or p_action is null or p_action not in ('list','acknowledge','reviewed','follow_up')
    or p_offset is null or p_offset<0 or p_offset>1000000
  then raise exception 'Invalid queue parameters' using errcode='22023'; end if;
  if p_action='list' and (p_request_id is not null or p_reported_at is not null) then
    raise exception 'Invalid list parameters' using errcode='22023';
  elsif p_action='acknowledge' then
    if p_request_id is null or p_reported_at is not null then
      raise exception 'Invalid acknowledgement parameters' using errcode='22023'; end if;
    update public.spl_kyc_cases set acknowledged_at=now(),acknowledged_by=actor
      where request_id=p_request_id and acknowledged_at is null;
  elsif p_action in ('reviewed','follow_up') then
    if p_request_id is null or p_reported_at is null then
      raise exception 'Report reference and timestamp required' using errcode='22023'; end if;
    -- Optimistic concurrency: a stale admin action cannot review a newer submission.
    update public.spl_kyc_cases set manual_review_status=p_action,
      manual_reviewed_at=clock_timestamp(),manual_reviewed_by=actor,
      acknowledged_at=coalesce(acknowledged_at,now()),
      acknowledged_by=coalesce(acknowledged_by,actor)
      where request_id=p_request_id and manual_review_status='awaiting_review'
        and manual_reported_at=p_reported_at;
    if not found then raise exception 'Report changed; refresh the queue' using errcode='55000'; end if;
  end if;
  select coalesce(jsonb_agg(to_jsonb(q) order by q.priority,q.sort_at desc,q.request_id),'[]'::jsonb) into result
  from (
    select c.request_id,p.public_uid::text as member_code,c.requested_at,c.acknowledged_at,
      c.pan_status,c.face_status,c.manual_result,c.manual_reported_at,c.manual_review_status,c.manual_reviewed_at,
      case when c.manual_review_status='awaiting_review' then 0 else 1 end as priority,
      coalesce(c.manual_reported_at,c.requested_at) as sort_at
    from public.spl_kyc_cases c join public.profiles p on p.id=c.user_id
    where p_filter='all' or c.manual_review_status=p_filter
    order by priority,sort_at desc,c.request_id limit 21 offset p_offset
  ) q;
  return result;
end $$;
revoke execute on function spl_phase5_private.kyc_admin_review(integer,text,text,uuid,timestamptz) from public,anon,authenticated;
grant execute on function spl_phase5_private.kyc_admin_review(integer,text,text,uuid,timestamptz) to authenticated;

create function public.spl_kyc_admin_review(
  p_offset integer default 0, p_filter text default 'all', p_action text default 'list',
  p_request_id uuid default null, p_reported_at timestamptz default null
) returns jsonb language sql security invoker set search_path=pg_catalog,pg_temp as $$
  select spl_phase5_private.kyc_admin_review(p_offset,p_filter,p_action,p_request_id,p_reported_at);
$$;
revoke execute on function public.spl_kyc_admin_review(integer,text,text,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.spl_kyc_admin_review(integer,text,text,uuid,timestamptz) to authenticated;
notify pgrst,'reload schema';
