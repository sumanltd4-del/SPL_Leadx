-- Rollback-only fixture; no real users or OTPs.
do $$
declare u uuid:=gen_random_uuid(); m text;
begin
 select n::text into m from generate_series(6990000100::bigint,6990000120::bigint) n where not spl_onboard_private.mobile_in_use(n::text) limit 1;
 if m is null then raise exception 'Fixture number unavailable';end if;
 insert into auth.users(id,email,created_at,updated_at,raw_user_meta_data) values(u,'abandoned-test-'||u||'@example.invalid',now(),now(),'{}');
 update public.profiles set mobile_number=m,mobile_verified=false where id=u;
 perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',u)::text,true);
 begin
  update public.profiles set mobile_number=null where id=u;
  raise exception 'Unexpected client release';
 exception when raise_exception then
  if SQLERRM<>'Registered mobile number cannot be changed or removed.' then raise;end if;
 end;
 perform set_config('request.jwt.claims','{}',true);
 update public.profiles set mobile_number=null where id=u;
 if not exists(select 1 from public.profiles where id=u and mobile_number is null and not mobile_verified)
 or not exists(select 1 from spl_access_private.audit where target_id=u and action='abandoned_unverified_mobile_released') then raise exception 'Missing audited release';end if;
 update public.profiles set mobile_number=m,mobile_verified=true where id=u;
 begin
  update public.profiles set mobile_number=null where id=u;
  raise exception 'Unexpected verified release';
 exception when raise_exception or check_violation then
  if SQLERRM='Unexpected verified release' then raise;end if;
 end;
 if not exists(select 1 from public.profiles where id=u and mobile_number=m and mobile_verified) then raise exception 'Verified guard changed';end if;
end $$;
select 'audited unverified release fixture passed' as result;
