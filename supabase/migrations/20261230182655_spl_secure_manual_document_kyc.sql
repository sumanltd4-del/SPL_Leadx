-- Separate manual document workflow. No government/provider or payout verification changes.
create extension if not exists pg_cron;
create schema spl_document_private;
revoke all on schema spl_document_private from public, anon, authenticated, service_role;
create table spl_document_private.config (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false,
  last_sweep timestamptz
);
insert into spl_document_private.config(singleton) values (true);
create table spl_document_private.cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  submitted_name text not null check(char_length(submitted_name) between 2 and 120),
  pan_tail text not null check(pan_tail ~ '^[0-9]{3}[A-Z]$'),
  status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '7 days',
  reviewed_at timestamptz,
  reviewer_id uuid references auth.users(id) on delete set null,
  decision_reason text check(decision_reason in ('unclear','mismatch','ineligible','other')),
  delete_after timestamptz,
  consent_version text not null check(consent_version='manual-pan-v1')
);
create unique index spl_document_one_pending on spl_document_private.cases(user_id) where status='pending';
create unique index spl_document_one_approved on spl_document_private.cases(user_id) where status='approved';
create index spl_document_member_history on spl_document_private.cases(user_id,created_at desc);
create index spl_document_queue on spl_document_private.cases(status,created_at desc);
create table spl_document_private.evidence (
  case_id uuid primary key references spl_document_private.cases(id) on delete cascade,
  pan_cipher bytea not null,
  selfie_cipher bytea not null
);
create table spl_document_private.audit (
  id bigint generated always as identity primary key,
  case_id uuid references spl_document_private.cases(id) on delete cascade,
  actor uuid references auth.users(id) on delete set null,
  session_id text,
  action text not null check(action in ('submitted','opened','approved','rejected','withdrawn','erased','enabled','disabled')),
  created_at timestamptz not null default now()
);
create index spl_document_audit_session on spl_document_private.audit(case_id,actor,session_id,created_at desc);
alter table spl_document_private.config enable row level security;
alter table spl_document_private.cases enable row level security;
alter table spl_document_private.evidence enable row level security;
alter table spl_document_private.audit enable row level security;
revoke all on all tables in schema spl_document_private from public, anon, authenticated, service_role;
revoke all on all sequences in schema spl_document_private from public, anon, authenticated, service_role;
do $$
begin
 if not exists(select 1 from vault.secrets where name='spl_manual_document_key_v1') then
   perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'spl_manual_document_key_v1','Application encryption for manual document evidence');
 end if;
end $$;
create function spl_document_private.key_v1() returns text
language sql stable security definer set search_path=pg_catalog,pg_temp
as $$ select decrypted_secret from vault.decrypted_secrets where name='spl_manual_document_key_v1' $$;
create function spl_document_private.ready() returns boolean
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select coalesce((select enabled and last_sweep>now()-interval '2 hours' from spl_document_private.config where singleton),false)
 and exists(select 1 from spl_access_private.owners o join auth.mfa_factors f on f.user_id=o.user_id
   join public.user_roles r on r.id=o.user_id and r.role='admin' join public.profiles p on p.id=o.user_id
   where f.status::text='verified' and p.account_status='active')
 and exists(select 1 from vault.secrets where name='spl_manual_document_key_v1')
 and exists(select 1 from cron.job where jobname='spl-manual-document-retention' and active)
 and current_setting('log_statement') in ('none','ddl')
 and current_setting('log_parameter_max_length_on_error')='0'
 and current_setting('log_min_duration_statement')='-1'
 and current_setting('log_min_duration_sample')='-1'
 and current_setting('log_transaction_sample_rate')='0'
$$;
create function spl_document_private.sweep() returns void
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 update spl_document_private.cases set status='expired',reviewed_at=now(),delete_after=now()
 where status='pending' and expires_at<=now();
 delete from spl_document_private.evidence e using spl_document_private.cases c
 where e.case_id=c.id and c.delete_after<=now();
 update spl_document_private.config set last_sweep=now() where singleton;
end $$;
create function spl_document_private.jpeg(p_base64 text) returns bytea
language plpgsql immutable set search_path=pg_catalog,pg_temp as $$
declare b bytea;
begin
 if p_base64 is null or char_length(p_base64) not between 100 and 700000 or p_base64 !~ '^[A-Za-z0-9+/]+={0,2}$' then
   raise exception 'Invalid image' using errcode='22023';
 end if;
 b:=decode(p_base64,'base64');
 if octet_length(b) not between 75 and 524288 or substring(b from 1 for 3)<>decode('ffd8ff','hex')
 or substring(b from octet_length(b)-1 for 2)<>decode('ffd9','hex') then
   raise exception 'Invalid JPEG' using errcode='22023';
 end if;
 return b;
end $$;
create function spl_document_private.summary(p_case spl_document_private.cases) returns jsonb
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select jsonb_build_object('id',p_case.id,'status',case when p_case.status='pending' and p_case.expires_at<=now() then 'expired' else p_case.status end,
 'name',p_case.submitted_name,'pan_mask','••••••'||p_case.pan_tail,'created_at',p_case.created_at,
 'expires_at',p_case.expires_at,'reviewed_at',p_case.reviewed_at,'reason',p_case.decision_reason,
 'delete_after',p_case.delete_after,'evidence_retained',exists(select 1 from spl_document_private.evidence e where e.case_id=p_case.id),
 'name_current',p_case.status='approved' and exists(select 1 from public.profiles p where p.id=p_case.user_id and
  coalesce(nullif(p.verified_legal_name,''),p.full_legal_name)=p_case.submitted_name))
$$;
create function spl_document_private.self(p_action text, p_case_id uuid, p_name text, p_tail text, p_pan text, p_selfie text, p_consent text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare m uuid:=auth.uid(); c spl_document_private.cases; k text; a bytea; b bytea;
begin
 if not spl_access_private.session_ok(false) then raise exception 'Sign in again' using errcode='42501'; end if;
 if p_action='submit' then
   if not spl_document_private.ready() then raise exception 'Document collection unavailable' using errcode='55000'; end if;
   if p_case_id is null or p_consent is distinct from 'manual-pan-v1' or p_name is null or
    char_length(btrim(p_name)) not between 2 and 120 or p_name ~ '[[:cntrl:]]' or p_tail is null or p_tail !~ '^[0-9]{3}[A-Z]$' then
    raise exception 'Check details and consent' using errcode='22023';
   end if;
   perform pg_advisory_xact_lock(792411,1);
   select * into c from spl_document_private.cases where id=p_case_id and user_id=m;
   if found then return jsonb_build_object('ready',spl_document_private.ready(),'case',spl_document_private.summary(c)); end if;
   if exists(select 1 from spl_document_private.cases where user_id=m and status in ('pending','approved')) then raise exception 'Existing request' using errcode='55000'; end if;
   if (select count(*) from spl_document_private.cases where user_id=m and created_at>now()-interval '7 days')>=3 then raise exception 'Request limit reached' using errcode='55000'; end if;
   -- Keep document storage bounded; encrypted evidence is not in a public bucket.
   if (select count(*) from spl_document_private.evidence)>=50 then raise exception 'Review capacity reached' using errcode='55000'; end if;
   a:=spl_document_private.jpeg(p_pan); b:=spl_document_private.jpeg(p_selfie);
   k:=spl_document_private.key_v1();
   if k is null then raise exception 'Encryption unavailable' using errcode='55000'; end if;
   insert into spl_document_private.cases(id,user_id,submitted_name,pan_tail,consent_version)
   values(p_case_id,m,btrim(p_name),p_tail,p_consent) returning * into c;
   insert into spl_document_private.evidence(case_id,pan_cipher,selfie_cipher)
   values(c.id,extensions.pgp_sym_encrypt_bytea(a,k,'cipher-algo=aes256,compress-algo=0'),extensions.pgp_sym_encrypt_bytea(b,k,'cipher-algo=aes256,compress-algo=0'));
   insert into spl_document_private.audit(case_id,actor,action) values(c.id,m,'submitted');
 elsif p_action in ('withdraw','erase') then
   select * into c from spl_document_private.cases where id=p_case_id and user_id=m for update;
   if not found or (p_action='withdraw' and c.status<>'pending') or (p_action='erase' and c.status='pending') then
    raise exception 'Invalid request' using errcode='42501';
   end if;
   if p_action='withdraw' then update spl_document_private.cases set status='withdrawn',reviewed_at=now(),delete_after=now() where id=c.id returning * into c; end if;
   delete from spl_document_private.evidence where case_id=c.id;
   insert into spl_document_private.audit(case_id,actor,action) values(c.id,m,case when p_action='erase' then 'erased' else 'withdrawn' end);
 elsif p_action='status' then
   select * into c from spl_document_private.cases where user_id=m order by created_at desc limit 1;
 else raise exception 'Invalid action' using errcode='22023';
 end if;
 return jsonb_build_object('ready',spl_document_private.ready(),'case',case when c.id is not null then spl_document_private.summary(c) else null end);
end $$;
create function spl_document_private.review(p_action text,p_case_id uuid,p_name text,p_tail text,p_reason text,p_attest boolean,p_filter text,p_offset integer) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare m uuid:=auth.uid(); c spl_document_private.cases; s text:=auth.jwt()->>'session_id'; e spl_document_private.evidence; k text; trusted text; results jsonb; 
begin
 if not spl_access_private.is_owner() or not spl_access_private.session_ok(true) then raise exception 'Super Admin MFA required' using errcode='42501'; end if;
 if p_action in ('enable','disable') then
   update spl_document_private.config set enabled=(p_action='enable') where singleton;
   if p_action='enable' and not spl_document_private.ready() then raise exception 'Retention or security readiness incomplete' using errcode='55000'; end if;
   insert into spl_document_private.audit(actor,session_id,action) values(m,s,case when p_action='enable' then 'enabled' else 'disabled' end);
 elsif p_action='open' then
   select * into c from spl_document_private.cases where id=p_case_id and user_id<>m and status='pending' and expires_at>now() for update;
   if not found then raise exception 'Evidence unavailable' using errcode='42501'; end if;
   select * into e from spl_document_private.evidence where case_id=c.id;
   if not found then raise exception 'Evidence unavailable' using errcode='55000'; end if;
   k:=spl_document_private.key_v1();
   if k is null then raise exception 'Evidence unavailable' using errcode='55000'; end if;
   insert into spl_document_private.audit(case_id,actor,session_id,action) values(c.id,m,s,'opened');
   return jsonb_build_object('case',spl_document_private.summary(c),'pan',encode(extensions.pgp_sym_decrypt_bytea(e.pan_cipher,k),'base64'),
     'selfie',encode(extensions.pgp_sym_decrypt_bytea(e.selfie_cipher,k),'base64'));
 elsif p_action in ('approve','reject') then
   select * into c from spl_document_private.cases where id=p_case_id and user_id<>m and status='pending' and expires_at>now() for update;
   if not found or not exists(select 1 from spl_document_private.audit where case_id=c.id and actor=m and session_id=s and action='opened' and created_at>now()-interval '15 minutes') then
    raise exception 'Open evidence again before deciding' using errcode='42501';
   end if;
   if p_action='approve' then
     if p_attest is distinct from true or p_name is null or btrim(p_name)<>c.submitted_name or p_tail is distinct from c.pan_tail then raise exception 'Document details must match' using errcode='22023'; end if;
     select nullif(verified_legal_name,'') into trusted from public.profiles where id=c.user_id for update;
     if not found or (trusted is not null and trusted<>c.submitted_name) then raise exception 'Existing identity conflict; use separate identity review' using errcode='55000'; end if;
     -- Update profile name only; never update provider-verified fields, bank, face or payment eligibility.
     update public.profiles set full_legal_name=c.submitted_name where id=c.user_id;
   elsif p_reason is null or p_reason not in ('unclear','mismatch','ineligible','other') then raise exception 'Select a reason' using errcode='22023';
   end if;
   update spl_document_private.cases set status=case when p_action='approve' then 'approved' else 'rejected' end,
     reviewed_at=now(),reviewer_id=m,decision_reason=case when p_action='reject' then p_reason else null end,
     delete_after=now()+interval '30 days' where id=c.id returning * into c;
   insert into spl_document_private.audit(case_id,actor,session_id,action) values(c.id,m,s,case when p_action='approve' then 'approved' else 'rejected' end);
 elsif p_action<>'list' then raise exception 'Invalid action' using errcode='22023';
 end if;
 if p_filter not in ('all','pending','approved','rejected','withdrawn','expired') or p_offset is null or p_offset not between 0 and 5000 then raise exception 'Invalid filter' using errcode='22023'; end if;
 select coalesce(jsonb_agg(q.item order by q.created_at desc),'[]'::jsonb) into results from
 (select spl_document_private.summary(cases) as item,created_at from spl_document_private.cases where p_filter='all' or
   (case when status='pending' and expires_at<=now() then 'expired' else status end)=p_filter
   order by created_at desc,id desc limit 21 offset p_offset) q;
 return jsonb_build_object('ready',spl_document_private.ready(),'enabled',(select enabled from spl_document_private.config where singleton),
 'last_sweep',(select last_sweep from spl_document_private.config where singleton),'cases',results);
end $$;
-- All internal functions default-deny; only the two explicitly checked entrypoints are callable.
revoke all on all functions in schema spl_document_private from public,anon,authenticated,service_role;
grant usage on schema spl_document_private to authenticated;
grant execute on function spl_document_private.self(text,uuid,text,text,text,text,text) to authenticated;
grant execute on function spl_document_private.review(text,uuid,text,text,text,boolean,text,integer) to authenticated;
create function public.spl_document_self(p_action text default 'status',p_case_id uuid default null,p_name text default null,p_tail text default null,p_pan text default null,p_selfie text default null,p_consent text default null)
returns jsonb language sql security invoker set search_path=pg_catalog,pg_temp as $$
 select spl_document_private.self(p_action,p_case_id,p_name,p_tail,p_pan,p_selfie,p_consent)
$$;
create function public.spl_document_review(p_action text default 'list',p_case_id uuid default null,p_name text default null,p_tail text default null,p_reason text default null,p_attest boolean default false,p_filter text default 'pending',p_offset integer default 0)
returns jsonb language sql security invoker set search_path=pg_catalog,pg_temp as $$
 select spl_document_private.review(p_action,p_case_id,p_name,p_tail,p_reason,p_attest,p_filter,p_offset)
$$;
revoke all on function public.spl_document_self(text,uuid,text,text,text,text,text) from public,anon,authenticated,service_role;
revoke all on function public.spl_document_review(text,uuid,text,text,text,boolean,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.spl_document_self(text,uuid,text,text,text,text,text) to authenticated;
grant execute on function public.spl_document_review(text,uuid,text,text,text,boolean,text,integer) to authenticated;
select cron.schedule('spl-manual-document-retention','15 * * * *','select spl_document_private.sweep()');
select spl_document_private.sweep();

notify pgrst,'reload schema';
