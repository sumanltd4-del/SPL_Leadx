-- Owner-only goals and read-only intelligence. No money movement, emails or new roles.
CREATE TABLE public.spl_partner_goals (
 user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
 goal_month date NOT NULL DEFAULT (date_trunc('month',now() AT TIME ZONE 'Asia/Kolkata')::date),
 target_amount numeric(12,2) NOT NULL CHECK (target_amount BETWEEN 0 AND 1000000),
 PRIMARY KEY(user_id,goal_month),
 CHECK(goal_month=date_trunc('month',goal_month::timestamp)::date)
);
ALTER TABLE public.spl_partner_goals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.spl_partner_goals FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.spl_partner_goals TO authenticated;
GRANT INSERT(target_amount),UPDATE(target_amount) ON public.spl_partner_goals TO authenticated;
CREATE POLICY partner_goals_read ON public.spl_partner_goals FOR SELECT TO authenticated
 USING (user_id=(SELECT auth.uid()) AND public.is_account_active());
CREATE POLICY partner_goals_insert ON public.spl_partner_goals FOR INSERT TO authenticated
 WITH CHECK (user_id=(SELECT auth.uid()) AND public.is_account_active()
 AND goal_month=date_trunc('month',now() AT TIME ZONE 'Asia/Kolkata')::date);
CREATE POLICY partner_goals_update ON public.spl_partner_goals FOR UPDATE TO authenticated
 USING (user_id=(SELECT auth.uid()) AND public.is_account_active()
 AND goal_month=date_trunc('month',now() AT TIME ZONE 'Asia/Kolkata')::date)
 WITH CHECK (user_id=(SELECT auth.uid()) AND public.is_account_active()
 AND goal_month=date_trunc('month',now() AT TIME ZONE 'Asia/Kolkata')::date);
CREATE FUNCTION public.my_set_monthly_goal(p_target numeric) RETURNS jsonb
 LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE x public.spl_partner_goals;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_account_active() THEN RAISE EXCEPTION 'Active account required' USING ERRCODE='42501'; END IF;
 IF p_target IS NULL OR NOT (p_target BETWEEN 0 AND 1000000) OR p_target<>round(p_target,2) THEN
  RAISE EXCEPTION 'Enter a target between 0 and 1000000 with at most two decimal places' USING ERRCODE='22023';
 END IF;
 INSERT INTO public.spl_partner_goals(target_amount) VALUES(p_target)
 ON CONFLICT(user_id,goal_month) DO UPDATE SET target_amount=excluded.target_amount RETURNING * INTO x;
 RETURN jsonb_build_object('month',x.goal_month,'target_amount',x.target_amount);
END $$;
CREATE FUNCTION public.my_partner_intelligence() RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $$
DECLARE v_user uuid:=auth.uid(); v_month date:=date_trunc('month',now() AT TIME ZONE 'Asia/Kolkata')::date; result jsonb;
BEGIN
 IF v_user IS NULL OR NOT public.is_account_active() THEN RAISE EXCEPTION 'Active account required' USING ERRCODE='42501'; END IF;
 WITH own_leads AS (
  SELECT campaign_id,status,created_at FROM public.lead_submissions WHERE partner_user_id=v_user
 ), earnings AS (
  SELECT (created_at AT TIME ZONE 'Asia/Kolkata')::date AS credit_date, amount
  FROM public.wallet_transactions
  WHERE user_id=v_user AND status='completed' AND transaction_type='credit'
   AND category IN ('task_reward','referral_reward')
   AND created_at >= ((v_month - interval '5 months') AT TIME ZONE 'Asia/Kolkata')
   AND created_at < ((v_month + interval '1 month') AT TIME ZONE 'Asia/Kolkata')
 ), history AS (
  SELECT d::date AS month,coalesce((SELECT sum(e.amount) FROM earnings e WHERE e.credit_date>=d AND e.credit_date<d+interval '1 month'),0) amount
  FROM generate_series(v_month-interval '5 months',v_month::timestamp,interval '1 month') d
 ), available AS (
  SELECT c.id,c.title,c.provider,c.category,c.reward_type,c.reward_amount,c.visibility,c.featured,c.top_offer,
   (SELECT count(*) FROM own_leads l WHERE l.campaign_id=c.id) AS submitted
  FROM public.my_available_campaigns() c
  WHERE (c.max_total_submissions IS NULL OR c.max_total_submissions>0)
   AND (c.max_partner_submissions IS NULL OR c.max_partner_submissions>(SELECT count(*) FROM own_leads l WHERE l.campaign_id=c.id))
  ORDER BY (c.visibility='selected') DESC,c.featured DESC NULLS LAST,c.top_offer DESC NULLS LAST,c.created_at DESC,c.id
  LIMIT 5
 ), own_referrals AS (
  SELECT status FROM public.referral_relationships WHERE referrer_user_id=v_user
 )
 SELECT jsonb_build_object(
  'month',v_month,'target',coalesce((SELECT target_amount FROM public.spl_partner_goals WHERE user_id=v_user AND goal_month=v_month),0),
  'earned',(SELECT amount FROM history WHERE month=v_month),
  'history',(SELECT jsonb_agg(to_jsonb(h) ORDER BY h.month) FROM history h),
  'leads',(SELECT jsonb_build_object('total',count(*),'approved',count(*) FILTER(WHERE status='approved'),'rejected',count(*) FILTER(WHERE status='rejected'),'open',count(*) FILTER(WHERE status IN ('pending','in_progress')),'stale',count(*) FILTER(WHERE status IN ('pending','in_progress') AND created_at<now()-interval '48 hours')) FROM own_leads),
  'referrals',(SELECT jsonb_build_object('total',count(*),'approved',count(*) FILTER(WHERE status='approved'),'eligible',count(*) FILTER(WHERE status='eligible'),'rejected',count(*) FILTER(WHERE status='rejected')) FROM own_referrals),
  'recommendations',coalesce((SELECT jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'provider',a.provider,'category',a.category,'reward_type',a.reward_type,'reward_amount',a.reward_amount,'reason',CASE WHEN a.visibility='selected' THEN 'Selected for your account' WHEN a.featured OR a.top_offer THEN 'Featured live campaign' WHEN a.submitted=0 THEN 'New to your lead history' ELSE 'Available in your marketplace' END) ORDER BY (a.visibility='selected') DESC,a.featured DESC NULLS LAST,a.top_offer DESC NULLS LAST,a.id) FROM available a),'[]'::jsonb)
 ) INTO result;
 RETURN result;
END $$;
CREATE FUNCTION public.admin_business_intelligence() RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_account_active()
  OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE id=auth.uid() AND role='admin') THEN
  RAISE EXCEPTION 'Active administrator required' USING ERRCODE='42501';
 END IF;
 WITH ledger AS (
  SELECT user_id,sum(CASE transaction_type WHEN 'credit' THEN amount WHEN 'debit' THEN -amount ELSE 0 END) net
  FROM public.wallet_transactions WHERE status='completed' GROUP BY user_id
 ), reconciliation AS (
  SELECT a.user_id,a.balance,coalesce(l.net,0) ledger_net, a.balance-coalesce(l.net,0) variance
  FROM public.wallet_accounts a LEFT JOIN ledger l USING(user_id)
 ), lead_counts AS (
  SELECT campaign_id,count(*) submitted,count(*) FILTER(WHERE status='approved') approved,count(*) FILTER(WHERE status='rejected') rejected
  FROM public.lead_submissions GROUP BY campaign_id
 ), campaign_rewards AS (
  SELECT l.campaign_id,sum(t.amount) credited
  FROM public.lead_submissions l JOIN public.wallet_transactions t ON t.reference_id=l.id AND t.user_id=l.partner_user_id
  WHERE t.status='completed' AND t.transaction_type='credit' AND t.category='task_reward' GROUP BY l.campaign_id
 ), campaign_stats AS (
  SELECT c.id,c.title,c.status,coalesce(l.submitted,0) submitted,coalesce(l.approved,0) approved,
   coalesce(l.rejected,0) rejected,coalesce(r.credited,0) credited
  FROM public.campaigns c LEFT JOIN lead_counts l ON c.id=l.campaign_id LEFT JOIN campaign_rewards r ON c.id=r.campaign_id
  ORDER BY coalesce(l.submitted,0) DESC,c.id LIMIT 25
 )
 SELECT jsonb_build_object(
  'generated_at',now(),
  'campaign_count',(SELECT count(*) FROM public.campaigns),
  'campaigns',coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.submitted DESC,s.id) FROM campaign_stats s),'[]'::jsonb),
  'leads',(SELECT jsonb_build_object('total',count(*),'approved',count(*) FILTER(WHERE status='approved'),'rejected',count(*) FILTER(WHERE status='rejected'),'stale',count(*) FILTER(WHERE status IN ('pending','in_progress') AND created_at<now()-interval '48 hours')) FROM public.lead_submissions),
  'referrals',(SELECT jsonb_build_object('total',count(*),'approved',count(*) FILTER(WHERE status='approved'),'eligible',count(*) FILTER(WHERE status='eligible')) FROM public.referral_relationships),
  'queues',jsonb_build_object(
   'withdrawals',(SELECT count(*) FROM public.withdrawal_requests WHERE status IN ('pending','processing','approved') AND created_at<now()-interval '24 hours'),
   'support',(SELECT count(*) FROM public.support_tickets WHERE status NOT IN ('closed','resolved') AND coalesce(last_message_at,created_at)<now()-interval '48 hours')),
  'finance',(SELECT jsonb_build_object('accounts',count(*),'stored_balance',coalesce(sum(balance),0),'ledger_net',coalesce(sum(ledger_net),0),'variance_accounts',count(*) FILTER(WHERE abs(variance)>=0.01),'absolute_variance',coalesce(sum(abs(variance)),0),'orphan_ledger_accounts',(SELECT count(*) FROM ledger l WHERE NOT EXISTS(SELECT 1 FROM public.wallet_accounts a WHERE a.user_id=l.user_id))) FROM reconciliation),
  'security',(SELECT jsonb_build_object('public_definer_count',count(*) FILTER(WHERE p.prosecdef),'anon_definer_count',count(*) FILTER(WHERE p.prosecdef AND has_function_privilege('anon',p.oid,'EXECUTE'))) FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind='f')
 ) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.my_set_monthly_goal(numeric),public.my_partner_intelligence(),public.admin_business_intelligence() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_set_monthly_goal(numeric),public.my_partner_intelligence(),public.admin_business_intelligence() TO authenticated;
