-- Use only temporary synthetic accounts and cases. No OTP messages, real evidence, or persisted grants.
begin;
do $test$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); sa uuid:=gen_random_uuid(); sb uuid:=gen_random_uuid();
  fa uuid:=gen_random_uuid(); ca uuid:=gen_random_uuid(); cb uuid:=gen_random_uuid(); payload jsonb; row_a spl_document_private.cases;
begin
 if has_function_privilege('anon','public.spl_my_mobile_status()','EXECUTE')
    or has_function_privilege('anon','spl_access_private.my_mobile_status()','EXECUTE')
    or has_function_privilege('authenticated','spl_document_private.summary(spl_document_private.cases)','EXECUTE')
    or has_table_privilege('authenticated','spl_document_private.evidence','SELECT') then
   raise exception 'Unsafe privileges';
 end if;
 insert into auth.users(id,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data)
 values(a,a::text||'@test.invalid',now(),now(),now(),'{}','{}'),(b,b::text||'@test.invalid',now(),now(),now(),'{}','{}');
 insert into public.profiles(id,full_legal_name,email_verified,mobile_number,mobile_verified)
 values(a,'SYNTHETIC OWNER',true,'6000000000',false),(b,'SYNTHETIC STAFF',true,'6000000001',true)
 on conflict(id) do update set full_legal_name=excluded.full_legal_name,email_verified=excluded.email_verified,mobile_number=excluded.mobile_number,mobile_verified=excluded.mobile_verified;
 insert into auth.sessions(id,user_id,aal,created_at,updated_at) values(sa,a,'aal2',now(),now()),(sb,b,'aal1',now(),now());
 insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at) values(fa,a,'totp','verified',now(),now());
 insert into public.user_roles(id,role) values(a,'admin') on conflict(id) do update set role='admin';
 insert into spl_access_private.owners(user_id) values(a);
 insert into spl_access_private.staff(user_id,label,permissions,active,version,changed_by) values(b,'Test analyst',array['members.read'],true,1,a);
 insert into public.spl_mobile_otp_requests(user_id,mobile_e164,verification_mode,provider_request_id,status,verified_at,consumed_at)
 values(b,'+916000000001','registered_mobile',gen_random_uuid()::text,'consumed',now(),now());

 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal2','session_id',sa)::text,true);
 payload:=public.spl_my_mobile_status();
 if payload->>'user_id'<>a::text or (payload->>'verified')::boolean is distinct from false then raise exception 'Unverified account leaked another account status';end if;
 insert into spl_document_private.cases(id,user_id,submitted_name,pan_tail,consent_version)
 values(ca,a,'SYNTHETIC OWNER','123Z','manual-pan-v1'),(cb,b,'SYNTHETIC REVIEW','456Z','manual-pan-v1');
 select * into row_a from spl_document_private.cases where id=ca;
 if (spl_document_private.summary(row_a)->>'own_request')::boolean is distinct from true then raise exception 'Own row not identified';end if;
 begin perform public.spl_document_review('open',ca);raise exception 'Own evidence opened';exception when insufficient_privilege then null;end;
 begin perform public.spl_document_review('approve',ca,'SYNTHETIC OWNER','123Z',null,true);raise exception 'Own approval allowed';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',b::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','aal','aal1','session_id',sb)::text,true);
 payload:=public.spl_my_mobile_status();
 if payload->>'user_id'<>b::text or (payload->>'verified')::boolean is distinct from true then raise exception 'Bound proof missing';end if;
 payload:=public.spl_access_context();
 if payload->>'role'<>'staff' or (payload->>'mfa')::boolean or (payload->>'session_valid')::boolean is not true then raise exception 'Staff context not correctly scoped';end if;
 begin perform public.spl_staff_workspace('members');raise exception 'Staff bypassed MFA';exception when insufficient_privilege then null;end;
 begin perform public.spl_document_review('list');raise exception 'Staff accessed full documents';exception when insufficient_privilege then null;end;
 if (spl_document_private.summary(row_a)->>'own_request')::boolean is distinct from false then raise exception 'Wrong own-request flag';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','aal','aal1','session_id',sa)::text,true);
 if public.spl_my_mobile_status() is not null then raise exception 'Foreign session accepted';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal2','session_id',sa)::text,true);
 -- Synthetic audit record only: no real evidence open or approval.
 insert into spl_document_private.audit(case_id,actor,session_id,action) values(cb,a,sa::text,'opened');
 begin perform public.spl_document_review('approve',cb,'SYNTHETIC WRONG','456Z',null,true);raise exception 'Mismatched name accepted';exception when invalid_parameter_value then null;end;
 perform public.spl_document_review('approve',cb,'SYNTHETIC REVIEW','456Z',null,true);
 if not exists(select 1 from public.profiles where id=b and full_legal_name='SYNTHETIC REVIEW' and verified_legal_name is null) then raise exception 'Manual approval name update failed';end if;
 if not exists(select 1 from spl_document_private.cases where id=cb and status='approved') then raise exception 'Synthetic decision failed';end if;
end $test$;
rollback;
select 'PASS: account-bound mobile status, session binding, scoped staff MFA gate, self-review denial, synthetic approval' as result;
