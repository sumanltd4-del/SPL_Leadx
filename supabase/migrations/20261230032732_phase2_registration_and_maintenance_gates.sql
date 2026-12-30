-- Phase 2 registration and maintenance gates; applied to production 2026-12-30.
-- Intended semantics: registration off or maintenance on pauses NEW registrations;
-- maintenance on pauses NEW lead submissions. Existing login, history, wallet reads,
-- withdrawal, support, security and admin recovery remain available.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
CREATE SCHEMA IF NOT EXISTS spl_phase2_private;
REVOKE ALL ON SCHEMA spl_phase2_private FROM PUBLIC;
CREATE OR REPLACE FUNCTION spl_phase2_private.platform_access_flags()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT pg_catalog.jsonb_build_object(
  'registration_enabled',coalesce((SELECT setting_value='true'::jsonb FROM public.platform_settings WHERE setting_key='registration_enabled'),false),
  'maintenance_mode',coalesce((SELECT setting_value<>'false'::jsonb FROM public.platform_settings WHERE setting_key='maintenance_mode'),true),
  'maintenance_message',coalesce((SELECT CASE WHEN pg_catalog.jsonb_typeof(setting_value)='string' THEN setting_value #>> '{}' ELSE NULL END FROM public.platform_settings WHERE setting_key='maintenance_message'),'Platform maintenance is in progress.')
 )
$$;
REVOKE ALL ON FUNCTION spl_phase2_private.platform_access_flags() FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA spl_phase2_private TO anon,authenticated;
GRANT EXECUTE ON FUNCTION spl_phase2_private.platform_access_flags() TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.platform_access_flags()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT spl_phase2_private.platform_access_flags()
$$;
REVOKE ALL ON FUNCTION public.platform_access_flags() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.platform_access_flags() TO anon,authenticated;

CREATE OR REPLACE FUNCTION spl_phase2_private.guard_new_registration()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE flags jsonb := spl_phase2_private.platform_access_flags();
BEGIN
 IF flags->>'registration_enabled' IS DISTINCT FROM 'true' OR flags->>'maintenance_mode' IS DISTINCT FROM 'false' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='New registrations are currently paused.';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION spl_phase2_private.guard_new_registration() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS phase2_guard_new_registration ON auth.users;
CREATE TRIGGER phase2_guard_new_registration BEFORE INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION spl_phase2_private.guard_new_registration();

CREATE OR REPLACE FUNCTION spl_phase2_private.guard_maintenance_lead()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF spl_phase2_private.platform_access_flags()->>'maintenance_mode' IS DISTINCT FROM 'false' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='New lead submissions are paused for maintenance.';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION spl_phase2_private.guard_maintenance_lead() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS a0_phase2_guard_maintenance_lead ON public.lead_submissions;
CREATE TRIGGER a0_phase2_guard_maintenance_lead BEFORE INSERT ON public.lead_submissions
FOR EACH ROW EXECUTE FUNCTION spl_phase2_private.guard_maintenance_lead();
COMMIT;
