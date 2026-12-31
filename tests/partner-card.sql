-- Synthetic rollback-only integration checks. Never commit this fixture.
do $test$
declare mem uuid:=gen_random_uuid(); reviewer uuid:=gen_random_uuid(); sm uuid:=gen_random_uuid(); sr uuid:=gen_random_uuid();
  kyc uuid:=gen_random_uuid(); fixture_phone text; email text:='fixture-'||mem||'@example.invalid'; st int; di int; d jsonb; ref uuid;
begin
 -- Select a synthetic, unoccupied phone for the rollback-only confirmed-auth fixture (no OTP is sent).
 select '+919'||lpad((100000000+floor(random()*899999999))::bigint::text,9,'0') into fixture_phone;
 insert into auth.users(id,email,email_confirmed_at,phone,phone_confirmed_at,created_at,updated_at,raw_user_meta_data)
 values(mem,email,now(),null,null,'2024-03-01T10:00:00Z',now(),'{}'),
       (reviewer,'reviewer-'||reviewer||'@example.invalid',now(),null,null,now(),now(),'{}');
 insert into public.profiles(id,full_legal_name,account_status,email,email_verified,mobile_number,mobile_verified)
 values(mem,'Synthetic Partner','active',email,true,fixture_phone,true),
       (reviewer,'Synthetic Reviewer','active','reviewer-'||reviewer||'@example.invalid',true,null,false)
 on conflict(id) do update set full_legal_name=excluded.full_legal_name,account_status='active',email=excluded.email,email_verified=excluded.email_verified,mobile_number=excluded.mobile_number,mobile_verified=excluded.mobile_verified;
 insert into auth.sessions(id,user_id,aal,created_at,updated_at) values(sm,mem,'aal1',now(),now()),(sr,reviewer,'aal1',now(),now());
 perform set_config('request.jwt.claims',jsonb_build_object('sub',mem,'role','authenticated','session_id',sm,'aal','aal1')::text,true);
 d:=public.spl_partner_card('issue');
 if d->>'eligible'<>'false' or d->'card'<>'null'::jsonb or d->'checks'->>'mobile'<>'false' then raise exception 'Incomplete profile or flag-only phone accepted';end if;
 update auth.users set phone=fixture_phone,phone_confirmed_at=now() where id=mem;
 select state_code,district_code into st,di from public.spl_india_districts where is_active limit 1;
 insert into public.spl_user_addresses(user_id,state_code,district_code,street_locality,city_village,post_office,pin_code,verification_status,verified_at,verified_by,verification_method)
 values(mem,st,di,'Fixture Street','Fixture Village','Fixture Post','123456','verified',now(),reviewer,'manual_evidence_review');
 insert into spl_document_private.cases(id,user_id,submitted_name,pan_tail,status,reviewed_at,reviewer_id,consent_version)
 values(kyc,mem,'Synthetic Partner','123X','approved',now(),reviewer,'manual-pan-v1');
 d:=public.spl_partner_card('status');
 if d->>'eligible'<>'true' or d->'card'<>'null'::jsonb then raise exception 'Expected eligible unissued member: %',d->'checks';end if;
 d:=public.spl_partner_card('issue');ref:=(d->'card'->>'id')::uuid;
 if ref is null or d->'card'->>'name'<>'Synthetic Partner' or (select count(*) from jsonb_object_keys(d->'card'))<>4 or (d->'card'->>'joined_at')::timestamptz is distinct from '2024-03-01T10:00:00Z'::timestamptz then raise exception 'Card payload invalid';end if;
 if (public.spl_partner_card('issue')->'card'->>'id')::uuid is distinct from ref then raise exception 'Duplicate issuance changed reference';end if;
 if public.spl_verify_partner_card(ref,'Synthetic Partner') is not true or public.spl_verify_partner_card(ref,'Wrong Name') is not false then raise exception 'Verifier match failure';end if;
 -- Wrong profile/session must not get card data.
 perform set_config('request.jwt.claims',jsonb_build_object('sub',reviewer,'role','authenticated','session_id',sm,'aal','aal1')::text,true);
 begin perform public.spl_partner_card('status');raise exception 'Mismatched session allowed';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',reviewer,'role','authenticated','session_id',sr,'aal','aal1')::text,true);
 if public.spl_partner_card('issue')->'card'<>'null'::jsonb then raise exception 'Another account returned a card';end if;
 -- Current identity and independent evidence must remain valid; an old exported image is not authority.
 perform set_config('request.jwt.claims','{}',true);
 update public.profiles set full_legal_name='Changed Fixture' where id=mem;
 if public.spl_verify_partner_card(ref,'Synthetic Partner') is not false then raise exception 'Name change left verification active';end if;
 update public.profiles set full_legal_name='Synthetic Partner' where id=mem;

 update public.spl_user_addresses set verification_status='pending',verified_at=null,verified_by=null,verification_method=null where user_id=mem;
 if public.spl_verify_partner_card(ref,'Synthetic Partner') is not false then raise exception 'Unverified address left verification active';end if;
 update public.spl_user_addresses set verification_status='verified',verified_at=now(),verified_by=reviewer,verification_method='manual_evidence_review' where user_id=mem;
 if public.spl_verify_partner_card(ref,'Synthetic Partner') is not true then raise exception 'Active eligible card did not restore';end if;
 begin perform public.spl_partner_card('status');raise exception 'Anonymous card details allowed';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.spl_partner_card(text)','execute') or has_table_privilege('authenticated','spl_partner_private.cards','select') or has_function_privilege('authenticated','spl_partner_private.eligibility(uuid)','execute') then raise exception 'Unsafe privilege';end if;
end $test$;
