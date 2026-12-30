-- Optional in-app notices only. Financial, warning and system events remain enabled.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
CREATE OR REPLACE FUNCTION spl_phase2_private.platform_access_flags()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT pg_catalog.jsonb_build_object(
  'registration_enabled',coalesce((SELECT setting_value='true'::jsonb FROM public.platform_settings WHERE setting_key='registration_enabled'),false),
  'maintenance_mode',coalesce((SELECT setting_value<>'false'::jsonb FROM public.platform_settings WHERE setting_key='maintenance_mode'),true),
  'maintenance_message',coalesce((SELECT CASE WHEN pg_catalog.jsonb_typeof(setting_value)='string' THEN setting_value #>> '{}' ELSE NULL END FROM public.platform_settings WHERE setting_key='maintenance_message'),'Platform maintenance is in progress.'),
  'optional_notices_enabled',coalesce((SELECT setting_value='true'::jsonb FROM public.platform_settings WHERE setting_key='in_app_notifications_enabled'),false)
 )
$$;
CREATE OR REPLACE FUNCTION spl_phase2_private.guard_optional_notice()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.type IN ('general','announcement') AND spl_phase2_private.platform_access_flags()->>'optional_notices_enabled' IS DISTINCT FROM 'true' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Optional in-app notices are paused in Platform Settings.';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION spl_phase2_private.guard_optional_notice() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS phase2_guard_optional_notice ON public.notifications;
CREATE TRIGGER phase2_guard_optional_notice BEFORE INSERT ON public.notifications
FOR EACH ROW EXECUTE FUNCTION spl_phase2_private.guard_optional_notice();
COMMIT;
