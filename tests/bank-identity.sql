-- Rollback-only integration; synthetic bank info and document case. Never submit real payouts.
do $test$
declare m uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); x uuid:=gen_random_uuid();
sm uuid:=gen_random_uuid(); sa uuid:=gen_random_uuid(); sx uuid:=gen_random_uuid(); fa uuid:=gen_random_uuid(); fx uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); b uuid; old_request uuid; change_request uuid; w uuid; d jsonb; bal numeric;
begin
 insert into auth.users(id,email,email_confirmed_at,created_at,updated_at,raw_user_meta_data)
 values(m,m||'@example.invalid',now(),now(),now(),'{"full_name":"Old Signup Name"}'),
 (a,a||'@example.invalid',now(),now(),now(),'{}'),(x,x||'@example.invalid',now(),now(),now(),'{}');
 insert into public.profiles(id,full_legal_name,account_status,email,email_verified)
 values(m,'Old Signup Name','active',m||'@example.invalid',true),(a,'Synthetic Owner','active',a||'@example.invalid',true),(x,'Scoped Staff','active',x||'@example.invalid',true)
 on conflict(id) do update set full_legal_name=excluded.full_legal_name,account_status='active',email=excluded.email,email_verified=true;
 insert into auth.sessions(id,user_id,aal,created_at,updated_at) values(sm,m,'aal1',now(),now()),(sa,a,'aal2',now(),now()),(sx,x,'aal2',now(),now());
 insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at) values(fa,a,'totp','verified',now(),now()),(fx,x,'totp','verified',now(),now());
 insert into public.user_roles(id,role) values(a,'admin') on conflict(id) do update set role='admin';
 insert into spl_access_private.owners(user_id) values(a);
 insert into spl_access_private.staff(user_id,label,permissions,active,version,changed_by) values(x,'Finance read only',array['finance.read'],true,1,a);
 insert into public.wallet_accounts(user_id,balance,total_earned) values(m,500,500) on conflict(user_id) do update set balance=500,total_earned=500;
 perform set_config('request.jwt.claim.sub',m::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','aal','aal1','session_id',sm)::text,true);
 d:=public.spl_my_bank_context();
 if d->>'name'<>'Old Signup Name' or d->>'source'<>'registered_profile' or d->>'user_id'<>m::text then raise exception 'Registered profile regression';end if;
 old_request:=public.submit_user_bank_account('Old Signup Name','12345678','TEST0123456','Synthetic bank',null);
 -- KYC transition through actual review RPC with a rollback-only synthetic audit marker.
 insert into spl_document_private.cases(id,user_id,submitted_name,pan_tail,consent_version) values(c,m,'Current PAN Name','123Z','manual-pan-v1');
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal2','session_id',sa)::text,true);
 insert into spl_document_private.audit(case_id,actor,session_id,action) values(c,a,sa::text,'opened');
 perform public.spl_document_review('approve',c,'Current PAN Name','123Z',null,true);
 d:=public.spl_admin_bank_queue();
 if not exists(select 1 from jsonb_array_elements(d) q where q->>'request_id'=old_request::text and q->>'profile_name'='Current PAN Name' and q->>'name_matches'='false') then raise exception 'Queue does not flag stale bank name';end if;
 begin perform public.admin_review_bank_account(old_request,'approved');raise exception 'Stale bank approval succeeded';exception when others then if sqlerrm not like 'Bank holder name no longer matches%' then raise;end if;end;
 perform public.admin_review_bank_account(old_request,'rejected','Name changed; resubmit');
 perform set_config('request.jwt.claim.sub',m::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','aal','aal1','session_id',sm)::text,true);
 d:=public.spl_my_bank_context();
 if d->>'name'<>'Current PAN Name' or d->>'source'<>'manual_document' or d->>'user_id'<>m::text then raise exception 'KYC name not authoritative';end if;
 if (select raw_user_meta_data->>'full_name' from auth.users where id=m)<>'Old Signup Name' then raise exception 'Signup metadata mutated';end if;
 begin perform public.submit_user_bank_account('Old Signup Name','12345678','TEST0123456','Synthetic bank',null);raise exception 'Stale name accepted';exception when others then if sqlerrm not like 'Bank holder name must match%' then raise;end if;end;
 b:=public.submit_user_bank_account('  current  PAN name ','12345678','TEST0123456','Synthetic bank',null);
 -- Staff with read-only finance permissions must not see/approve the full bank queue.
 perform set_config('request.jwt.claim.sub',x::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',x,'role','authenticated','aal','aal2','session_id',sx)::text,true);
 begin perform public.spl_admin_bank_queue();raise exception 'Staff got full account details';exception when insufficient_privilege then null;end;
 begin perform public.admin_review_bank_account(b,'approved');raise exception 'Staff approved bank';exception when insufficient_privilege then null;end;
 if public.spl_my_bank_context()->>'user_id'<>x::text then raise exception 'Cross-account leak';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal2','session_id',sa)::text,true);
 perform public.admin_review_bank_account(b,'approved');
 perform set_config('request.jwt.claim.sub',m::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','aal','aal1','session_id',sm)::text,true);
 if public.spl_my_bank_context()->>'approved_bank_matches'<>'true' then raise exception 'Correct bank not matched';end if;
 if not exists(select 1 from public.get_my_bank_accounts() q where q.id=b and q.masked_account_number='•••• 5678') then raise exception 'Masked account unavailable';end if;
 change_request:=public.submit_bank_change_request('Current PAN Name','12345679','TEST0123456','Synthetic amendment','Synthetic bank',null);
 if public.spl_my_bank_context()->>'pending_change'<>'true' then raise exception 'Pending change not surfaced';end if;
 -- New matching-bank payout can be created; idempotent retry remains supported.
 w:=public.create_withdrawal_request(50,'bank_transfer','{}','test-bank-'||m);
 if public.create_withdrawal_request(50,'bank_transfer','{}','test-bank-'||m)<>w then raise exception 'Payout idempotency regression';end if;
 select balance into bal from public.wallet_accounts where user_id=m;
 -- Synthetic profile drift should not allow a new bank payout or silently rewrite the approved bank.
 update public.profiles set full_legal_name='Identity Conflict Name' where id=m;
 if public.spl_my_bank_context()->>'source'<>'identity_conflict' or public.spl_my_bank_context()->>'approved_bank_matches'<>'false' then raise exception 'Profile drift accepted';end if;
 begin perform public.create_withdrawal_request(50,'bank_transfer','{}','test-bank-2-'||m);raise exception 'Identity-conflicted withdrawal accepted';exception when others then if sqlerrm not like 'Approved bank holder name no longer matches%' then raise;end if;end;
 if (select balance from public.wallet_accounts where user_id=m)<>bal or (select status from public.withdrawal_requests where id=w)<>'pending' then raise exception 'Existing balance or payout was modified';end if;
 if public.create_withdrawal_request(50,'bank_transfer','{}','test-bank-'||m)<>w then raise exception 'Existing retry blocked';end if;
 if not exists(select 1 from public.user_bank_accounts where id=b and status='approved' and account_holder_name='current  PAN name') then raise exception 'Existing bank record was mutated';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal2','session_id',sa)::text,true);
 begin perform public.admin_review_bank_change_request(change_request,'approved');raise exception 'Conflicted change approved';exception when others then if sqlerrm not like 'Bank holder name no longer matches%' then raise;end if;end;
 -- No anonymous member RPC, no directly executable cross-user identity helper.
 if has_function_privilege('anon','public.spl_my_bank_context()','execute') or has_function_privilege('authenticated','spl_bank_private.identity(uuid)','execute') or has_function_privilege('anon','public.spl_admin_bank_queue()','execute') then raise exception 'Unsafe identity RPC grant';end if;
 perform set_config('request.jwt.claim.sub',m::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','aal','aal1','session_id',sa)::text,true);
 begin perform public.spl_my_bank_context();raise exception 'Foreign session accepted';exception when insufficient_privilege then null;end;
 -- Validate actual caller role, not just fabricated JWT under postgres.
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','aal','aal1','session_id',sm)::text,true);
 execute 'set local role authenticated';
 d:=public.spl_my_bank_context();
 if d->>'user_id'<>m::text then raise exception 'Authenticated wrapper failed';end if;
 execute 'reset role';
end $test$;
