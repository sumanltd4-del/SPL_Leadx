-- Member display sync, private user-managed avatars, owner-only manual address review and versioned policy publishing.
CREATE OR REPLACE FUNCTION public.spl_document_self(p_action text DEFAULT 'status', p_case_id uuid DEFAULT NULL, p_name text DEFAULT NULL, p_tail text DEFAULT NULL, p_pan text DEFAULT NULL, p_selfie text DEFAULT NULL, p_consent text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO 'pg_catalog','pg_temp' AS $$
 select spl_document_private.self(p_action,p_case_id,p_name,p_tail,p_pan,p_selfie,p_consent)||jsonb_build_object('user_id',auth.uid());
$$;
-- The public wrapper retains existing EXECUTE ACL; no identity verification flags are changed.

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('spl-profile-photos','spl-profile-photos',false,262144,array['image/jpeg']);
create policy spl_avatar_select on storage.objects for select to authenticated using
 (bucket_id='spl-profile-photos' and name=(select auth.uid())::text||'/avatar.jpg' and (select public.is_account_active()));
create policy spl_avatar_insert on storage.objects for insert to authenticated with check
 (bucket_id='spl-profile-photos' and name=(select auth.uid())::text||'/avatar.jpg' and (select public.is_account_active()));
create policy spl_avatar_update on storage.objects for update to authenticated using
 (bucket_id='spl-profile-photos' and name=(select auth.uid())::text||'/avatar.jpg' and (select public.is_account_active()))
 with check (bucket_id='spl-profile-photos' and name=(select auth.uid())::text||'/avatar.jpg' and (select public.is_account_active()));
create policy spl_avatar_delete on storage.objects for delete to authenticated using
 (bucket_id='spl-profile-photos' and name=(select auth.uid())::text||'/avatar.jpg' and (select public.is_account_active()));
-- Defensive condition applies even if a later broad permissive policy is added.
create policy spl_avatar_isolation on storage.objects as restrictive for all to anon,authenticated
 using(bucket_id<>'spl-profile-photos' or (auth.uid() is not null and name=(select auth.uid())::text||'/avatar.jpg'))
 with check(bucket_id<>'spl-profile-photos' or (auth.uid() is not null and name=(select auth.uid())::text||'/avatar.jpg'));

create schema spl_experience_private;
revoke all on schema spl_experience_private from public,anon,authenticated;
grant usage on schema spl_experience_private to anon,authenticated;

create table spl_experience_private.address_audit(
 id bigint generated always as identity primary key, target_id uuid references auth.users(id) on delete set null,
 actor_id uuid references auth.users(id) on delete set null, session_id text, action text not null,
 old_status text, new_status text, reason text, opened_version timestamptz, created_at timestamptz not null default now()
);
alter table spl_experience_private.address_audit enable row level security;
revoke all on spl_experience_private.address_audit from public,anon,authenticated;
create index on spl_experience_private.address_audit(target_id,actor_id,created_at desc);

create function spl_experience_private.owner_mfa() returns boolean language sql stable security definer set search_path='pg_catalog','pg_temp'
as $$ select spl_access_private.is_owner() and spl_access_private.session_ok(true); $$;

create function spl_experience_private.address_review(p_action text,p_status text,p_offset integer,p_target uuid,p_expected timestamptz,p_reason text,p_attest boolean)
returns jsonb language plpgsql security definer set search_path='pg_catalog','pg_temp' as $$
declare m uuid:=auth.uid(); s text:=auth.jwt()->>'session_id'; req public.spl_user_addresses%rowtype; results jsonb; old_status text; next_status text;
begin
 if not spl_experience_private.owner_mfa() then raise exception 'Owner MFA required' using errcode='42501';end if;
 if p_action is null or p_offset is null or p_offset not between 0 and 5000 or p_status is null or p_status not in ('all','pending','under_review','verification_required','verified','rejected') then raise exception 'Invalid queue filter' using errcode='22023';end if;
 if p_action='list' then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.updated_at desc,q.user_id),'[]'::jsonb) into results from (
   select a.user_id,p.public_uid as member_code,coalesce(p.verified_legal_name,p.full_legal_name,'Member') as name,a.verification_status as status,
    a.updated_at,a.submitted_at,a.verified_at,a.user_id=m as own_request
   from public.spl_user_addresses a join public.profiles p on p.id=a.user_id
   where p_status='all' or a.verification_status=p_status order by a.updated_at desc,a.user_id limit 21 offset p_offset) q;
  return jsonb_build_object('rows',results);
 end if;
 if p_target is null or p_target=m then raise exception 'Independent reviewer required' using errcode='42501';end if;
 select * into req from public.spl_user_addresses where user_id=p_target for update;
 if not found then raise exception 'Request unavailable' using errcode='55000';end if;
 if p_action='open' then
  insert into spl_experience_private.address_audit(target_id,actor_id,session_id,action,old_status,new_status,opened_version) values(req.user_id,m,s,'opened',req.verification_status,req.verification_status,req.updated_at);
  return jsonb_build_object('user_id',req.user_id,'status',req.verification_status,'updated_at',req.updated_at,'submitted_at',req.submitted_at,'verified_at',req.verified_at,
  'house_number',req.house_number,'street_locality',req.street_locality,'city_village',req.city_village,'landmark',req.landmark,'post_office',req.post_office,'pin_code',req.pin_code,
  'state_name',(select state_name from public.spl_india_states where state_code=req.state_code),
  'district_name',(select district_name from public.spl_india_districts where district_code=req.district_code and state_code=req.state_code),
  'reason',req.verification_note);
 end if;
 if p_action not in ('start','approve','correction','reject') or req.updated_at is distinct from p_expected or req.verification_status not in ('pending','under_review','rejected') or
    not exists(select 1 from spl_experience_private.address_audit where target_id=req.user_id and actor_id=m and session_id=s and action='opened' and opened_version=req.updated_at and created_at>now()-interval '15 minutes')
 then raise exception 'Refresh and reopen the pending request' using errcode='55000';end if;
 if p_action='approve' and (p_attest is distinct from true or req.verification_status='rejected') then raise exception 'Independent address evidence must be checked' using errcode='22023';end if;
 if p_action in ('correction','reject') and (p_reason is null or p_reason not in ('incomplete','mismatch','evidence_required','unverifiable')) then raise exception 'Select a reason' using errcode='22023';end if;
 if p_action='start' and req.verification_status<>'pending' then raise exception 'Already reviewed' using errcode='55000';end if;
 if p_action='reject' and req.verification_status='rejected' then raise exception 'Already rejected' using errcode='55000';end if;
 old_status:=req.verification_status;
 next_status:=case p_action when 'start' then 'under_review' when 'approve' then 'verified' when 'correction' then 'verification_required' else 'rejected' end;
 update public.spl_user_addresses set verification_status=next_status,verified_at=case when next_status='verified' then now() else null end,
 verified_by=case when next_status='verified' then m else null end,
 verification_method=case when next_status='verified' then 'manual_evidence_review' else null end,
 verification_note=case when p_action in ('correction','reject') then p_reason else null end,updated_at=clock_timestamp() where user_id=req.user_id;
 insert into spl_experience_private.address_audit(target_id,actor_id,session_id,action,old_status,new_status,reason)
 values(req.user_id,m,s,p_action,old_status,next_status,case when p_action in ('correction','reject') then p_reason else null end);
 return jsonb_build_object('success',true,'status',next_status);
end $$;

create function public.spl_address_review(p_action text default 'list',p_status text default 'pending',p_offset integer default 0,p_target uuid default null,p_expected timestamptz default null,p_reason text default null,p_attest boolean default false)
returns jsonb language sql security invoker set search_path='pg_catalog','pg_temp' as $$
 select spl_experience_private.address_review(p_action,p_status,p_offset,p_target,p_expected,p_reason,p_attest);
$$;

-- Preserve locked verified/pending addresses. Allow resubmission only after owner explicitly requests correction.
create or replace function public.spl_submit_user_address(p_state_code integer,p_district_code integer,p_house_number text,p_street_locality text,p_city_village text,p_landmark text,p_post_office text,p_pin_code text,p_confirmed boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'Login required';end if;
 if public.is_account_active() is not true or spl_access_private.session_ok(false) is not true then raise exception 'Account restricted';end if;
 if p_confirmed is not true then raise exception 'Confirmation required';end if;
 perform 1 from public.spl_india_districts d join public.spl_india_states s on s.state_code=d.state_code
 where d.district_code=p_district_code and s.state_code=p_state_code and d.is_active and s.is_active for share of d,s;
 if not found then raise exception 'Invalid location';end if;
 insert into public.spl_user_addresses(user_id,state_code,district_code,house_number,street_locality,city_village,landmark,post_office,pin_code,verification_status)
 values(v_uid,p_state_code,p_district_code,nullif(btrim(p_house_number),''),btrim(p_street_locality),btrim(p_city_village),nullif(btrim(p_landmark),''),btrim(p_post_office),btrim(p_pin_code),'pending')
 on conflict(user_id) do update set state_code=excluded.state_code,district_code=excluded.district_code,house_number=excluded.house_number,street_locality=excluded.street_locality,
 city_village=excluded.city_village,landmark=excluded.landmark,post_office=excluded.post_office,pin_code=excluded.pin_code,verification_status='pending',verification_method=null,
 verification_note=null,verified_at=null,verified_by=null,submitted_at=clock_timestamp(),updated_at=clock_timestamp()
 where public.spl_user_addresses.verification_status='verification_required';
 if not found then raise exception 'Address already locked';end if;
 insert into public.personal_identity_audit_logs(user_id,actor_id,actor_role,action_type,field_name,summary,metadata)
 values(v_uid,v_uid,'user','address_submitted','address','Address submitted and locked',jsonb_build_object('state_code',p_state_code,'district_code',p_district_code));
 return jsonb_build_object('success',true,'address_locked',true,'verification_status','pending');
end $$;

-- Policy revisions are immutable. Drafts and decisions are owner-only; the public only sees published rows.
create table spl_experience_private.policy_versions(
 slug text not null, revision integer not null check(revision>=1), content jsonb not null,
 published_at timestamptz not null default now(), published_by uuid references auth.users(id) on delete set null,
 change_reason text not null, primary key(slug,revision)
);
create table spl_experience_private.policy_drafts(
 slug text primary key, base_revision integer not null, draft_version integer not null check(draft_version>=1),
 content jsonb not null, updated_at timestamptz not null default now(), updated_by uuid references auth.users(id) on delete set null
);
create table spl_experience_private.policy_acceptances(
 user_id uuid not null references auth.users(id) on delete cascade, slug text not null, revision integer not null,
 accepted_at timestamptz not null default now(), primary key(user_id,slug,revision),
 foreign key(slug,revision) references spl_experience_private.policy_versions(slug,revision)
);
alter table spl_experience_private.policy_versions enable row level security;
alter table spl_experience_private.policy_drafts enable row level security;
alter table spl_experience_private.policy_acceptances enable row level security;
revoke all on spl_experience_private.policy_versions,spl_experience_private.policy_drafts,spl_experience_private.policy_acceptances from public,anon,authenticated;

create function spl_experience_private.policies(p_slug text,p_revision integer)
returns jsonb language sql stable security definer set search_path='pg_catalog','pg_temp' as $$
 select coalesce(jsonb_agg(v.content||jsonb_build_object('revision',v.revision) order by v.content->>'cardNumber'),'[]'::jsonb)
 from spl_experience_private.policy_versions v
 where (p_slug is null or v.slug=p_slug)
 and ((p_slug is not null and p_revision is not null and v.revision=p_revision)
 or (p_revision is null and v.revision=(select max(n.revision) from spl_experience_private.policy_versions n where n.slug=v.slug)));
$$;
create function public.spl_public_policies(p_slug text default null,p_revision integer default null)
returns jsonb language sql stable security invoker set search_path='pg_catalog','pg_temp' as $$select spl_experience_private.policies(p_slug,p_revision);$$;

create function spl_experience_private.valid_policy(p_content jsonb,p_slug text) returns boolean
language plpgsql immutable set search_path='pg_catalog','pg_temp' as $$
declare sec jsonb; para jsonb;
begin
 if p_content is null or jsonb_typeof(p_content)<>'object' or octet_length(p_content::text)>60000 or p_content->>'slug' is distinct from p_slug
 or jsonb_typeof(p_content->'title') is distinct from 'string' or length(btrim(p_content->>'title')) not between 2 and 120
 or jsonb_typeof(p_content->'cardDescription') is distinct from 'string' or length(btrim(p_content->>'cardDescription')) not between 2 and 500
 or jsonb_typeof(p_content->'intro') is distinct from 'string' or length(btrim(p_content->>'intro')) not between 2 and 5000
 or jsonb_typeof(p_content->'importantNotice') is distinct from 'string' or length(p_content->>'importantNotice')>5000
 or jsonb_typeof(p_content->'sections') is distinct from 'array' then return false;end if;
 if jsonb_array_length(p_content->'sections') not between 1 and 40 then return false;end if;
 for sec in select value from jsonb_array_elements(p_content->'sections') loop
  if jsonb_typeof(sec)<>'object' or jsonb_typeof(sec->'heading') is distinct from 'string' or length(btrim(sec->>'heading')) not between 1 and 200 or jsonb_typeof(sec->'paragraphs') is distinct from 'array' then return false;end if;
  if jsonb_array_length(sec->'paragraphs') not between 1 and 30 then return false;end if;
  for para in select value from jsonb_array_elements(sec->'paragraphs') loop
   if jsonb_typeof(para)<>'string' or length(btrim(para#>>'{}')) not between 1 and 6000 then return false;end if;
  end loop;
 end loop;
 return true;
end $$;

create function spl_experience_private.policy_admin(p_action text,p_slug text,p_content jsonb,p_base integer,p_draft integer,p_reason text,p_attest boolean)
returns jsonb language plpgsql security definer set search_path='pg_catalog','pg_temp' as $$
declare v spl_experience_private.policy_versions%rowtype; d spl_experience_private.policy_drafts%rowtype; c jsonb; h jsonb; today text:=to_char(now() at time zone 'Asia/Kolkata','DD Mon YYYY');
begin
 if not spl_experience_private.owner_mfa() then raise exception 'Owner MFA required' using errcode='42501';end if;
 if p_action='list' then
  return jsonb_build_object('policies',spl_experience_private.policies(null,null),'drafts',coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'draft_version',draft_version,'base_revision',base_revision,'updated_at',updated_at)) from spl_experience_private.policy_drafts),'[]'::jsonb));
 end if;
 if p_slug is null then raise exception 'Select a policy' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtext('spl-policy:'||p_slug));
 select * into v from spl_experience_private.policy_versions where slug=p_slug order by revision desc limit 1;
 if not found then raise exception 'Unknown policy' using errcode='22023';end if;
 select * into d from spl_experience_private.policy_drafts where slug=p_slug for update;
 if p_action in ('save','publish') and (p_base is distinct from v.revision or coalesce(d.draft_version,0) is distinct from p_draft) then raise exception 'Policy changed; reload before editing' using errcode='55000';end if;
 if p_action='save' then
  if not spl_experience_private.valid_policy(p_content,p_slug) then raise exception 'Invalid policy content' using errcode='22023';end if;
  -- Routing, identity and version metadata are server controlled, text is plain JSON rendered as escaped text.
  c:=v.content||jsonb_build_object('title',p_content->'title','cardDescription',p_content->'cardDescription','intro',p_content->'intro','importantNotice',p_content->'importantNotice','sections',p_content->'sections');
  insert into spl_experience_private.policy_drafts(slug,base_revision,draft_version,content,updated_by) values(p_slug,v.revision,coalesce(d.draft_version,0)+1,c,auth.uid())
  on conflict(slug) do update set base_revision=excluded.base_revision,draft_version=excluded.draft_version,content=excluded.content,updated_at=now(),updated_by=excluded.updated_by;
 elsif p_action='publish' then
  if d.slug is null or not spl_experience_private.valid_policy(d.content,p_slug) or p_attest is distinct from true or p_reason is null or length(btrim(p_reason)) not between 5 and 500 or
     (d.content-'effectiveDate'-'lastUpdated'-'version')::text ~* '\[insert [^]]+\]' then raise exception 'Complete placeholders, review content and enter a change reason before publishing' using errcode='22023';end if;
  c:=d.content||jsonb_build_object('version','v'||(v.revision+1)::text,'effectiveDate',today,'lastUpdated',today);
  insert into spl_experience_private.policy_versions(slug,revision,content,published_by,change_reason) values(p_slug,v.revision+1,c,auth.uid(),btrim(p_reason));
  delete from spl_experience_private.policy_drafts where slug=p_slug;
 elsif p_action<>'get' then raise exception 'Invalid action' using errcode='22023';end if;
 select * into v from spl_experience_private.policy_versions where slug=p_slug order by revision desc limit 1;
 select * into d from spl_experience_private.policy_drafts where slug=p_slug;
 select coalesce(jsonb_agg(jsonb_build_object('revision',revision,'version',content->>'version','published_at',published_at,'reason',change_reason) order by revision desc),'[]'::jsonb) into h from (select * from spl_experience_private.policy_versions where slug=p_slug order by revision desc limit 100) hist;
 return jsonb_build_object('published',v.content||jsonb_build_object('revision',v.revision),'draft',d.content,'draft_version',coalesce(d.draft_version,0),'history',h);
end $$;
create function public.spl_policy_admin(p_action text default 'list',p_slug text default null,p_content jsonb default null,p_base integer default null,p_draft integer default null,p_reason text default null,p_attest boolean default false)
returns jsonb language sql security invoker set search_path='pg_catalog','pg_temp' as $$select spl_experience_private.policy_admin(p_action,p_slug,p_content,p_base,p_draft,p_reason,p_attest);$$;

create function spl_experience_private.accept_policies(p_terms integer,p_privacy integer) returns boolean
language plpgsql security definer set search_path='pg_catalog','pg_temp' as $$
begin
 if not spl_access_private.session_ok(false) then raise exception 'Sign in again' using errcode='42501';end if;
 if not exists(select 1 from spl_experience_private.policy_versions where slug='terms' and revision=p_terms)
 or not exists(select 1 from spl_experience_private.policy_versions where slug='privacy' and revision=p_privacy) then raise exception 'Invalid policy revision' using errcode='22023';end if;
 insert into spl_experience_private.policy_acceptances(user_id,slug,revision) values(auth.uid(),'terms',p_terms),(auth.uid(),'privacy',p_privacy) on conflict do nothing;
 return true;
end $$;
create function public.spl_accept_policies(p_terms integer,p_privacy integer) returns boolean
language sql security invoker set search_path='pg_catalog','pg_temp' as $$select spl_experience_private.accept_policies(p_terms,p_privacy);$$;

revoke all on all functions in schema spl_experience_private from public,anon,authenticated;
revoke all on function public.spl_address_review(text,text,integer,uuid,timestamptz,text,boolean),public.spl_public_policies(text,integer),public.spl_policy_admin(text,text,jsonb,integer,integer,text,boolean),public.spl_accept_policies(integer,integer) from public,anon,authenticated;
grant execute on function spl_experience_private.policies(text,integer),public.spl_public_policies(text,integer) to anon,authenticated;
grant execute on function spl_experience_private.address_review(text,text,integer,uuid,timestamptz,text,boolean),spl_experience_private.policy_admin(text,text,jsonb,integer,integer,text,boolean),spl_experience_private.accept_policies(integer,integer),public.spl_address_review(text,text,integer,uuid,timestamptz,text,boolean),public.spl_policy_admin(text,text,jsonb,integer,integer,text,boolean),public.spl_accept_policies(integer,integer) to authenticated;

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('terms',1,$splseed${"slug":"terms","cardNumber":"01","iconName":"FileText","title":"Terms & Conditions","cardDescription":"User agreement, platform rules and conditions.","route":"/app/legal/terms","accent":"emerald","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"These Terms & Conditions govern access to and use of SPL LEADX (https://splleadx.vercel.app), including campaign discovery, lead submission, wallet tracking, referrals, and account services.","importantNotice":"SPL LEADX is a digital campaign discovery, lead submission, task management, and reward tracking platform. It does not guarantee fixed or minimum income.","relatedSlugs":["privacy","rewards","campaigns"],"sections":[{"heading":"1. Introduction & Acceptance","paragraphs":["Welcome to SPL LEADX. By creating an account, logging in, or using the platform, you agree to comply with these Terms & Conditions and applicable Indian laws.","If you do not agree with these Terms, please discontinue using SPL LEADX."]},{"heading":"2. Eligibility & Account Registration","paragraphs":["You must be at least 18 years old and legally competent to contract under applicable Indian law to register and participate in campaigns.","You agree to submit accurate registration details (such as full legal name, valid email address, and active mobile number) and maintain only one personal account unless expressly authorized.","You are responsible for keeping your password, 6-digit PIN, and session credentials confidential and for reporting suspected unauthorized access promptly."]},{"heading":"3. Campaign Participation & Lead Submissions","paragraphs":["Each campaign has its own eligibility criteria, instructions, timelines, verification process, and rejection conditions displayed on the platform.","Users must submit genuine, accurate leads with proper customer authorization/consent and must never use fake identities, bots, duplicate leads, or unauthorized personal data."]},{"heading":"4. Rewards, Wallet, Withdrawals & Referrals","paragraphs":["Rewards apply only to eligible activities that pass verification and provider rules. Pending rewards are not confirmed or withdrawable earnings.","Withdrawals are subject to eligibility checks, KYC/bank ownership rules where applicable, and disclosed terms. Reversals or adjustments may occur where fraud, duplicate activity, provider reversal, or verification errors are identified, with notice and a dispute opportunity.","Where the ₹50 referral campaign is active, eligibility requires valid referral registration, completion of at least one qualifying task by the referred user, verification, and administrative review."]},{"heading":"5. Prohibited Conduct, Suspension & Third-Party Campaigns","paragraphs":["Fraud, impersonation, referral manipulation, scraping, vulnerability exploitation, or misleading financial promises are strictly prohibited and may lead to suspension or termination.","Third-party campaigns are governed by their respective providers' terms and approval decisions. Subject to non-excludable statutory rights under Indian law, liability is limited to the extent permitted."]},{"heading":"6. Governing Law & Dispute Resolution","paragraphs":["Operated by [Insert Registered Legal Entity Name]. Governed by the laws of India, subject to competent courts having jurisdiction over the properly identified registered office of the operator.","Support & Grievance Contact: [Insert Official Support Email] | [Insert Grievance Officer Name] (Grievance Officer) — [Insert Grievance Officer Contact / Email]."]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('privacy',1,$splseed${"slug":"privacy","cardNumber":"02","iconName":"ShieldCheck","title":"Privacy Policy","cardDescription":"How we collect, use and protect personal information.","route":"/app/legal/privacy","accent":"turquoise","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"This Privacy Policy explains how SPL LEADX collects, uses, stores, shares, and protects personal data in alignment with the Information Technology Act, 2000, the Digital Personal Data Protection Act, 2023, and applicable DPDP rules.","importantNotice":"SPL LEADX never asks for your ATM PIN, UPI PIN, net-banking password, or banking OTP.","relatedSlugs":["terms","security","grievance"],"sections":[{"heading":"1. Categories of Information Collected","paragraphs":["Registration & Profile Data: Full name, email address, mobile number, user ID, referral code, and account timestamps.","KYC & Payment Data (when applicable): Identity/address details submitted for verification, and bank account holder name, account number, IFSC, or UPI ID for eligible withdrawals.","Campaign, Lead & Technical Data: Campaign IDs, lead details submitted by users, verification statuses, IP address, device/browser/OS metadata, session records, and error logs."]},{"heading":"2. Purpose of Processing & Customer Consent","paragraphs":["We process personal information for account creation, authentication, verification emails, campaign tracking, reward calculation, wallet/withdrawal processing, fraud prevention, support, and legal compliance.","Where users submit customer lead details, users must obtain prior authorization/consent from the individual and explain the campaign purpose."]},{"heading":"3. Information Sharing & Database Infrastructure","paragraphs":["We do not sell personal data as a general business practice. Information may be shared with relevant campaign providers, payment/verification partners, technical/hosting providers (including Supabase for authentication and database services), or authorities when required by law.","Some infrastructure providers may process data outside India in accordance with applicable Indian legal requirements."]},{"heading":"4. Retention, Security & Breach Response","paragraphs":["Data is retained only as long as reasonably necessary for operational, verification, security, dispute, or legal/financial recordkeeping obligations. Account closure does not automatically erase records required by law.","We apply reasonable technical and organizational safeguards and investigate/respond to security incidents or breaches as required by law."]},{"heading":"5. User Rights, Cookies & Grievance Contact","paragraphs":["Subject to applicable law and verification, users may request access, correction/update, erasure, consent withdrawal, nomination (where applicable), and grievance redressal.","Privacy & Grievance Contact: [Insert Official Privacy Email] | [Insert Official Support Email] | [Insert Grievance Officer Name] (Grievance Officer) — [Insert Registered Office Address]."]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('rewards',1,$splseed${"slug":"rewards","cardNumber":"03","iconName":"Wallet","title":"Reward & Withdrawal Policy","cardDescription":"Wallet balances, approved rewards, payout requirements and withdrawal rules.","route":"/app/legal/rewards","accent":"emerald","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"This policy governs how rewards are tracked in the SPL LEADX Wallet and how eligible balances may be requested for withdrawal.","importantNotice":"Pending rewards are not confirmed or withdrawable earnings. Rewards are not guaranteed income.","relatedSlugs":["terms","campaigns","referrals"],"sections":[{"heading":"1. Reward Lifecycle & Lead Outcomes","paragraphs":["Each campaign defines its own reward structure and qualifying actions. Leads or tasks may move through Pending, In Progress, Approved, Rejected, or Cancelled states.","Rejected leads and unverified activities do not generate withdrawable rewards unless expressly stated in campaign terms."]},{"heading":"2. Wallet Ledger & Reversals","paragraphs":["The wallet displays available balance, pending rewards, approved earnings, withdrawal history, and status updates.","If a reward was approved due to fraud, duplicate submissions, provider reversal, or a genuine verification error, it may be reversed or adjusted with documented reason and a dispute opportunity."]},{"heading":"3. Withdrawal Eligibility, Methods & Failures","paragraphs":["Withdrawals of eligible available balance may require meeting minimum limits (if configured), completing KYC, and using payment details (such as UPI, bank transfer, or supported redemption options where enabled) matching the verified user.","Any disclosed fee is shown before confirmation. Failed, returned, or disputed payouts can be raised via Support with transaction references."]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('campaigns',1,$splseed${"slug":"campaigns","cardNumber":"04","iconName":"ClipboardList","title":"Campaign & Lead Policy","cardDescription":"Campaign eligibility, lead submission, verification and rejection rules.","route":"/app/legal/campaigns","accent":"turquoise","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"This policy explains rules for exploring campaigns, submitting customer leads, verification workflows, and handling rejections on SPL LEADX.","importantNotice":"Submitting a lead does not guarantee approval or reward payout.","relatedSlugs":["terms","rewards","privacy"],"sections":[{"heading":"1. Campaign Eligibility & Instructions","paragraphs":["Users must review campaign rules, eligibility criteria, caps, and timelines before participating, and follow required steps accurately without misrepresenting offers.","Campaigns may be paused, modified, or closed based on partner limits or operational requirements."]},{"heading":"2. Genuine Leads, Consent & Invalid/Duplicate Rules","paragraphs":["Customer contact and application details must be accurate, genuine, and submitted only after obtaining proper consent/authorization from the customer.","Duplicate submissions, fabricated/random contact details, unauthorized data, or verification manipulation result in rejection and potential account action."]},{"heading":"3. Statuses, Verification, Appeals & Third-Party Providers","paragraphs":["Leads may show Pending, In Progress, Approved, Rejected, or Cancelled based on checks by platform reviewers, verification partners, or third-party campaign providers.","Final underwriting or product approval decisions rest with third-party providers. Users may contact Support with lead/transaction details to seek clarification."]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('referrals',1,$splseed${"slug":"referrals","cardNumber":"05","iconName":"Users","title":"Referral Policy","cardDescription":"Referral eligibility, qualifying tasks, reward conditions and referral abuse prevention.","route":"/app/legal/referrals","accent":"emerald","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"This policy defines how referral invitations, qualifying conditions, and anti-abuse controls work under the SPL LEADX referral structure.","importantNotice":"A referral sign-up alone does not guarantee a reward. Self-referrals and fake accounts are prohibited.","relatedSlugs":["terms","rewards","security"],"sections":[{"heading":"1. How Referral Qualification Works (₹50 Referral Model)","paragraphs":["An eligible registered user shares their referral code, and a new user registers using that referral code.","Where the ₹50 referral campaign is active, the referred user must complete at least one qualifying task, pass applicable verification, and undergo administrative review before the ₹50 reward is credited to the referrer's wallet."]},{"heading":"2. Anti-Abuse Rules & Status Tracking","paragraphs":["Self-referrals, duplicate accounts, bot or synthetic sign-ups, and coordinated referral abuse are prohibited and may lead to reward cancellation or account restrictions after review.","Users can track referral progress in-app; campaign amounts or rules for future promotions may be updated with prior notice."]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('refunds',1,$splseed${"slug":"refunds","cardNumber":"06","iconName":"RefreshCw","title":"Refund & Cancellation Policy","cardDescription":"Applicable payment errors, cancellations, disputes and refunds.","route":"/app/legal/refunds","accent":"turquoise","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"This policy covers accidental/duplicate payments, failed transactions, cancellations, and disputes where applicable.","importantNotice":"Where users do not pay SPL LEADX for services, user-paid refunds are not applicable to ordinary reward tracking or reward withdrawals.","relatedSlugs":["rewards","terms","grievance"],"sections":[{"heading":"1. Non-Paid Usage & Reward Withdrawals","paragraphs":["Ordinary participation and reward withdrawals on SPL LEADX do not involve users paying service fees to the platform; therefore, user-paid refund rules do not apply to standard reward flows."]},{"heading":"2. Payment Errors, Cancellations & Disputes","paragraphs":["If an applicable payment transaction faces an accidental/duplicate charge, failed status, or cancellation request, report it via Support with reference IDs and supporting evidence for review."]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('security',1,$splseed${"slug":"security","cardNumber":"07","iconName":"Lock","title":"Security & Account Policy","cardDescription":"Password security, account protection, suspension and account deletion.","route":"/app/legal/security","accent":"emerald","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"This policy covers authentication safeguards, email verification, password/6-digit PIN protection, bank/KYC change controls, suspension/termination, and account deletion.","importantNotice":"Never share your OTP, password, or 6-digit PIN with anyone.","relatedSlugs":["privacy","terms","grievance"],"sections":[{"heading":"1. Email Verification, Passwords, 6-Digit PIN & Recovery","paragraphs":["Accounts rely on email verification, strong passwords, and security controls such as a 6-digit PIN where enabled, along with account recovery options."]},{"heading":"2. Profile, KYC & Bank Change Controls","paragraphs":["Changes to profile, KYC, or bank/payout details may require verification or review to protect account integrity."]},{"heading":"3. Suspension, Termination & Account Deletion","paragraphs":["Accounts violating rules or posing security/fraud risks may be suspended or terminated. Users may request account deletion, subject to pending review/dispute checks and legal retention rules."]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');

insert into spl_experience_private.policy_versions(slug,revision,content,change_reason) values('grievance',1,$splseed${"slug":"grievance","cardNumber":"08","iconName":"Headset","title":"Grievance & Contact Policy","cardDescription":"Complaints, privacy requests, support contacts and escalation.","route":"/app/legal/grievance","accent":"turquoise","version":"v1.0","effectiveDate":"[Insert Launch Date]","lastUpdated":"5 December 2026","intro":"Contact channels for support, complaints, privacy requests, and grievance escalation on SPL LEADX.","importantNotice":"Include your registered email, relevant IDs, and clear details when submitting a request.","relatedSlugs":["privacy","terms","refunds"],"sections":[{"heading":"1. Support & Grievance Categories","paragraphs":["Reach out for account/login issues, campaign or lead disputes, wallet/withdrawal queries, referral reviews, security alerts, privacy requests, or account/data deletion requests."]},{"heading":"2. Official Contact & Grievance Officer Details","paragraphs":["Operator: [Insert Registered Legal Entity Name] · Support: [Insert Official Support Email] · Privacy: [Insert Official Privacy Email]","Grievance Officer: [Insert Grievance Officer Name] (Grievance Officer) — [Insert Grievance Officer Contact / Email] · Office: [Insert Registered Office Address]"]}]}$splseed$::jsonb,'Existing website content, preserved unchanged');
