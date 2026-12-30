-- Role label is an informational identity signal, never an authorization grant.
-- A valid JWT from an expired/revoked session can identify the owner but must
-- not open the role-management console, staff data or MFA enrollment prompts.
create or replace function spl_access_private.context()
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,pg_temp as $$
declare isowner boolean; valid_session boolean; staffrow spl_access_private.staff%rowtype;
begin
  if auth.uid() is null or not exists(select 1 from public.profiles p join auth.users u on u.id=p.id
      where p.id=auth.uid() and p.account_status='active' and u.email_confirmed_at is not null) then
    return jsonb_build_object('role','none','mfa',false,'session_valid',false,'permissions','[]'::jsonb);
  end if;
  valid_session:=spl_access_private.session_ok(false);
  isowner:=exists(select 1 from spl_access_private.owners o join public.user_roles r on r.id=o.user_id
    where o.user_id=auth.uid() and r.role='admin');
  select * into staffrow from spl_access_private.staff where user_id=auth.uid() and active;
  return jsonb_build_object('user_id',auth.uid(),'role',case when isowner then 'super_admin'
      when staffrow.user_id is not null then 'staff' else 'member' end,
    'label',case when isowner then 'Super Admin' else staffrow.label end,
    'session_valid',valid_session,'mfa',spl_access_private.session_ok(true),
    'permissions',case when not valid_session then '[]'::jsonb
      when isowner then to_jsonb(array['campaigns.read','leads.read','support.read','finance.read','members.read','kyc.read','kyc.review'])
      else coalesce(to_jsonb(staffrow.permissions),'[]'::jsonb) end);
end $$;
revoke execute on function spl_access_private.context() from public,anon,authenticated;
grant execute on function spl_access_private.context() to authenticated;
notify pgrst,'reload schema';
