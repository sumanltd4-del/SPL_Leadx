set local lock_timeout='5s';
-- Mobile-first registration. No public access to registration proofs or trusted-device credentials.
create schema spl_onboard_private;
revoke all on schema spl_onboard_private from public,anon,authenticated;
create table spl_onboard_private.phone_tickets (
 id uuid primary key default gen_random_uuid(),
 secret_hash text not null unique check(secret_hash ~ '^[a-f0-9]{64}$'),
 mobile text not null check(mobile ~ '^[6-9][0-9]{9}$'),
 state text not null default 'sending' check(state in ('sending','pending','verifying','verified','reserved','claimed','failed')),
 provider_ref text unique,
 attempts integer not null default 0 check(attempts between 0 and 5),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '10 minutes',
 verified_at timestamptz,
 email text,
 full_name text,
 referral text,
 terms_revision integer,
 privacy_revision integer,
 user_id uuid
);
create index phone_tickets_rate on spl_onboard_private.phone_tickets(mobile,created_at desc);
create index phone_tickets_cleanup on spl_onboard_private.phone_tickets(expires_at);
create table spl_onboard_private.devices (
 secret_hash text primary key check(secret_hash ~ '^[a-f0-9]{64}$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '90 days',
 last_used_at timestamptz
);
create index devices_user on spl_onboard_private.devices(user_id);
alter table spl_onboard_private.phone_tickets enable row level security;
alter table spl_onboard_private.devices enable row level security;
revoke all on all tables in schema spl_onboard_private from public,anon,authenticated;

create function spl_onboard_private.mobile_in_use(p_mobile text) returns boolean
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select exists(select 1 from public.profiles where right(regexp_replace(mobile_number,'[^0-9]','','g'),10)=p_mobile)
 or exists(select 1 from auth.users where right(regexp_replace(phone,'[^0-9]','','g'),10)=p_mobile)
$$;
create function spl_onboard_private.pin_eligible(p_user uuid) returns boolean
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select exists(select 1 from auth.users u join public.profiles p on p.id=u.id
 where u.id=p_user and u.email_confirmed_at is not null and u.deleted_at is null
 and (u.banned_until is null or u.banned_until<=now())
 and (p.account_status='active' or (p.account_status='temporary_blocked' and p.blocked_until<=now())))
 and not exists(select 1 from public.user_roles where id=p_user and role<>'user')
 and not exists(select 1 from spl_access_private.owners where user_id=p_user)
 and not exists(select 1 from spl_access_private.staff where user_id=p_user and active)
 and not exists(select 1 from auth.mfa_factors where user_id=p_user and status='verified')
$$;
-- The Edge function alone may call this RPC. State changes are transactional, and
-- a failed attempt returns normally so its counter cannot be rolled back by a raised error.
create function public.spl_onboarding_backend(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare t spl_onboard_private.phone_tickets%rowtype; d spl_onboard_private.devices%rowtype;
 v_hash text:=p_data->>'hash'; v_mobile text:=p_data->>'mobile'; v_pin text:=p_data->>'pin';
 v_user uuid; v_session uuid; s public.user_security_pins%rowtype; v_attempts int;
 v_flags jsonb:=spl_phase2_private.platform_access_flags();
 v_fail jsonb:='{"ok":false,"code":"invalid"}'; v_email text; v_name text; v_ref text; v_terms integer; v_privacy integer;
begin
 if p_action='status' then return jsonb_build_object('ok',true,'registration',v_flags->>'registration_enabled'='true' and v_flags->>'maintenance_mode'='false','login',v_flags->>'maintenance_mode'='false'); end if;
 if p_action='forget' then delete from spl_onboard_private.devices where secret_hash=v_hash;return '{"ok":true}';end if;
 if v_flags->>'maintenance_mode' is distinct from 'false' then return '{"ok":false,"code":"maintenance"}';end if;
 if v_hash is null or v_hash !~ '^[a-f0-9]{64}$' then return v_fail;end if;
 if p_action in ('phone_start','phone_sent','phone_attempt','phone_result','reserve','claimed') then
  if v_flags->>'registration_enabled' is distinct from 'true' then return '{"ok":false,"code":"paused"}';end if;
  if p_action='phone_start' then
   if v_mobile is null or v_mobile !~ '^[6-9][0-9]{9}$' then return v_fail;end if;
   perform pg_advisory_xact_lock(82745621);
   delete from spl_onboard_private.phone_tickets where created_at<now()-interval '2 days';
   if spl_onboard_private.mobile_in_use(v_mobile)
    or exists(select 1 from spl_onboard_private.phone_tickets where mobile=v_mobile and created_at>now()-interval '60 seconds')
    or (select count(*) from spl_onboard_private.phone_tickets where mobile=v_mobile and created_at>now()-interval '1 day')>=3
    or (select count(*) from spl_onboard_private.phone_tickets where created_at>now()-interval '1 day')>=100 then
     return '{"ok":false,"code":"phone_unavailable"}';
   end if;
   insert into spl_onboard_private.phone_tickets(secret_hash,mobile) values(v_hash,v_mobile) returning * into t;
   return jsonb_build_object('ok',true,'id',t.id);
  end if;
  select * into t from spl_onboard_private.phone_tickets where secret_hash=v_hash for update;
  if not found or t.expires_at<=now() then return '{"ok":false,"code":"expired"}';end if;
  if p_action='phone_sent' and t.state='sending' then
   v_ref:=p_data->>'provider_ref';
   if v_ref is null or length(v_ref) not between 1 and 255 then
    update spl_onboard_private.phone_tickets set state='failed' where id=t.id;return v_fail;
   end if;
   update spl_onboard_private.phone_tickets set provider_ref=v_ref,state='pending' where id=t.id;
   return '{"ok":true}';
  elsif p_action='phone_attempt' and t.state='pending' and t.attempts<5 then
   update spl_onboard_private.phone_tickets set state='verifying',attempts=attempts+1 where id=t.id;
   return jsonb_build_object('ok',true,'mobile',t.mobile,'provider_ref',t.provider_ref);
  elsif p_action='phone_result' and t.state='verifying' then
   if p_data->>'verified'='true' then
    update spl_onboard_private.phone_tickets set state='verified',verified_at=now(),expires_at=now()+interval '15 minutes' where id=t.id;
    return '{"ok":true}';
   end if;
   update spl_onboard_private.phone_tickets set state=case when attempts>=5 then 'failed' else 'pending' end where id=t.id;
   return jsonb_build_object('ok',false,'code',case when t.attempts>=5 then 'locked' else 'invalid' end);
  elsif p_action='reserve' and t.state='verified' then
   v_email:=lower(btrim(p_data->>'email'));v_name:=btrim(p_data->>'name');v_ref:=upper(btrim(coalesce(p_data->>'referral','')));
   if v_email is null or length(v_email)>254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or v_name is null or length(v_name) not between 2 and 120 or length(v_ref)>40 then return v_fail;end if;
   if p_data->>'adult_confirmed' is distinct from 'true' or p_data->>'terms_accepted' is distinct from 'true' or p_data->>'privacy_accepted' is distinct from 'true' then return '{"ok":false,"code":"consent_required"}';end if;
   if coalesce(p_data->>'terms_revision','') !~ '^[1-9][0-9]{0,8}$' or coalesce(p_data->>'privacy_revision','') !~ '^[1-9][0-9]{0,8}$' then return '{"ok":false,"code":"consent_required"}';end if;
   v_terms:=(p_data->>'terms_revision')::integer;v_privacy:=(p_data->>'privacy_revision')::integer;
   if v_terms is distinct from (select max(revision) from spl_experience_private.policy_versions where slug='terms')
   or v_privacy is distinct from (select max(revision) from spl_experience_private.policy_versions where slug='privacy') then return '{"ok":false,"code":"policy_changed"}';end if;
   if exists(select 1 from auth.users where lower(email)=v_email) or spl_onboard_private.mobile_in_use(t.mobile) then return '{"ok":false,"code":"account_unavailable"}';end if;
   update spl_onboard_private.phone_tickets set state='reserved',email=v_email,full_name=v_name,referral=v_ref,terms_revision=v_terms,privacy_revision=v_privacy where id=t.id;
   return jsonb_build_object('ok',true,'id',t.id);
  elsif p_action='claimed' and t.state='claimed' then
   return jsonb_build_object('ok',true,'user_id',t.user_id);
  end if;
  return v_fail;
 end if;
 if p_action not in ('enroll','pin_login') or v_pin is null or v_pin !~ '^[0-9]{6}$' then return v_fail;end if;
 if p_action='enroll' then
  v_user:=(p_data->>'user_id')::uuid;v_session:=(p_data->>'session_id')::uuid;
  if not exists(select 1 from auth.sessions where id=v_session and user_id=v_user and created_at>now()-interval '30 minutes' and (not_after is null or not_after>now())) then return '{"ok":false,"code":"reauth"}';end if;
 else
  select * into d from spl_onboard_private.devices where secret_hash=v_hash and expires_at>now() for update;
  if not found then return '{"ok":false,"code":"device_expired"}';end if;
  v_user:=d.user_id;
 end if;
 if not spl_onboard_private.pin_eligible(v_user) then return '{"ok":false,"code":"account_unavailable"}';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text,82745622));
 select * into s from public.user_security_pins where user_id=v_user for update;
 if not found then
  if p_action<>'enroll' then return '{"ok":false,"code":"reauth"}';end if;
  if v_pin ~ '^([0-9])\1{5}$' or v_pin in ('123456','654321','012345','098765','112233','123123') then return '{"ok":false,"code":"weak_pin"}';end if;
  insert into public.user_security_pins(user_id,pin_hash) values(v_user,extensions.crypt(v_pin,extensions.gen_salt('bf',10)));
 else
  if s.locked_until>now() then return '{"ok":false,"code":"locked"}';end if;
  if extensions.crypt(v_pin,s.pin_hash) is distinct from s.pin_hash then
   v_attempts:=case when s.locked_until is not null and s.locked_until<=now() then 1 else s.failed_attempt_count+1 end;
   update public.user_security_pins set failed_attempt_count=v_attempts,locked_until=case when v_attempts>=5 then now()+interval '15 minutes' else null end,updated_at=now() where user_id=v_user;
   return jsonb_build_object('ok',false,'code',case when v_attempts>=5 then 'locked' else 'incorrect_pin' end);
  end if;
  update public.user_security_pins set failed_attempt_count=0,locked_until=null,last_verified_at=now(),updated_at=now() where user_id=v_user;
 end if;
 if p_action='enroll' then
  delete from spl_onboard_private.devices where user_id=v_user and (expires_at<=now() or secret_hash=p_data->>'old_hash');
  if (select count(*) from spl_onboard_private.devices where user_id=v_user)>=5 then return '{"ok":false,"code":"device_limit"}';end if;
  insert into spl_onboard_private.devices(secret_hash,user_id) values(v_hash,v_user);
  return '{"ok":true}';
 end if;
 update spl_onboard_private.devices set last_used_at=now() where secret_hash=v_hash;
 select email into v_email from auth.users where id=v_user;
 return jsonb_build_object('ok',true,'user_id',v_user,'email',v_email);
end $$;
revoke all on function public.spl_onboarding_backend(text,jsonb) from public,anon,authenticated;
grant execute on function public.spl_onboarding_backend(text,jsonb) to service_role;
revoke all on all functions in schema spl_onboard_private from public,anon,authenticated;

-- Only an independently verified phone ticket may bind a new account's phone.
-- Legacy registration is retained until a real provider end-to-end check passes.
create function spl_onboard_private.claim_phone() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare t spl_onboard_private.phone_tickets%rowtype; v_secret text;
begin
 v_secret:=new.raw_user_meta_data->>'spl_onboarding_secret';
 if v_secret is null then return new;end if;
 if v_secret !~ '^[a-f0-9]{64}$' then raise exception 'Invalid registration proof';end if;
 select * into t from spl_onboard_private.phone_tickets where secret_hash=encode(extensions.digest(v_secret,'sha256'),'hex') for update;
 if not found or t.state<>'reserved' or t.expires_at<=now() or t.email is distinct from lower(new.email)
 or spl_onboard_private.mobile_in_use(t.mobile) then raise exception 'Invalid or expired registration proof';end if;
 perform pg_advisory_xact_lock(hashtextextended(t.mobile,82745623));
 if spl_onboard_private.mobile_in_use(t.mobile) then raise exception 'Registration unavailable';end if;
 update spl_onboard_private.phone_tickets set state='claimed',user_id=new.id where id=t.id;
 new.raw_user_meta_data:=(new.raw_user_meta_data-'spl_onboarding_secret')||jsonb_build_object('full_name',t.full_name,'referral_code',nullif(t.referral,''));
 return new;
end $$;
create function spl_onboard_private.bind_phone() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare t spl_onboard_private.phone_tickets%rowtype;
begin
 select * into t from spl_onboard_private.phone_tickets where user_id=new.id and state='claimed';
 if not found then return new;end if;
 insert into public.spl_mobile_otp_requests(user_id,mobile_e164,verification_mode,provider_request_id,status,verification_attempts,created_at,expires_at,verified_at,consumed_at)
 values(new.id,'+91'||t.mobile,'first_time_mobile',t.provider_ref,'consumed',t.attempts,t.verified_at,t.expires_at,t.verified_at,now());
 update public.profiles set mobile_number=t.mobile,mobile_verified=true where id=new.id;
 if not found then raise exception 'Registration profile unavailable';end if;
 insert into spl_experience_private.policy_acceptances(user_id,slug,revision) values(new.id,'terms',t.terms_revision),(new.id,'privacy',t.privacy_revision) on conflict do nothing;
 return new;
end $$;
revoke all on function spl_onboard_private.claim_phone(),spl_onboard_private.bind_phone() from public,anon,authenticated;
create trigger zz_spl_onboarding_claim before insert on auth.users for each row execute function spl_onboard_private.claim_phone();
create trigger zzz_spl_onboarding_bind after insert on auth.users for each row execute function spl_onboard_private.bind_phone();

-- Explicit account security actions revoke remembered PIN devices, not only active sessions.
create function public.spl_revoke_trusted_devices(p_keep_hash text default null) returns boolean
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if not spl_access_private.session_ok(false) then raise exception 'Sign in again' using errcode='42501';end if;
 delete from spl_onboard_private.devices where user_id=auth.uid() and (p_keep_hash is null or secret_hash<>p_keep_hash);
 return true;
end $$;
revoke all on function public.spl_revoke_trusted_devices(text) from public,anon,authenticated;
grant execute on function public.spl_revoke_trusted_devices(text) to authenticated;
create function spl_onboard_private.revoke_changed_identity() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if old.email is distinct from new.email or old.encrypted_password is distinct from new.encrypted_password
 then delete from spl_onboard_private.devices where user_id=new.id;end if;
 return new;
end $$;
create function spl_onboard_private.revoke_changed_pin() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if tg_op='DELETE' then delete from spl_onboard_private.devices where user_id=old.user_id;return old;end if;
 if old.pin_hash is distinct from new.pin_hash then delete from spl_onboard_private.devices where user_id=new.user_id;end if;
 return new;
end $$;
revoke all on function spl_onboard_private.revoke_changed_identity(),spl_onboard_private.revoke_changed_pin() from public,anon,authenticated;
create trigger spl_onboard_revoke_identity after update of email,encrypted_password on auth.users for each row execute function spl_onboard_private.revoke_changed_identity();
create trigger spl_onboard_revoke_pin after update of pin_hash or delete on public.user_security_pins for each row execute function spl_onboard_private.revoke_changed_pin();
create function spl_onboard_private.sweep() returns void
language sql security definer set search_path=pg_catalog,pg_temp as $$
 delete from spl_onboard_private.phone_tickets where created_at<now()-interval '2 days';
 delete from spl_onboard_private.devices where expires_at<=now();
$$;
revoke all on function spl_onboard_private.sweep() from public,anon,authenticated;
select cron.schedule('spl-onboarding-retention','23 * * * *','select spl_onboard_private.sweep()');
