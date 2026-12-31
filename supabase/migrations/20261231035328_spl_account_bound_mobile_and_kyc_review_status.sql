-- Keep manual document review self-review prohibition; make the reason visible to the queue UI.
CREATE OR REPLACE FUNCTION spl_document_private.summary(p_case spl_document_private.cases)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
 select jsonb_build_object('id',p_case.id,'status',case when p_case.status='pending' and p_case.expires_at<=now() then 'expired' else p_case.status end,
 'name',p_case.submitted_name,'pan_mask','••••••'||p_case.pan_tail,'created_at',p_case.created_at,
 'expires_at',p_case.expires_at,'reviewed_at',p_case.reviewed_at,'reason',p_case.decision_reason,
 'delete_after',p_case.delete_after,'evidence_retained',exists(select 1 from spl_document_private.evidence e where e.case_id=p_case.id),
 'name_current',p_case.status='approved' and exists(select 1 from public.profiles p where p.id=p_case.user_id and
  coalesce(nullif(p.verified_legal_name,''),p.full_legal_name)=p_case.submitted_name),
 'own_request',coalesce(p_case.user_id=auth.uid(),false))
$function$;

-- Authoritative status for the current account only. No requested user ID, no raw OTP or provider identifiers.
-- Require both the durable profile flag and a matching bound SMS receipt or matching Auth phone confirmation.
CREATE OR REPLACE FUNCTION spl_access_private.my_mobile_status()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
 select jsonb_build_object('user_id',p.id,'mobile_number',p.mobile_number,
 'verified', coalesce(p.mobile_verified,false)
 and coalesce(regexp_replace(p.mobile_number,'[^0-9]','','g') ~ '^(91)?[6-9][0-9]{9}$',false)
 and (
   exists(select 1 from public.spl_mobile_otp_requests m
    where m.user_id=p.id and m.status='consumed' and m.verified_at is not null and m.consumed_at is not null
    and regexp_replace(m.mobile_e164,'[^0-9]','','g') ~ '^(91)?[6-9][0-9]{9}$'
    and right(regexp_replace(m.mobile_e164,'[^0-9]','','g'),10)=right(regexp_replace(p.mobile_number,'[^0-9]','','g'),10))
   or coalesce(u.phone_confirmed_at is not null
    and regexp_replace(u.phone,'[^0-9]','','g') ~ '^(91)?[6-9][0-9]{9}$'
    and right(regexp_replace(u.phone,'[^0-9]','','g'),10)=right(regexp_replace(p.mobile_number,'[^0-9]','','g'),10),false)
 ))
 from public.profiles p join auth.users u on u.id=p.id
 where p.id=auth.uid() and spl_access_private.session_ok(false);
$function$;
REVOKE ALL ON FUNCTION spl_access_private.my_mobile_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION spl_access_private.my_mobile_status() TO authenticated;
CREATE OR REPLACE FUNCTION public.spl_my_mobile_status()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select spl_access_private.my_mobile_status(); $function$;
REVOKE ALL ON FUNCTION public.spl_my_mobile_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spl_my_mobile_status() TO authenticated;
