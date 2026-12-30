-- Phase 2 staged migration, NOT applied to production.
-- Run as database migration owner in a non-production Supabase clone first.
-- No customer rows are modified by this script. No financial approvals or credits occur.
-- Existing admin, ownership, restricted-account, review and wallet RPC policies remain intact.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

CREATE SCHEMA IF NOT EXISTS spl_phase2_private;
REVOKE ALL ON SCHEMA spl_phase2_private FROM PUBLIC, anon, authenticated;

-- Retain the separate authenticated admin-all policy. Partners/anon see only open all-partner campaigns.
ALTER POLICY "Anyone can view live campaigns" ON public.campaigns
  USING (
    status = 'live' AND visibility = 'all'
    AND (start_date IS NULL OR start_date <= pg_catalog.statement_timestamp())
    AND (end_date IS NULL OR end_date > pg_catalog.statement_timestamp())
    AND (start_date IS NULL OR end_date IS NULL OR start_date < end_date)
  );

ALTER POLICY "Partners submit leads for live campaigns" ON public.lead_submissions
  WITH CHECK (
    partner_user_id = (SELECT auth.uid()) AND status = 'pending'
    AND reviewed_by IS NULL AND reviewed_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.campaigns AS c WHERE c.id = lead_submissions.campaign_id
        AND c.status='live' AND c.visibility='all'
        AND (c.start_date IS NULL OR c.start_date <= pg_catalog.statement_timestamp())
        AND (c.end_date IS NULL OR c.end_date > pg_catalog.statement_timestamp())
        AND (c.start_date IS NULL OR c.end_date IS NULL OR c.start_date < c.end_date)
    )
  );

-- This function needs the campaign row lock and all-partner counts to enforce concurrent
-- limits. It is deliberately not an exposed API: private schema, no client EXECUTE.
CREATE OR REPLACE FUNCTION spl_phase2_private.guard_lead_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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
     OR v_campaign.visibility IS DISTINCT FROM 'all'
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
  NEW.status:='pending';
  NEW.created_at:=v_now;
  NEW.updated_at:=v_now;
  NEW.admin_note:=NULL; NEW.rejection_reason:=NULL;
  NEW.reviewed_by:=NULL; NEW.reviewed_at:=NULL;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION spl_phase2_private.guard_lead_insert() FROM PUBLIC, anon, authenticated;
-- Alphabetical order ensures this executes before the two existing business-field triggers.
DROP TRIGGER IF EXISTS a_phase2_guard_lead_insert ON public.lead_submissions;
CREATE TRIGGER a_phase2_guard_lead_insert BEFORE INSERT ON public.lead_submissions
FOR EACH ROW EXECUTE FUNCTION spl_phase2_private.guard_lead_insert();

CREATE INDEX IF NOT EXISTS phase2_leads_campaign_partner_idx ON public.lead_submissions(campaign_id,partner_user_id);
-- Historical campaign metadata: owner-scoped limited lookup independent of public campaign visibility.
-- No external links, full campaign content or other partner data are returned.
CREATE OR REPLACE FUNCTION spl_phase2_private.my_lead_campaign_labels()
RETURNS TABLE(campaign_id uuid,title text,provider text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT DISTINCT c.id,c.title,c.provider
  FROM public.lead_submissions l JOIN public.campaigns c ON c.id=l.campaign_id
  WHERE auth.uid() IS NOT NULL AND l.partner_user_id=auth.uid() AND public.is_account_active()
$$;
REVOKE ALL ON FUNCTION spl_phase2_private.my_lead_campaign_labels() FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA spl_phase2_private TO authenticated;
GRANT EXECUTE ON FUNCTION spl_phase2_private.my_lead_campaign_labels() TO authenticated;
CREATE OR REPLACE FUNCTION public.my_lead_campaign_labels()
RETURNS TABLE(campaign_id uuid,title text,provider text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
 SELECT * FROM spl_phase2_private.my_lead_campaign_labels()
$$;
REVOKE ALL ON FUNCTION public.my_lead_campaign_labels() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_lead_campaign_labels() TO authenticated;
COMMIT;
