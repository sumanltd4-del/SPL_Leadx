-- Scoped staff authority is separate from legacy unrestricted administrators.
-- No role promotion through client tables, no JWT metadata trust.
create schema spl_access_private;
revoke all on schema spl_access_private from public,anon,authenticated;
grant usage on schema spl_access_private to authenticated;
create table spl_access_private.owners (
  user_id uuid primary key references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table spl_access_private.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  label text not null check (char_length(label) between 2 and 48),
  permissions text[] not null check (cardinality(permissions) between 1 and 7 and permissions <@ array['campaigns.read','leads.read','support.read','finance.read','members.read','kyc.read','kyc.review']::text[]),
  active boolean not null default true,
  version integer not null default 1 check(version>0),
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);
create table spl_access_private.audit (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  target_id uuid references auth.users(id) on delete set null,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table spl_access_private.owners enable row level security;
alter table spl_access_private.staff enable row level security;
alter table spl_access_private.audit enable row level security;
revoke all on all tables in schema spl_access_private from public,anon,authenticated;
revoke all on all sequences in schema spl_access_private from public,anon,authenticated;

-- Owner bootstrap is a separate, environment-specific privileged operation.
-- In production the operator already inserted the explicitly authorized, email-confirmed
-- active existing administrator and recorded owner_bootstrap. Never commit account emails,
-- UUIDs or credentials to a public source tree. In new environments start with no owners.

create function spl_access_private.session_ok(p_mfa boolean)
returns boolean language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select auth.uid() is not null and exists (
   select 1 from auth.sessions s join auth.users u on u.id=s.user_id
   join public.profiles p on p.id=u.id
   where s.id::text=auth.jwt()->>'session_id' and s.user_id=auth.uid()
     and u.email_confirmed_at is not null and p.account_status='active'
     and (s.not_after is null or s.not_after>now())
     and (not p_mfa or (auth.jwt()->>'aal'='aal2' and s.aal::text='aal2'
       and exists(select 1 from auth.mfa_factors f where f.user_id=s.user_id and f.status::text='verified')))
 );
$$;
create function spl_access_private.is_owner()
returns boolean language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select exists(select 1 from spl_access_private.owners o join public.user_roles r on r.id=o.user_id
   where o.user_id=auth.uid() and r.role='admin') and spl_access_private.session_ok(false);
$$;
create function spl_access_private.has_scope(p_permission text)
returns boolean language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select spl_access_private.session_ok(true) and p_permission=any(array['campaigns.read','leads.read','support.read','finance.read','members.read','kyc.read','kyc.review'])
 and (spl_access_private.is_owner() or exists(select 1 from spl_access_private.staff s
      where s.user_id=auth.uid() and s.active and p_permission=any(s.permissions)));
$$;
create function spl_access_private.context()
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,pg_temp as $$
declare isowner boolean; staffrow spl_access_private.staff%rowtype;
begin
  if not spl_access_private.session_ok(false) then return jsonb_build_object('role','none','mfa',false,'permissions','[]'::jsonb); end if;
  isowner:=spl_access_private.is_owner();
  select * into staffrow from spl_access_private.staff where user_id=auth.uid() and active;
  return jsonb_build_object('user_id',auth.uid(),'role',case when isowner then 'super_admin' when staffrow.user_id is not null then 'staff' else 'member' end,
    'label',case when isowner then 'Super Admin' else staffrow.label end,'mfa',spl_access_private.session_ok(true),
    'permissions',case when isowner then to_jsonb(array['campaigns.read','leads.read','support.read','finance.read','members.read','kyc.read','kyc.review']) else coalesce(to_jsonb(staffrow.permissions),'[]'::jsonb) end);
end $$;

-- Return a minimal target identity; only the MFA-authenticated owner may look up accounts.
create function spl_access_private.member_result(p_uid uuid)
returns jsonb language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select jsonb_build_object('id',p.id,'member_code',p.public_uid,'name',coalesce(p.verified_legal_name,p.full_legal_name,'Member'),
    'email_mask',left(u.email,1)||'•••@'||split_part(u.email,'@',2),
    'eligible',p.account_status='active' and u.email_confirmed_at is not null
      and not exists(select 1 from public.user_roles r where r.id=p.id and r.role='admin')
      and not exists(select 1 from spl_access_private.owners o where o.user_id=p.id),
    'account_status',p.account_status,'label',s.label,'permissions',coalesce(to_jsonb(s.permissions),'[]'::jsonb),
    'active',coalesce(s.active,false),'version',coalesce(s.version,0),'changed_at',s.changed_at)
 from public.profiles p join auth.users u on u.id=p.id
 left join spl_access_private.staff s on s.user_id=p.id where p.id=p_uid;
$$;
create function spl_access_private.manage(p_action text,p_lookup text,p_user uuid,p_label text,p_permissions text[],p_version integer,p_offset integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare actor uuid:=auth.uid(); target uuid; oldrow spl_access_private.staff%rowtype; member jsonb; result jsonb; canonical text[];
begin
  if not spl_access_private.is_owner() or not spl_access_private.session_ok(true) then
    raise exception 'Super Admin with two-step verification required' using errcode='42501'; end if;
  if p_offset is null or p_offset<0 or p_offset>1000000 then raise exception 'Invalid offset' using errcode='22023';end if;
  if p_action='list' then
    select coalesce(jsonb_agg(q.item order by q.changed_at desc,q.user_id),'[]'::jsonb) into result from
      (select spl_access_private.member_result(s.user_id) item,s.changed_at,s.user_id from spl_access_private.staff s
      order by s.changed_at desc,s.user_id limit 21 offset p_offset) q;
    return result;
  elsif p_action='search' then
    if p_lookup is null or length(trim(p_lookup)) not between 3 and 254 then raise exception 'Enter exact email or partner UID' using errcode='22023';end if;
    select p.id into target from public.profiles p join auth.users u on u.id=p.id
      where lower(u.email)=lower(trim(p_lookup)) or lower(p.public_uid)=lower(trim(p_lookup)) limit 1;
    if target is null then return null;end if;
    return spl_access_private.member_result(target);
  elsif p_action='audit' then
    select coalesce(jsonb_agg(to_jsonb(q) order by q.id desc),'[]'::jsonb) into result from
      (select a.id,a.action,a.detail,a.created_at,p.public_uid as target_code
       from spl_access_private.audit a left join public.profiles p on p.id=a.target_id
       order by a.id desc limit 21 offset p_offset) q;
    return result;
  elsif p_action not in ('grant','revoke') or p_action is null or p_user is null or p_version is null then
    raise exception 'Invalid access action' using errcode='22023';
  end if;
  -- Serialize changes to this target and prevent granting role-management or legacy Administrator privileges.
  perform 1 from public.profiles where id=p_user for update;
  if not found or p_user=actor or exists(select 1 from spl_access_private.owners where user_id=p_user) or
     exists(select 1 from public.user_roles where id=p_user and role='admin') then
    raise exception 'Cannot modify an owner or unrestricted administrator' using errcode='42501';
  end if;
  select * into oldrow from spl_access_private.staff where user_id=p_user for update;
  if coalesce(oldrow.version,0)<>p_version then raise exception 'Assignment changed; refresh' using errcode='55000';end if;
  if p_action='grant' then
    member:=spl_access_private.member_result(p_user);
    if (member->>'eligible')::boolean is not true then raise exception 'Target must be active and email confirmed' using errcode='42501';end if;
    if trim(coalesce(p_label,'')) !~ '^[A-Za-z][A-Za-z0-9 -]{1,47}$'
       or lower(trim(p_label)) in ('admin','administrator','super admin','super administrator','owner','superadmin')
       or p_permissions is null or cardinality(p_permissions) not between 1 and 7
       or array_position(p_permissions,null) is not null
       or not (p_permissions <@ array['campaigns.read','leads.read','support.read','finance.read','members.read','kyc.read','kyc.review']::text[])
       or ('kyc.review'=any(p_permissions) and not 'kyc.read'=any(p_permissions)) then
      raise exception 'Invalid role or permissions' using errcode='22023';end if;
    select array_agg(distinct permission order by permission) into canonical from unnest(p_permissions) permission;
    insert into spl_access_private.staff(user_id,label,permissions,active,version,changed_by,changed_at)
      values(p_user,trim(p_label),canonical,true,1,actor,clock_timestamp())
      on conflict(user_id) do update set label=excluded.label,permissions=excluded.permissions,active=true,
        version=spl_access_private.staff.version+1,changed_by=actor,changed_at=clock_timestamp();
    insert into spl_access_private.audit(actor_id,target_id,action,detail) values(actor,p_user,'staff_granted',
      jsonb_build_object('label',trim(p_label),'permissions',canonical,'previous_permissions',oldrow.permissions));
  else
    if oldrow.user_id is null or not oldrow.active then raise exception 'No active assignment' using errcode='55000';end if;
    update spl_access_private.staff set active=false,version=version+1,changed_by=actor,changed_at=clock_timestamp() where user_id=p_user;
    insert into spl_access_private.audit(actor_id,target_id,action,detail) values(actor,p_user,'staff_revoked',jsonb_build_object('label',oldrow.label,'permissions',oldrow.permissions));
  end if;
  return spl_access_private.member_result(p_user);
end $$;

-- Deliberately separate scoped read-only workspaces. Never expose PAN numbers, customer names,
-- customer contacts, support message text, bank payout details or unrestricted legacy RPCs.
create function spl_access_private.workspace(p_module text,p_offset integer,p_action text,p_request uuid,p_reported_at timestamptz)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare actor uuid:=auth.uid(); result jsonb; permission text;
begin
  if p_module is null or p_module not in ('campaigns','leads','support','finance','members','kyc')
     or p_offset is null or p_offset<0 or p_offset>1000000 or p_action is null or p_action not in ('list','acknowledge','reviewed','follow_up') then
    raise exception 'Invalid workspace parameters' using errcode='22023';end if;
  permission:=p_module||'.read';
  if not spl_access_private.has_scope(permission) then raise exception 'Assigned permission and two-step verification required' using errcode='42501';end if;
  if p_action<>'list' then
    if p_module<>'kyc' or not spl_access_private.has_scope('kyc.review') or p_request is null then
      raise exception 'Review permission required' using errcode='42501';end if;
    if p_action='acknowledge' and p_reported_at is null then
      update public.spl_kyc_cases set acknowledged_at=now(),acknowledged_by=actor
        where request_id=p_request and acknowledged_at is null and user_id<>actor;
    elsif p_action in ('reviewed','follow_up') and p_reported_at is not null then
      update public.spl_kyc_cases set manual_review_status=p_action,manual_reviewed_at=clock_timestamp(),
        manual_reviewed_by=actor,acknowledged_at=coalesce(acknowledged_at,now()),acknowledged_by=coalesce(acknowledged_by,actor)
        where request_id=p_request and user_id<>actor and manual_review_status='awaiting_review' and manual_reported_at=p_reported_at;
    else raise exception 'Invalid review action' using errcode='22023';end if;
    if not found then raise exception 'Request unavailable or changed; refresh' using errcode='55000';end if;
    insert into spl_access_private.audit(actor_id,target_id,action,detail)
      select actor,c.user_id,'kyc_'||p_action,jsonb_build_object('request_id',c.request_id)
      from public.spl_kyc_cases c where c.request_id=p_request;
  elsif p_request is not null or p_reported_at is not null then
    raise exception 'Invalid list parameters' using errcode='22023';
  end if;

  if p_module='campaigns' then
    select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.reference),'[]'::jsonb) into result from (
      select c.campaign_code::text reference,c.title,c.status::text status,c.category::text detail,c.created_at
      from public.campaigns c order by c.created_at desc,c.id limit 21 offset p_offset) q;
  elsif p_module='leads' then
    select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.reference),'[]'::jsonb) into result from (
      select l.lead_code::text reference,coalesce(c.title,'Campaign') title,l.status::text status,'Lead submission'::text detail,l.created_at
      from public.lead_submissions l left join public.campaigns c on c.id=l.campaign_id order by l.created_at desc,l.id limit 21 offset p_offset) q;
  elsif p_module='support' then
    select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.reference),'[]'::jsonb) into result from (
      select left(t.id::text,8) reference,coalesce(t.category::text,'Support') title,t.status::text status,
        'Priority: '||coalesce(t.priority::text,'normal') detail,t.created_at
      from public.support_tickets t order by t.created_at desc,t.id limit 21 offset p_offset) q;
  elsif p_module='finance' then
    select coalesce(jsonb_agg(to_jsonb(q) order by q.reference),'[]'::jsonb) into result from (
      select status::text reference,'Withdrawal requests'::text title,status::text status,
      count(*)::text||' requests · ₹'||coalesce(sum(amount),0)::text detail,null::timestamptz created_at
      from public.withdrawal_requests group by status order by status limit 21 offset p_offset) q;
  elsif p_module='members' then
    select coalesce(jsonb_agg(to_jsonb(q) order by q.reference),'[]'::jsonb) into result from (
      select account_status::text reference,'Partner accounts'::text title,account_status::text status,
      count(*)::text||' members' detail,null::timestamptz created_at
      from public.profiles group by account_status order by account_status limit 21 offset p_offset) q;
  else
    select coalesce(jsonb_agg(to_jsonb(q) order by q.priority,q.created_at desc,q.reference),'[]'::jsonb) into result from (
      select c.request_id,c.request_id::text reference,coalesce(p.public_uid,'Member') title,
        c.manual_review_status status,c.pan_status||' PAN · '||c.face_status||' face' detail,
        c.requested_at created_at,c.acknowledged_at,c.manual_result,c.manual_reported_at,c.manual_reviewed_at,
        (c.user_id=actor) own_request,case when c.manual_review_status='awaiting_review' then 0 else 1 end priority
      from public.spl_kyc_cases c join public.profiles p on p.id=c.user_id
      order by priority,c.requested_at desc,c.request_id limit 21 offset p_offset) q;
  end if;
  return result;
end $$;

-- Only these three entry points may be called from the Data API. Internal helpers remain private.
revoke execute on all functions in schema spl_access_private from public,anon,authenticated;
grant execute on function spl_access_private.context(),spl_access_private.manage(text,text,uuid,text,text[],integer,integer),
  spl_access_private.workspace(text,integer,text,uuid,timestamptz) to authenticated;
create function public.spl_access_context() returns jsonb language sql stable security invoker set search_path=pg_catalog,pg_temp as $$ select spl_access_private.context(); $$;
create function public.spl_access_manage(p_action text default 'list',p_lookup text default null,p_user uuid default null,
  p_label text default null,p_permissions text[] default null,p_version integer default null,p_offset integer default 0)
returns jsonb language sql security invoker set search_path=pg_catalog,pg_temp as $$
  select spl_access_private.manage(p_action,p_lookup,p_user,p_label,p_permissions,p_version,p_offset);
$$;
create function public.spl_staff_workspace(p_module text,p_offset integer default 0,p_action text default 'list',p_request uuid default null,p_reported_at timestamptz default null)
returns jsonb language sql security invoker set search_path=pg_catalog,pg_temp as $$
  select spl_access_private.workspace(p_module,p_offset,p_action,p_request,p_reported_at);
$$;
revoke execute on function public.spl_access_context(),public.spl_access_manage(text,text,uuid,text,text[],integer,integer),
  public.spl_staff_workspace(text,integer,text,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.spl_access_context(),public.spl_access_manage(text,text,uuid,text,text[],integer,integer),
  public.spl_staff_workspace(text,integer,text,uuid,timestamptz) to authenticated;
notify pgrst,'reload schema';
