-- Record only future withdrawal transitions. Do not copy payout data or notes.
create table public.spl_withdrawal_events (
  id bigint generated always as identity primary key,
  request_id uuid not null,
  member_id uuid not null,
  actor_id uuid,
  previous_status text,
  status text not null,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.spl_withdrawal_events enable row level security;
revoke all on public.spl_withdrawal_events from public, anon, authenticated;
create index spl_withdrawal_events_recent on public.spl_withdrawal_events(created_at desc,id desc);

create function public.spl_record_withdrawal_event() returns trigger
language plpgsql security definer set search_path = pg_catalog,pg_temp as $$
begin
  if tg_op='INSERT' or old.status is distinct from new.status then
    insert into public.spl_withdrawal_events(request_id,member_id,actor_id,previous_status,status)
    values(new.id,new.user_id,auth.uid(),case when tg_op='UPDATE' then old.status end,new.status);
  end if;
  return new;
end $$;
revoke all on function public.spl_record_withdrawal_event() from public,anon,authenticated;
create trigger spl_withdrawal_transition after insert or update of status on public.withdrawal_requests
for each row execute function public.spl_record_withdrawal_event();

create function public.spl_admin_monitor(p_view text,p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = pg_catalog,pg_temp as $$
declare result jsonb;
begin
  if public.is_account_active() is not true or not exists (
    select 1 from public.user_roles r where r.id=auth.uid() and r.role in ('admin','super_admin')
  ) then raise exception 'Active admin required' using errcode='42501'; end if;
  if p_offset is null or p_offset<0 then raise exception 'Invalid offset' using errcode='22023'; end if;
  if p_view='security' then
    select jsonb_agg(t order by t.created_at desc,t.id desc) into result from (
      select e.id,e.created_at,left(e.event_type,80) as event_type,left(e.status,40) as status
      from public.security_audit_logs e order by e.created_at desc,e.id desc limit 21 offset p_offset
    ) t;
  elsif p_view='history' then
    select jsonb_agg(t order by t.created_at desc,t.id desc) into result from (
      select e.id,e.request_id,e.created_at,e.previous_status,e.status,
        m.public_uid as member_code,a.public_uid as actor_code,
        case when e.actor_id is null then 'System' when e.actor_id=e.member_id then 'Member' else 'Operator' end as actor_type
      from public.spl_withdrawal_events e
      left join public.profiles m on m.id=e.member_id
      left join public.profiles a on a.id=e.actor_id
      order by e.created_at desc,e.id desc limit 21 offset p_offset
    ) t;
  elsif p_view='flags' then
    with candidates as (
      select w.id as request_id,w.created_at,w.status,w.amount,p.public_uid as member_code,
        stats.requests_24h,stats.refunds_7d,
        exists(select 1 from public.bank_account_audit_logs b
          where b.action='approved' and b.user_id=w.user_id and b.new_bank_account_id=w.bank_account_id
          and b.created_at between w.created_at - interval '24 hours' and w.created_at) as recent_bank
      from public.withdrawal_requests w
      left join public.profiles p on p.id=w.user_id
      cross join lateral (
        select count(*) filter(where x.created_at >= now()-interval '24 hours') as requests_24h,
          count(*) filter(where x.refunded_at >= now()-interval '7 days' and x.status in ('rejected','failed')) as refunds_7d
        from public.withdrawal_requests x where x.user_id=w.user_id
      ) stats
      where w.status in ('pending','processing')
    )
    select jsonb_agg(t order by t.created_at desc,t.request_id desc) into result from (
      select * from candidates where requests_24h>=3 or refunds_7d>=2 or recent_bank
      order by created_at desc,request_id desc limit 21 offset p_offset
    ) t;
  else raise exception 'Unknown monitor view' using errcode='22023'; end if;
  return coalesce(result,'[]'::jsonb);
end $$;
revoke all on function public.spl_admin_monitor(text,integer) from public,anon,authenticated;
grant execute on function public.spl_admin_monitor(text,integer) to authenticated;
