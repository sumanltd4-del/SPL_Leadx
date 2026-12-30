-- Integration test: single isolated transaction, never commit synthetic auth fixtures.
-- No real staff assignment or MFA enrollment is made; all changes rollback.
begin;
do $test$
declare owner_uid uuid; member_uid uuid; kyc_uid uuid; kyc_request uuid; kyc_reported timestamptz; owner_session uuid:=gen_random_uuid(); member_session uuid:=gen_random_uuid(); owner_factor uuid:=gen_random_uuid(); member_factor uuid:=gen_random_uuid(); payload jsonb;
begin
  select user_id into strict owner_uid from spl_access_private.owners;
  select p.id into member_uid from public.profiles p join auth.users u on u.id=p.id
    where p.account_status='active' and u.email_confirmed_at is not null
      and not exists(select 1 from public.user_roles r where r.id=p.id and r.role='admin')
      and not exists(select 1 from spl_access_private.staff s where s.user_id=p.id) limit 1;
  if member_uid is null then raise exception 'Need eligible test member';end if;
  if has_table_privilege('authenticated','spl_access_private.staff','SELECT') or
     has_table_privilege('authenticated','spl_access_private.staff','UPDATE') or
     has_table_privilege('authenticated','public.user_roles','UPDATE') or
     has_function_privilege('anon','public.spl_access_manage(text,text,uuid,text,text[],integer,integer)','EXECUTE')
  then raise exception 'Direct privilege leakage';end if;
  -- Fixtures are invalid for real TOTP authentication (no secret); only simulate DB guard claims.
  insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at)
    values(owner_factor,owner_uid,'totp','verified',now(),now()),(member_factor,member_uid,'totp','verified',now(),now());
  insert into auth.sessions(id,user_id,aal,factor_id,created_at,updated_at)
    values(owner_session,owner_uid,'aal1',owner_factor,now(),now()),(member_session,member_uid,'aal2',member_factor,now(),now());
  perform set_config('request.jwt.claim.sub',owner_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_uid,'role','authenticated','aal','aal1','session_id',owner_session)::text,true);
  payload:=public.spl_access_context();
  if payload->>'role'<>'super_admin' or (payload->>'session_valid')::boolean is not true or (payload->>'mfa')::boolean then raise exception 'Owner context or MFA gate invalid';end if;
  begin perform public.spl_access_manage();raise exception 'AAL1 owner accessed role records';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_uid,'role','authenticated','aal','aal2','session_id',gen_random_uuid())::text,true);
  payload:=public.spl_access_context();
  if payload->>'role'<>'super_admin' or (payload->>'session_valid')::boolean or (payload->>'mfa')::boolean or payload->'permissions'<>'[]'::jsonb then raise exception 'Stale session context disclosed privileges';end if;
  begin perform public.spl_access_manage();raise exception 'Stale owner session accessed role records';exception when insufficient_privilege then null;end;
  -- JWT alone cannot bypass actual session AAL.
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_uid,'role','authenticated','aal','aal2','session_id',owner_session)::text,true);
  begin perform public.spl_access_manage();raise exception 'Claim elevation bypassed DB session';exception when insufficient_privilege then null;end;
  update auth.sessions set aal='aal2' where id=owner_session;
  payload:=public.spl_access_context();
  if not (payload->>'mfa')::boolean then raise exception 'MFA owner context failed';end if;
  begin perform public.spl_access_manage('grant',null,member_uid,'Bad role',array['manage_roles'],0);raise exception 'Unknown permission granted';exception when invalid_parameter_value then null;end;
  begin perform public.spl_access_manage('grant',null,owner_uid,'Bad role',array['leads.read'],0);raise exception 'Owner modified';exception when insufficient_privilege then null;end;
  begin perform public.spl_access_manage('grant',null,member_uid,'Bad role',array['kyc.review'],0);raise exception 'Review without read granted';exception when invalid_parameter_value then null;end;
  payload:=public.spl_access_manage('grant',null,member_uid,'Temporary Test Analyst',array['campaigns.read'],0);
  if not (payload->>'active')::boolean or payload->>'version'<>'1' then raise exception 'Assignment failed';end if;
  -- Assignment must not populate the legacy unrestricted admin role.
  if exists(select 1 from public.user_roles where id=member_uid and role='admin') then raise exception 'Staff became unrestricted admin';end if;
  perform set_config('request.jwt.claim.sub',member_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_uid,'role','authenticated','aal','aal2','session_id',member_session)::text,true);
  payload:=public.spl_access_context();
  if payload->>'role'<>'staff' or not (payload->>'mfa')::boolean or payload->'permissions'<>'["campaigns.read"]'::jsonb then raise exception 'Staff context mismatch';end if;
  payload:=public.spl_staff_workspace('campaigns');
  if jsonb_typeof(payload)<>'array' then raise exception 'Assigned workspace failed';end if;
  begin perform public.spl_staff_workspace('finance');raise exception 'Unassigned finance accessed';exception when insufficient_privilege then null;end;
  begin perform public.spl_access_manage();raise exception 'Staff accessed assignment console';exception when insufficient_privilege then null;end;
  begin perform public.spl_kyc_admin_review();raise exception 'Staff accessed legacy full admin KYC';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub',owner_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_uid,'role','authenticated','aal','aal2','session_id',owner_session)::text,true);
  begin perform public.spl_access_manage('grant',null,member_uid,'Stale',array['leads.read'],0);raise exception 'Stale change accepted';exception when sqlstate '55000' then null;end;
  payload:=public.spl_access_manage('grant',null,member_uid,'All Safe Views',array['campaigns.read','leads.read','support.read','finance.read','members.read','kyc.read'],1);
  perform set_config('request.jwt.claim.sub',member_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_uid,'role','authenticated','aal','aal2','session_id',member_session)::text,true);
  perform public.spl_staff_workspace('leads');
  perform public.spl_staff_workspace('support');
  perform public.spl_staff_workspace('finance');
  perform public.spl_staff_workspace('members');
  perform public.spl_staff_workspace('kyc');
  begin perform public.spl_staff_workspace('kyc',0,'acknowledge',gen_random_uuid());raise exception 'Read-only scope mutated';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub',owner_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_uid,'role','authenticated','aal','aal2','session_id',owner_session)::text,true);
  payload:=public.spl_access_manage('grant',null,member_uid,'Temporary KYC Reviewer',array['kyc.read','kyc.review'],2);
  select p.id into kyc_uid from public.profiles p where p.account_status='active' and p.id not in (owner_uid,member_uid)
    and not exists(select 1 from public.spl_kyc_cases c where c.user_id=p.id) limit 1;
  if kyc_uid is null then raise exception 'Need eligible synthetic KYC member';end if;
  insert into public.spl_kyc_cases(user_id,manual_result,manual_reported_at,manual_review_status)
    values(kyc_uid,'match_reported',clock_timestamp(),'awaiting_review') returning request_id,manual_reported_at into kyc_request,kyc_reported;
  perform set_config('request.jwt.claim.sub',member_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_uid,'role','authenticated','aal','aal2','session_id',member_session)::text,true);
  perform public.spl_staff_workspace('kyc',0,'reviewed',kyc_request,kyc_reported);
  if not exists(select 1 from public.spl_kyc_cases where request_id=kyc_request and manual_review_status='reviewed' and pan_status='required' and face_status='locked') then raise exception 'KYC review changed trusted state';end if;
  begin perform public.spl_staff_workspace('leads');raise exception 'Removed permission still works';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub',owner_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_uid,'role','authenticated','aal','aal2','session_id',owner_session)::text,true);
  payload:=public.spl_access_manage('revoke',null,member_uid,null,null,3);
  if (payload->>'active')::boolean then raise exception 'Revocation failed';end if;
  perform set_config('request.jwt.claim.sub',member_uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member_uid,'role','authenticated','aal','aal2','session_id',member_session)::text,true);
  begin perform public.spl_staff_workspace('campaigns');raise exception 'Revoked access still works';exception when insufficient_privilege then null;end;
  raise notice 'PASS: owner, MFA enforcement, unknown scope denial, no owner mutation, grant, least privilege, legacy admin denial, all safe reads, stale changes, revoke.';
end $test$;
rollback;
select 'RBAC test rolled back' result,(select count(*) from spl_access_private.owners) owners,
  (select count(*) from spl_access_private.staff) staff,(select count(*) from public.user_roles where role='admin') legacy_admins;
