-- Keep existing output, grants, filters and pagination. Only replace the role-only guard.
DO $migration$
DECLARE
  target regprocedure;
  definition text;
  old_guard constant text := 'IF NOT public.is_spl_admin() THEN';
  new_guard constant text := 'IF public.is_account_active() IS NOT TRUE OR public.is_spl_admin() IS NOT TRUE THEN';
BEGIN
  FOREACH target IN ARRAY ARRAY[
    'public.admin_get_wallet_overview(text,integer,integer)'::regprocedure,
    'public.admin_get_wallet_transactions(text,integer,integer)'::regprocedure,
    'public.admin_get_wallet_transactions_advanced(text,integer,integer,text,text,text,timestamptz,timestamptz,numeric,numeric,text)'::regprocedure
  ] LOOP
    definition := pg_catalog.pg_get_functiondef(target);
    IF pg_catalog.array_length(pg_catalog.string_to_array(definition,old_guard),1) <> 2 THEN
      RAISE EXCEPTION 'Unexpected wallet guard in %', target;
    END IF;
    EXECUTE pg_catalog.replace(definition, old_guard, new_guard);
  END LOOP;
END
$migration$;