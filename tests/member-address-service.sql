-- Synthetic fixtures: run within BEGIN / ROLLBACK.
do $test$
declare mem uuid:=gen_random_uuid(); other_mem uuid:=gen_random_uuid(); sm uuid:=gen_random_uuid(); so uuid:=gen_random_uuid(); st int; di int; rowcount int; result text;
begin
 insert into auth.users(id,email,email_confirmed_at,created_at,updated_at,raw_user_meta_data)
 values(mem,'address-fixture-'||mem||'@example.invalid',now(),now(),now(),'{}'),
 (other_mem,'address-fixture-'||other_mem||'@example.invalid',now(),now(),now(),'{}');
 insert into public.profiles(id,full_legal_name,account_status) values(mem,'Synthetic Address Member','active'),(other_mem,'Synthetic Other Member','active') on conflict(id) do update set account_status='active';
 insert into auth.sessions(id,user_id,aal,created_at,updated_at) values(sm,mem,'aal1',now(),now()),(so,other_mem,'aal1',now(),now());
 select state_code,district_code into st,di from public.spl_india_districts where is_active limit 1;
 insert into public.spl_user_addresses(user_id,state_code,district_code,street_locality,city_village,post_office,pin_code,verification_status,verification_note)
 values(mem,st,di,'Synthetic Street','Synthetic City','Synthetic Post','123456','verification_required','incomplete'),
 (other_mem,st,di,'Synthetic Other Street','Synthetic City','Synthetic Post','123456','rejected','mismatch');

 if has_column_privilege('authenticated','public.spl_user_addresses','verification_note','select') or has_column_privilege('authenticated','public.spl_user_addresses','verification_method','select') then raise exception 'private fields exposed';end if;
 if has_function_privilege('anon','public.spl_my_address_reason()','execute') then raise exception 'anonymous caller allowed';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',mem,'role','authenticated','session_id',sm,'aal','aal1')::text,true);
 set local role authenticated;
 -- This is the precise frontend projection, executed with authenticated privileges.
 select count(*) into rowcount from (select country_code,state_code,district_code,house_number,street_locality,city_village,landmark,post_office,pin_code,verification_status,verified_at,submitted_at,updated_at from public.spl_user_addresses where user_id=mem) t;
 if rowcount<>1 then raise exception 'Own address inaccessible';end if;
 select count(*) into rowcount from public.spl_user_addresses where user_id=other_mem;
 if rowcount<>0 then raise exception 'Another address exposed';end if;
 if public.spl_my_address_reason() is distinct from 'incomplete' then raise exception 'Own review reason unavailable';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',other_mem,'role','authenticated','session_id',sm,'aal','aal1')::text,true);
 if public.spl_my_address_reason() is not null then raise exception 'Mismatched session allowed';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',other_mem,'role','authenticated','session_id',so,'aal','aal1')::text,true);
 if public.spl_my_address_reason() is distinct from 'mismatch' then raise exception 'Incorrect account review reason';end if;
 reset role;
 update public.spl_user_addresses set verification_note='legacy internal text' where user_id=other_mem;
 set local role authenticated;
 if public.spl_my_address_reason() is not null then raise exception 'Unexpected raw note disclosed';end if;
 reset role;
end $test$;
