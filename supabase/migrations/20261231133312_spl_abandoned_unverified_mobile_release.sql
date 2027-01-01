set local lock_timeout='5s';
-- Preserve the registered-mobile lock for clients and verified accounts.
-- Only the trusted database operator may clear an abandoned, unverified
-- signup, after separately obtaining explicit owner authorization.
-- No public RPC or admin UI is granted this authority.
CREATE OR REPLACE FUNCTION public.spl_protect_registered_mobile()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $function$
DECLARE v_old_mobile text; v_new_mobile text;
BEGIN
 IF OLD.mobile_verified IS TRUE THEN RETURN NEW; END IF;
 IF NEW.mobile_number IS NOT DISTINCT FROM OLD.mobile_number THEN RETURN NEW; END IF;
 v_old_mobile:=pg_catalog.regexp_replace(COALESCE(OLD.mobile_number,''),'[^0-9]','','g');
 v_new_mobile:=pg_catalog.regexp_replace(COALESCE(NEW.mobile_number,''),'[^0-9]','','g');
 IF v_old_mobile ~ '^91[6-9][0-9]{9}$' THEN v_old_mobile:=pg_catalog.right(v_old_mobile,10); END IF;
 IF v_new_mobile ~ '^91[6-9][0-9]{9}$' THEN v_new_mobile:=pg_catalog.right(v_new_mobile,10); END IF;
 -- This is an offline operator-only exception, not an authentication bypass.
 IF current_user='postgres' AND session_user='postgres' AND auth.role() IS NULL
  AND OLD.mobile_verified IS FALSE AND NEW.mobile_verified IS FALSE
  AND v_old_mobile ~ '^[6-9][0-9]{9}$' AND NEW.mobile_number IS NULL
  AND EXISTS(SELECT 1 FROM auth.users u WHERE u.id=OLD.id AND u.email_confirmed_at IS NULL AND u.phone_confirmed_at IS NULL AND (u.phone IS NULL OR u.phone=''))
  AND NOT EXISTS(SELECT 1 FROM public.spl_mobile_otp_requests m WHERE m.user_id=OLD.id AND (m.verified_at IS NOT NULL OR m.status IN ('verified','consumed') OR (m.status IN ('created','sending','pending','verifying') AND m.expires_at>pg_catalog.now())))
 THEN
  INSERT INTO spl_access_private.audit(target_id,action,detail)
   VALUES(OLD.id,'abandoned_unverified_mobile_released',pg_catalog.jsonb_build_object('mobile_tail',pg_catalog.right(v_old_mobile,4),'operator','database_maintenance','reason','owner-authorized abandoned signup release'));
  RETURN NEW;
 END IF;
 IF NULLIF(pg_catalog.btrim(OLD.mobile_number),'') IS NOT NULL THEN
  IF v_old_mobile !~ '^[6-9][0-9]{9}$' OR v_new_mobile IS DISTINCT FROM v_old_mobile THEN
   RAISE EXCEPTION USING ERRCODE='P0001', MESSAGE='Registered mobile number cannot be changed or removed.';
  END IF;
 ELSE
  IF NULLIF(pg_catalog.btrim(NEW.mobile_number),'') IS NOT NULL AND v_new_mobile !~ '^[6-9][0-9]{9}$' THEN
   RAISE EXCEPTION USING ERRCODE='P0001', MESSAGE='Invalid Indian mobile number.';
  END IF;
 END IF;
 RETURN NEW;
END;
$function$;
