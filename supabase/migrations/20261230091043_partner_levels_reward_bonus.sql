-- Earned levels and opt-in fixed reward premiums. No existing lead or wallet changes.
CREATE SCHEMA spl_levels_private;
REVOKE ALL ON SCHEMA spl_levels_private FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.spl_partner_level_schedule()
RETURNS TABLE(level_code text, label text, threshold numeric, bonus_percent integer)
LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path='' AS $$
 VALUES ('silver','Silver',0::numeric,0),('gold','Gold',5000::numeric,3),('platinum','Platinum',15000::numeric,5),('diamond','Diamond',40000::numeric,8)
$$;
CREATE FUNCTION public.my_level_earned()
RETURNS numeric LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT coalesce(sum(amount),0) FROM public.wallet_transactions
 WHERE user_id=auth.uid() AND public.is_account_active()
 AND transaction_type='credit' AND status='completed' AND category IN ('task_reward','referral_reward')
 AND amount>0 AND amount<'Infinity'::numeric
$$;
ALTER TABLE public.campaigns ADD COLUMN level_bonus_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.campaigns ADD CONSTRAINT spl_level_fixed_campaign_only CHECK(NOT level_bonus_enabled OR (reward_type IS NOT DISTINCT FROM 'fixed' AND reward_amount IS NOT NULL AND reward_amount>=0 AND reward_amount<'Infinity'::numeric));
ALTER TABLE public.lead_submissions
 ADD COLUMN partner_level_snapshot text,
 ADD COLUMN base_fixed_reward_snapshot numeric,
 ADD COLUMN level_bonus_percent integer,
 ADD COLUMN level_bonus_amount numeric,
 ADD CONSTRAINT spl_level_snapshot_consistency CHECK(
  CASE WHEN partner_level_snapshot IS NULL THEN base_fixed_reward_snapshot IS NULL AND level_bonus_percent IS NULL AND level_bonus_amount IS NULL
   ELSE partner_level_snapshot IN ('silver','gold','platinum','diamond')
   AND level_bonus_percent IS NOT NULL AND level_bonus_amount IS NOT NULL
   AND level_bonus_percent IN (0,CASE partner_level_snapshot WHEN 'silver' THEN 0 WHEN 'gold' THEN 3 WHEN 'platinum' THEN 5 WHEN 'diamond' THEN 8 END)
   AND level_bonus_amount>=0 AND level_bonus_amount<'Infinity'::numeric
   AND CASE WHEN reward_basis='fixed_snapshot' THEN base_fixed_reward_snapshot IS NOT NULL AND base_fixed_reward_snapshot>=0 AND base_fixed_reward_snapshot<'Infinity'::numeric
        AND level_bonus_amount=round(base_fixed_reward_snapshot*level_bonus_percent/100,2)
        AND fixed_reward_snapshot=base_fixed_reward_snapshot+level_bonus_amount
        WHEN reward_basis='variable_at_review' THEN base_fixed_reward_snapshot IS NULL AND level_bonus_percent=0 AND level_bonus_amount=0
        ELSE false END
  END);
CREATE TABLE public.spl_level_campaign_audit(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 campaign_id uuid NOT NULL,
 campaign_title text NOT NULL,
 enabled boolean NOT NULL,
 base_reward numeric,
 changed_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.spl_level_campaign_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.spl_level_campaign_audit FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.spl_level_campaign_audit TO authenticated;
CREATE POLICY spl_level_audit_admin_select ON public.spl_level_campaign_audit FOR SELECT TO authenticated
 USING (public.is_account_active() AND EXISTS(SELECT 1 FROM public.user_roles WHERE id=(SELECT auth.uid()) AND role='admin'));
CREATE FUNCTION spl_levels_private.audit_campaign_bonus() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NOT NEW.level_bonus_enabled THEN RETURN NEW; END IF;
 ELSE
  IF NEW.level_bonus_enabled IS NOT DISTINCT FROM OLD.level_bonus_enabled THEN RETURN NEW; END IF;
 END IF;
 IF auth.uid() IS NULL OR NOT public.is_account_active()
 OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE id=auth.uid() AND role='admin') THEN
  RAISE EXCEPTION 'Active administrator required for level bonus changes' USING ERRCODE='42501';
 END IF;
 INSERT INTO public.spl_level_campaign_audit(campaign_id,campaign_title,enabled,base_reward,changed_by)
 VALUES(NEW.id,NEW.title,NEW.level_bonus_enabled,NEW.reward_amount,auth.uid());
 RETURN NEW;
END $$;
CREATE TRIGGER spl_level_campaign_bonus_audit AFTER INSERT OR UPDATE OF level_bonus_enabled ON public.campaigns
 FOR EACH ROW EXECUTE FUNCTION spl_levels_private.audit_campaign_bonus();

-- Runs after existing campaign/maintenance/code guards. The Phase 3 guard has serialized
-- the campaign and established the trusted fixed base. Recompute all client-supplied tier fields.
CREATE FUNCTION spl_levels_private.snapshot_lead_bonus() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE level_row record; enabled boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_account_active() OR NEW.partner_user_id IS DISTINCT FROM auth.uid() THEN
  RAISE EXCEPTION 'Active partner required for reward snapshot' USING ERRCODE='42501';
 END IF;
 SELECT * INTO level_row FROM public.spl_partner_level_schedule()
 WHERE threshold<=public.my_level_earned() ORDER BY threshold DESC LIMIT 1;
 NEW.partner_level_snapshot:=level_row.level_code;
 NEW.base_fixed_reward_snapshot:=NULL;
 NEW.level_bonus_percent:=0;
 NEW.level_bonus_amount:=0;
 IF NEW.reward_basis='fixed_snapshot' THEN
  SELECT level_bonus_enabled INTO enabled FROM public.campaigns WHERE id=NEW.campaign_id;
  NEW.base_fixed_reward_snapshot:=NEW.fixed_reward_snapshot;
  IF enabled THEN NEW.level_bonus_percent:=level_row.bonus_percent; END IF;
  NEW.level_bonus_amount:=round(NEW.base_fixed_reward_snapshot * NEW.level_bonus_percent / 100,2);
  NEW.fixed_reward_snapshot:=NEW.base_fixed_reward_snapshot+NEW.level_bonus_amount;
  NEW.reward_amount:=NEW.fixed_reward_snapshot;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER zz_spl_level_reward_snapshot BEFORE INSERT ON public.lead_submissions
 FOR EACH ROW EXECUTE FUNCTION spl_levels_private.snapshot_lead_bonus();
CREATE FUNCTION spl_levels_private.protect_lead_bonus_snapshot() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF ROW(NEW.partner_level_snapshot,NEW.base_fixed_reward_snapshot,NEW.level_bonus_percent,NEW.level_bonus_amount)
 IS DISTINCT FROM ROW(OLD.partner_level_snapshot,OLD.base_fixed_reward_snapshot,OLD.level_bonus_percent,OLD.level_bonus_amount)
 OR (OLD.partner_level_snapshot IS NOT NULL AND ROW(NEW.reward_basis,NEW.fixed_reward_snapshot,NEW.partner_user_id,NEW.campaign_id)
 IS DISTINCT FROM ROW(OLD.reward_basis,OLD.fixed_reward_snapshot,OLD.partner_user_id,OLD.campaign_id)) THEN
  RAISE EXCEPTION 'Submission reward snapshot is immutable' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER zz_spl_level_reward_immutable BEFORE UPDATE ON public.lead_submissions
 FOR EACH ROW EXECUTE FUNCTION spl_levels_private.protect_lead_bonus_snapshot();

CREATE FUNCTION public.my_partner_level() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $$
DECLARE v_user uuid:=auth.uid(); v_amount numeric; result jsonb;
BEGIN
 IF v_user IS NULL OR NOT public.is_account_active() THEN RAISE EXCEPTION 'Active account required' USING ERRCODE='42501'; END IF;
 v_amount:=public.my_level_earned();
 WITH running AS (
  SELECT created_at,id,sum(amount) OVER(ORDER BY created_at,id ROWS UNBOUNDED PRECEDING) AS cumulative
  FROM public.wallet_transactions WHERE user_id=v_user AND transaction_type='credit' AND status='completed'
   AND category IN ('task_reward','referral_reward') AND amount>0 AND amount<'Infinity'::numeric
 ), milestones AS (
  SELECT s.*, CASE WHEN s.threshold=0 THEN NULL ELSE (SELECT min(r.created_at) FROM running r WHERE r.cumulative>=s.threshold) END achieved_at
  FROM public.spl_partner_level_schedule() s
 )
 SELECT jsonb_build_object('lifetime_earned',v_amount,
 'level',(SELECT to_jsonb(m) FROM milestones m WHERE threshold<=v_amount ORDER BY threshold DESC LIMIT 1),
 'next',(SELECT to_jsonb(m) FROM milestones m WHERE threshold>v_amount ORDER BY threshold LIMIT 1),
 'tiers',(SELECT jsonb_agg(to_jsonb(m) ORDER BY threshold) FROM milestones m),
 'enabled_campaign_count',(SELECT count(*) FROM public.my_available_campaigns() c WHERE c.level_bonus_enabled AND c.reward_type='fixed'))
 INTO result;
 RETURN result;
END $$;
CREATE FUNCTION public.my_level_campaign_bonus(p_campaign uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $$
DECLARE c public.campaigns; l record; v_rate integer; v_bonus numeric; v_earned numeric;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_account_active() THEN RAISE EXCEPTION 'Active account required' USING ERRCODE='42501'; END IF;
 SELECT * INTO c FROM public.my_available_campaigns() WHERE id=p_campaign;
 IF NOT FOUND THEN RAISE EXCEPTION 'Campaign is not available' USING ERRCODE='42501'; END IF;
 IF c.reward_type IS DISTINCT FROM 'fixed' OR NOT c.level_bonus_enabled THEN RETURN jsonb_build_object('enabled',false); END IF;
 v_earned:=public.my_level_earned();
 SELECT * INTO l FROM public.spl_partner_level_schedule() WHERE threshold<=v_earned ORDER BY threshold DESC LIMIT 1;
 v_rate:=l.bonus_percent;
 v_bonus:=round(c.reward_amount*v_rate/100,2);
 RETURN jsonb_build_object('enabled',true,'level',l.level_code,'label',l.label,'base',c.reward_amount,'rate',v_rate,'bonus',v_bonus,'total',c.reward_amount+v_bonus);
END $$;

CREATE FUNCTION public.admin_level_campaigns() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_account_active() OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE id=auth.uid() AND role='admin') THEN
  RAISE EXCEPTION 'Active administrator required' USING ERRCODE='42501';
 END IF;
 WITH campaigns AS (
  SELECT id,title,reward_type,reward_amount,status,level_bonus_enabled FROM public.campaigns ORDER BY level_bonus_enabled DESC,created_at DESC,id LIMIT 100
 ), audit AS (
  SELECT id,campaign_title,enabled,base_reward,created_at FROM public.spl_level_campaign_audit ORDER BY created_at DESC,id LIMIT 20
 )
 SELECT jsonb_build_object('campaign_count',(SELECT count(*) FROM public.campaigns),'enabled_count',(SELECT count(*) FROM public.campaigns WHERE level_bonus_enabled),
 'campaigns',coalesce((SELECT jsonb_agg(to_jsonb(c)) FROM campaigns c),'[]'::jsonb),
 'audit',coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY created_at DESC,id) FROM audit a),'[]'::jsonb),
 'tiers',(SELECT jsonb_agg(to_jsonb(s) ORDER BY threshold) FROM public.spl_partner_level_schedule() s))
 INTO result;
 RETURN result;
END $$;
CREATE FUNCTION public.admin_set_campaign_level_bonus(p_campaign uuid,p_enabled boolean,p_expected_enabled boolean,p_expected_reward numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE c public.campaigns;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_account_active() OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE id=auth.uid() AND role='admin') THEN
  RAISE EXCEPTION 'Active administrator required' USING ERRCODE='42501';
 END IF;
 IF p_enabled IS NULL OR p_expected_enabled IS NULL THEN RAISE EXCEPTION 'Invalid bonus state' USING ERRCODE='22023'; END IF;
 SELECT * INTO c FROM public.campaigns WHERE id=p_campaign FOR UPDATE;
 IF NOT FOUND OR c.level_bonus_enabled IS DISTINCT FROM p_expected_enabled OR c.reward_amount IS DISTINCT FROM p_expected_reward THEN
  RAISE EXCEPTION 'Campaign changed; refresh and review again' USING ERRCODE='40001';
 END IF;
 IF p_enabled AND (c.reward_type IS DISTINCT FROM 'fixed' OR c.reward_amount IS NULL OR NOT(c.reward_amount>=0 AND c.reward_amount<'Infinity'::numeric)) THEN
  RAISE EXCEPTION 'Only fixed reward campaigns support level bonuses' USING ERRCODE='22023';
 END IF;
 UPDATE public.campaigns SET level_bonus_enabled=p_enabled WHERE id=p_campaign RETURNING * INTO c;
 RETURN jsonb_build_object('id',c.id,'enabled',c.level_bonus_enabled);
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA spl_levels_private FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.spl_partner_level_schedule(),public.my_level_earned(),public.my_partner_level(),public.my_level_campaign_bonus(uuid),public.admin_level_campaigns(),public.admin_set_campaign_level_bonus(uuid,boolean,boolean,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.spl_partner_level_schedule(),public.my_level_earned(),public.my_partner_level(),public.my_level_campaign_bonus(uuid),public.admin_level_campaigns(),public.admin_set_campaign_level_bonus(uuid,boolean,boolean,numeric) TO authenticated;
