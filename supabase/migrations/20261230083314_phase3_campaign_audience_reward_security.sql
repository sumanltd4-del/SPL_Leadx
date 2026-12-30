-- Phase 3: selected campaign entitlements, future fixed reward snapshots, least privilege.
-- Existing customer, campaign, lead, wallet, and approved-payment rows remain unmodified.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
CREATE SCHEMA IF NOT EXISTS spl_phase3_private;
REVOKE ALL ON SCHEMA spl_phase3_private FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA spl_phase3_private TO authenticated;

CREATE TABLE spl_phase3_private.campaign_access (
 campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
 partner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 starts_at timestamptz NOT NULL,
 ends_at timestamptz,
 granted_at timestamptz NOT NULL DEFAULT now(),
 granted_by uuid NOT NULL,
 revoked_at timestamptz,
 PRIMARY KEY(campaign_id,partner_id),
 CHECK(ends_at IS NULL OR ends_at>starts_at)
);
CREATE INDEX campaign_access_partner_idx ON spl_phase3_private.campaign_access(partner_id,campaign_id);
CREATE TABLE spl_phase3_private.campaign_access_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 campaign_id uuid NOT NULL, partner_id uuid NOT NULL, actor_id uuid NOT NULL,
 action text NOT NULL CHECK(action IN ('grant','revoke')),
 starts_at timestamptz,ends_at timestamptz,
 reason text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX campaign_access_audit_campaign_idx ON spl_phase3_private.campaign_access_audit(campaign_id,created_at DESC);
ALTER TABLE spl_phase3_private.campaign_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE spl_phase3_private.campaign_access_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA spl_phase3_private FROM PUBLIC,anon,authenticated;
CREATE FUNCTION spl_phase3_private.has_campaign_access(p_campaign uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT auth.uid() IS NOT NULL AND public.is_account_active() AND EXISTS (
 SELECT 1 FROM spl_phase3_private.campaign_access a
 WHERE a.campaign_id=p_campaign AND a.partner_id=auth.uid() AND a.revoked_at IS NULL
 AND a.starts_at<=statement_timestamp() AND (a.ends_at IS NULL OR a.ends_at>statement_timestamp()))
$$;
REVOKE ALL ON FUNCTION spl_phase3_private.has_campaign_access(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION spl_phase3_private.has_campaign_access(uuid) TO authenticated;
CREATE POLICY "Selected partners read entitled live campaigns" ON public.campaigns FOR SELECT TO authenticated USING (
 status='live' AND visibility='selected'
 AND (start_date IS NULL OR start_date<=statement_timestamp())
 AND (end_date IS NULL OR end_date>statement_timestamp())
 AND (start_date IS NULL OR end_date IS NULL OR start_date<end_date)
 AND spl_phase3_private.has_campaign_access(id)
);
-- Explicit own-entitlement feed avoids an admin's broader RLS access leaking into partner marketplace.
CREATE FUNCTION public.my_available_campaigns()
RETURNS SETOF public.campaigns LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT c.* FROM public.campaigns c
 WHERE auth.uid() IS NOT NULL AND c.status='live'
 AND (c.start_date IS NULL OR c.start_date<=statement_timestamp())
 AND (c.end_date IS NULL OR c.end_date>statement_timestamp())
 AND (c.start_date IS NULL OR c.end_date IS NULL OR c.start_date<c.end_date)
 AND (c.visibility='all' OR (c.visibility='selected' AND spl_phase3_private.has_campaign_access(c.id)))
$$;
REVOKE ALL ON FUNCTION public.my_available_campaigns() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_available_campaigns() TO authenticated;
CREATE FUNCTION spl_phase3_private.require_campaign_admin()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_account_active()
 OR NOT EXISTS(SELECT 1 FROM public.user_roles u WHERE u.id=auth.uid() AND u.role='admin') THEN
 RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Active campaign administrator required.';
 END IF;
END;
$$;
REVOKE ALL ON FUNCTION spl_phase3_private.require_campaign_admin() FROM PUBLIC,anon,authenticated;
CREATE FUNCTION spl_phase3_private.campaign_audience(p_campaign uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM spl_phase3_private.require_campaign_admin();
 IF NOT EXISTS(SELECT 1 FROM public.campaigns WHERE id=p_campaign) THEN RAISE EXCEPTION 'Campaign not found'; END IF;
 RETURN jsonb_build_object(
  'grants',COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY g.granted_at DESC) FROM
  (SELECT a.partner_id,p.public_uid,a.starts_at,a.ends_at,a.granted_at,a.revoked_at,
  CASE WHEN a.revoked_at IS NOT NULL THEN 'revoked' WHEN a.ends_at<=statement_timestamp() THEN 'expired'
   WHEN a.starts_at>statement_timestamp() THEN 'scheduled' ELSE 'active' END AS access_status
  FROM spl_phase3_private.campaign_access a JOIN public.profiles p ON p.id=a.partner_id
  WHERE a.campaign_id=p_campaign ORDER BY a.granted_at DESC LIMIT 250) g),'[]'::jsonb),
  'total', (SELECT count(*) FROM spl_phase3_private.campaign_access WHERE campaign_id=p_campaign),
  'audit',COALESCE((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.created_at DESC) FROM
   (SELECT p.public_uid,a.action,a.starts_at,a.ends_at,a.reason,a.created_at,a.actor_id
    FROM spl_phase3_private.campaign_access_audit a LEFT JOIN public.profiles p ON p.id=a.partner_id
    WHERE a.campaign_id=p_campaign ORDER BY a.created_at DESC,a.id DESC LIMIT 30) e),'[]'::jsonb));
END;
$$;
REVOKE ALL ON FUNCTION spl_phase3_private.campaign_audience(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION spl_phase3_private.campaign_audience(uuid) TO authenticated;
CREATE FUNCTION public.admin_campaign_audience(p_campaign uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT spl_phase3_private.campaign_audience(p_campaign)
$$;
REVOKE ALL ON FUNCTION public.admin_campaign_audience(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_campaign_audience(uuid) TO authenticated;
CREATE FUNCTION spl_phase3_private.set_campaign_access(p_campaign uuid,p_partner_uid text,p_action text,p_starts_at timestamptz,p_ends_at timestamptz,p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_partner uuid; v_visibility text; v_start timestamptz; v_end timestamptz; v_now timestamptz; v_rows integer;
BEGIN
 PERFORM spl_phase3_private.require_campaign_admin();
 IF p_action IS NULL OR p_action NOT IN ('grant','revoke') OR p_reason IS NULL OR length(btrim(p_reason)) NOT BETWEEN 3 AND 300
 OR p_partner_uid IS NULL OR length(btrim(p_partner_uid)) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Valid partner ID, action and reason required.'; END IF;
 -- Same campaign lock as the lead submission guard, so revoke/grant serializes with new leads.
 SELECT visibility INTO v_visibility FROM public.campaigns WHERE id=p_campaign FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Campaign not found.'; END IF;
 SELECT id INTO v_partner FROM public.profiles WHERE public_uid=btrim(p_partner_uid);
 IF v_partner IS NULL THEN RAISE EXCEPTION 'Partner ID not found.'; END IF;
 v_now:=clock_timestamp();
 IF p_action='grant' THEN
  IF v_visibility IS DISTINCT FROM 'selected' THEN RAISE EXCEPTION 'Save campaign with Selected Partners visibility first.'; END IF;
  v_start:=COALESCE(p_starts_at,v_now); v_end:=p_ends_at;
  IF v_end IS NOT NULL AND (v_end<=v_start OR v_end<=v_now) THEN RAISE EXCEPTION 'Access end must be after start and current time.'; END IF;
  INSERT INTO spl_phase3_private.campaign_access(campaign_id,partner_id,starts_at,ends_at,granted_at,granted_by)
  VALUES(p_campaign,v_partner,v_start,v_end,v_now,auth.uid())
  ON CONFLICT(campaign_id,partner_id) DO UPDATE SET starts_at=excluded.starts_at,ends_at=excluded.ends_at,
  granted_at=excluded.granted_at,granted_by=excluded.granted_by,revoked_at=NULL;
 ELSE
  UPDATE spl_phase3_private.campaign_access SET revoked_at=v_now WHERE campaign_id=p_campaign AND partner_id=v_partner AND revoked_at IS NULL
  RETURNING starts_at,ends_at INTO v_start,v_end;
  GET DIAGNOSTICS v_rows=ROW_COUNT;
  IF v_rows=0 THEN RAISE EXCEPTION 'No current grant to revoke.'; END IF;
 END IF;
 INSERT INTO spl_phase3_private.campaign_access_audit(campaign_id,partner_id,actor_id,action,starts_at,ends_at,reason)
 VALUES(p_campaign,v_partner,auth.uid(),p_action,v_start,v_end,btrim(p_reason));
 RETURN jsonb_build_object('ok',true,'action',p_action,'partner_uid',btrim(p_partner_uid));
END;
$$;
REVOKE ALL ON FUNCTION spl_phase3_private.set_campaign_access(uuid,text,text,timestamptz,timestamptz,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION spl_phase3_private.set_campaign_access(uuid,text,text,timestamptz,timestamptz,text) TO authenticated;
CREATE FUNCTION public.admin_set_campaign_access(p_campaign uuid,p_partner_uid text,p_action text,p_starts_at timestamptz,p_ends_at timestamptz,p_reason text)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
 SELECT spl_phase3_private.set_campaign_access(p_campaign,p_partner_uid,p_action,p_starts_at,p_ends_at,p_reason)
$$;
REVOKE ALL ON FUNCTION public.admin_set_campaign_access(uuid,text,text,timestamptz,timestamptz,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_campaign_access(uuid,text,text,timestamptz,timestamptz,text) TO authenticated;

ALTER TABLE public.lead_submissions ADD COLUMN reward_basis text,
 ADD COLUMN fixed_reward_snapshot numeric,
 ADD CONSTRAINT phase3_reward_snapshot_check CHECK (
 CASE WHEN reward_basis IS NULL THEN fixed_reward_snapshot IS NULL
 WHEN reward_basis='fixed_snapshot' THEN fixed_reward_snapshot IS NOT NULL AND fixed_reward_snapshot>=0 AND fixed_reward_snapshot<'Infinity'::numeric
 WHEN reward_basis='variable_at_review' THEN fixed_reward_snapshot IS NULL ELSE false END);
ALTER POLICY "Partners submit leads for live campaigns" ON public.lead_submissions WITH CHECK (
 partner_user_id=(SELECT auth.uid()) AND status='pending' AND reviewed_by IS NULL AND reviewed_at IS NULL
 AND EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id=lead_submissions.campaign_id AND c.status='live'
 AND (c.visibility='all' OR (c.visibility='selected' AND spl_phase3_private.has_campaign_access(c.id)))
 AND (c.start_date IS NULL OR c.start_date<=statement_timestamp())
 AND (c.end_date IS NULL OR c.end_date>statement_timestamp())
 AND (c.start_date IS NULL OR c.end_date IS NULL OR c.start_date<c.end_date))
);
CREATE OR REPLACE FUNCTION spl_phase2_private.guard_lead_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_campaign public.campaigns%ROWTYPE;
  v_now timestamptz;
  v_count bigint;
BEGIN
  IF v_user IS NULL OR NOT public.is_account_active() THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='An active partner account is required.';
  END IF;
  IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION USING ERRCODE='25000', MESSAGE='Lead submissions require read committed isolation.';
  END IF;
  -- A row lock serializes submissions and concurrent admin changes for this campaign.
  SELECT * INTO v_campaign FROM public.campaigns c WHERE c.id=NEW.campaign_id FOR UPDATE;
  v_now := pg_catalog.clock_timestamp();
  IF NOT FOUND OR v_campaign.status IS DISTINCT FROM 'live'
     OR (v_campaign.visibility IS DISTINCT FROM 'all' AND (v_campaign.visibility IS DISTINCT FROM 'selected' OR NOT EXISTS (SELECT 1 FROM spl_phase3_private.campaign_access a WHERE a.campaign_id=v_campaign.id AND a.partner_id=v_user AND a.revoked_at IS NULL AND a.starts_at<=v_now AND (a.ends_at IS NULL OR a.ends_at>v_now))))
     OR (v_campaign.start_date IS NOT NULL AND v_campaign.start_date > v_now)
     OR (v_campaign.end_date IS NOT NULL AND v_campaign.end_date <= v_now)
     OR (v_campaign.start_date IS NOT NULL AND v_campaign.end_date IS NOT NULL AND v_campaign.start_date >= v_campaign.end_date)
  THEN
    RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='This campaign is not currently available.';
  END IF;
  NEW.customer_name := pg_catalog.btrim(NEW.customer_name);
  NEW.customer_mobile := pg_catalog.btrim(NEW.customer_mobile);
  NEW.customer_email := pg_catalog.lower(pg_catalog.btrim(NEW.customer_email));
  NEW.pan_number := NULLIF(pg_catalog.upper(pg_catalog.btrim(NEW.pan_number)), '');
  IF NEW.customer_name IS NULL OR pg_catalog.length(NEW.customer_name)<2 OR pg_catalog.length(NEW.customer_name)>200
     OR NEW.customer_mobile IS NULL OR NEW.customer_mobile !~ '^[6-9][0-9]{9}$'
     OR NEW.customer_email IS NULL OR pg_catalog.length(NEW.customer_email)>254 OR NEW.customer_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     OR (NEW.pan_number IS NOT NULL AND NEW.pan_number !~ '^[A-Z]{5}[0-9]{4}[A-Z]$')
     OR NEW.lead_type IS NULL OR NEW.lead_type NOT IN ('self','customer')
  THEN
    RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='Invalid lead details.';
  END IF;
  IF v_campaign.max_total_submissions IS NOT NULL THEN
    SELECT pg_catalog.count(*) INTO v_count FROM public.lead_submissions l WHERE l.campaign_id=v_campaign.id;
    IF v_count >= v_campaign.max_total_submissions THEN
      RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='This campaign has reached its submission limit.';
    END IF;
  END IF;
  IF v_campaign.max_partner_submissions IS NOT NULL THEN
    SELECT pg_catalog.count(*) INTO v_count FROM public.lead_submissions l WHERE l.campaign_id=v_campaign.id AND l.partner_user_id=v_user;
    IF v_count >= v_campaign.max_partner_submissions THEN
      RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='Your submission limit for this campaign has been reached.';
    END IF;
  END IF;
  -- Scope duplicate detection to the submitting partner; never disclose other customers.
  IF EXISTS(SELECT 1 FROM public.lead_submissions l
      WHERE l.campaign_id=v_campaign.id AND l.partner_user_id=v_user
        AND (pg_catalog.btrim(l.customer_mobile)=NEW.customer_mobile
         OR pg_catalog.lower(pg_catalog.btrim(l.customer_email))=NEW.customer_email)) THEN
    RAISE EXCEPTION USING ERRCODE='23505', MESSAGE='You already submitted this lead for the campaign.';
  END IF;
  -- Ignore untrusted client-generated business fields. Existing trigger generates lead code.
  NEW.id:=pg_catalog.gen_random_uuid();
  NEW.partner_user_id:=v_user;
  NEW.lead_code:=NULL;
  NEW.task_code:=v_campaign.task_code;
  NEW.reward_amount:=v_campaign.reward_amount;
  IF v_campaign.reward_type='fixed' THEN
    NEW.reward_basis:='fixed_snapshot'; NEW.fixed_reward_snapshot:=v_campaign.reward_amount;
  ELSE
    NEW.reward_basis:='variable_at_review'; NEW.fixed_reward_snapshot:=NULL;
  END IF;
  NEW.status:='pending';
  NEW.created_at:=pg_catalog.now();
  NEW.updated_at:=pg_catalog.now();
  NEW.admin_note:=NULL; NEW.rejection_reason:=NULL;
  NEW.reviewed_by:=NULL; NEW.reviewed_at:=NULL;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION spl_phase2_private.guard_lead_insert() FROM PUBLIC,anon,authenticated;
-- Preserve all prior review behaviour, transaction lock, credit deduplication, referral eligibility and notices.
-- Only new fixed leads use stored submission value. Legacy and variable leads use review-time campaign value.
CREATE OR REPLACE FUNCTION public.admin_review_lead(p_lead_id uuid, p_next_status text, p_admin_note text DEFAULT NULL::text)
RETURNS lead_submissions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
v_lead public.lead_submissions%ROWTYPE;
v_reward numeric;
v_campaign_title text;
v_transaction_id uuid;
BEGIN
IF auth.uid() IS NULL OR NOT public.is_spl_admin() OR NOT public.is_account_active() THEN
RAISE EXCEPTION 'Access denied: admin only';
END IF;

IF p_next_status IS NULL OR p_next_status NOT IN ('in_progress', 'approved', 'rejected') THEN
RAISE EXCEPTION 'Invalid lead status';
END IF;

SELECT *
INTO v_lead
FROM public.lead_submissions
WHERE id = p_lead_id
FOR UPDATE;

IF NOT FOUND THEN
RAISE EXCEPTION 'Lead not found';
END IF;

IF v_lead.status IN ('approved', 'rejected') THEN
RAISE EXCEPTION 'Lead has already been reviewed';
END IF;

SELECT c.reward_amount, c.title
INTO v_reward, v_campaign_title
FROM public.campaigns c
WHERE c.id = v_lead.campaign_id;
IF v_lead.reward_basis='fixed_snapshot' THEN v_reward:=v_lead.fixed_reward_snapshot; END IF;
IF p_next_status='approved' AND (v_reward IS NULL OR v_reward<0 OR v_reward>='Infinity'::numeric) THEN RAISE EXCEPTION 'Invalid reward amount; review campaign configuration.'; END IF;

UPDATE public.lead_submissions
SET
status = p_next_status,
reward_amount = CASE WHEN p_next_status='approved' THEN v_reward ELSE reward_amount END,
admin_note = p_admin_note,
reviewed_by = auth.uid(),
reviewed_at = now()
WHERE id = p_lead_id
RETURNING * INTO v_lead;

IF p_next_status = 'approved' THEN

UPDATE public.referral_relationships
SET
status = 'eligible',
eligible_at = now()
WHERE referred_user_id = v_lead.partner_user_id
AND status = 'registered';

IF COALESCE(v_reward, 0) > 0 THEN

INSERT INTO public.wallet_accounts (
user_id,
balance,
total_earned,
total_withdrawn
)
VALUES (
v_lead.partner_user_id,
0,
0,
0
)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.wallet_transactions (
user_id,
transaction_type,
category,
amount,
status,
description,
reference_id,
idempotency_key
)
VALUES (
v_lead.partner_user_id,
'credit',
'task_reward',
v_reward,
'completed',
'SPL LEADX campaign task reward',
v_lead.id,
'lead_reward:' || v_lead.id::text
)
ON CONFLICT (idempotency_key) DO NOTHING
RETURNING id INTO v_transaction_id;

IF v_transaction_id IS NULL THEN RAISE EXCEPTION 'Existing reward transaction requires reconciliation; no duplicate credit.'; END IF;
IF v_transaction_id IS NOT NULL THEN

UPDATE public.wallet_accounts
SET
balance = balance + v_reward,
total_earned = total_earned + v_reward,
updated_at = now()
WHERE user_id = v_lead.partner_user_id;

INSERT INTO public.notifications (
user_id,
title,
message,
type,
is_read,
action_url
)
VALUES (
v_lead.partner_user_id,
'Reward credited!',
format(
'%s reward of ₹%s has been credited to your wallet.',
COALESCE(v_campaign_title, 'Campaign task'),
v_reward::text
),
'wallet',
false,
'/app/wallet'
);

END IF;
END IF;
END IF;

RETURN v_lead;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.admin_review_lead(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_review_lead(uuid,text,text) TO authenticated;
-- RLS does not control TRUNCATE. These table-level privileges are unnecessary for web clients.
DO $$
DECLARE r record;
BEGIN
 FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' LOOP
 EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.%I FROM PUBLIC, anon, authenticated',r.tablename);
 END LOOP;
END;
$$;
REVOKE INSERT,UPDATE,DELETE ON public.campaigns FROM PUBLIC,anon;
REVOKE DELETE,UPDATE ON public.lead_submissions FROM PUBLIC,anon,authenticated;
REVOKE INSERT,UPDATE,DELETE ON public.lead_status_history,public.user_login_history,public.account_status_history FROM PUBLIC,anon,authenticated;
REVOKE SELECT ON public.lead_status_history,public.user_login_history,public.account_status_history FROM PUBLIC,anon;
-- The security center intentionally writes member-reported events. Preserve own INSERT and SELECT only.
REVOKE SELECT,INSERT,UPDATE,DELETE ON public.security_audit_logs FROM PUBLIC,anon;
REVOKE UPDATE,DELETE ON public.security_audit_logs FROM authenticated;
-- Trigger-only functions are called by installed triggers, not Data API clients.
DO $$
DECLARE r record;
BEGIN
 FOR r IN SELECT p.oid::regprocedure AS signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='public' AND p.prorettype='trigger'::regtype
 LOOP EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC,anon,authenticated',r.signature); END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_review_account_deletion_request(uuid,text,text),public.cancel_account_deletion_request(uuid),public.create_account_deletion_request(text,text,boolean) FROM PUBLIC,anon;
-- Existing global admin predicate now also requires an active authenticated account.
-- Role membership and role names are otherwise unchanged; no account is promoted.
CREATE OR REPLACE FUNCTION public.is_spl_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
v_uid text := auth.uid()::text;
v_found boolean := false;
begin
if v_uid is null or not public.is_account_active() then
return false;
end if;

if exists (
select 1
from information_schema.tables
where table_schema = 'public' and table_name = 'user_roles'
) then
select exists (
select 1
from public.user_roles ur
where lower(coalesce(to_jsonb(ur)->>'role', '')) in ('admin', 'super_admin', 'compliance_admin')
and (
to_jsonb(ur)->>'user_id' = v_uid
or to_jsonb(ur)->>'id' = v_uid
or to_jsonb(ur)->>'uid' = v_uid
or to_jsonb(ur)->>'profile_id' = v_uid
)
) into v_found;
end if;

return coalesce(v_found, false);
end;
$function$;
REVOKE EXECUTE ON FUNCTION public.is_spl_admin() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.is_spl_admin() TO authenticated;
ALTER POLICY "Admins view all profiles" ON public.profiles USING (public.is_account_active() AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.id=auth.uid() AND ur.role='admin'));
ALTER POLICY "Admins can view account status history" ON public.account_status_history USING (public.is_account_active() AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.id=auth.uid() AND ur.role='admin'));
REVOKE UPDATE,DELETE ON public.notifications FROM PUBLIC,anon,authenticated;
GRANT UPDATE(is_read) ON public.notifications TO authenticated;
COMMIT;

