-- Request tracking and Cashfree hosted PAN status. No PAN, images or provider links stored.
create table public.spl_kyc_cases (
  user_id uuid primary key references auth.users(id) on delete cascade,
  request_id uuid unique not null default gen_random_uuid(),
  requested_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  acknowledged_by uuid references auth.users(id) on delete set null,
  pan_status text not null default 'required' check(pan_status in ('required','pending','verified','rejected')),
  face_status text not null default 'locked' check(face_status in ('locked','required','pending','verified','rejected')),
  attempt uuid unique,
  consent_at timestamptz,
  checked_at timestamptz,
  check(pan_status='verified' or face_status='locked'),
  check(pan_status='required' or (attempt is not null and consent_at is not null))
);
create index spl_kyc_queue on public.spl_kyc_cases(requested_at desc,request_id);
alter table public.spl_kyc_cases enable row level security;
revoke all on public.spl_kyc_cases from public,anon,authenticated;
grant select,update on public.spl_kyc_cases to service_role;

create function public.spl_kyc_self(p_action text default 'status')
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
  elsif p_action is distinct from 'status' then
    raise exception 'Invalid action' using errcode='22023';
  end if;
  select * into c from public.spl_kyc_cases where user_id=uid_;
  return jsonb_build_object('user_id',uid_,'request_id',c.request_id,'requested_at',c.requested_at,
    'acknowledged_at',c.acknowledged_at,'pan_status',coalesce(c.pan_status,'required'),
    'face_status',coalesce(c.face_status,'locked'),'checked_at',c.checked_at);
end $$;

create function public.spl_kyc_admin(p_offset integer default 0,p_ack uuid default null)
returns table(request_id uuid,member_code text,requested_at timestamptz,acknowledged_at timestamptz,pan_status text,face_status text)
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare actor uuid:=auth.uid();
begin
  if actor is null or not exists (
    select 1 from public.user_roles r join public.profiles p on p.id=r.id
    where r.id=actor and r.role in ('admin','super_admin') and p.account_status='active'
  ) then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_ack is not null then
    update public.spl_kyc_cases c set acknowledged_at=now(),acknowledged_by=actor
      where c.request_id=p_ack and c.acknowledged_at is null;
  end if;
  return query select c.request_id,p.public_uid::text,c.requested_at,c.acknowledged_at,c.pan_status,c.face_status
    from public.spl_kyc_cases c join public.profiles p on p.id=c.user_id
    order by c.requested_at desc,c.request_id limit 21 offset greatest(0,p_offset);
end $$;
revoke execute on function public.spl_kyc_self(text),public.spl_kyc_admin(integer,uuid) from public,anon;
grant execute on function public.spl_kyc_self(text),public.spl_kyc_admin(integer,uuid) to authenticated;
notify pgrst,'reload schema';