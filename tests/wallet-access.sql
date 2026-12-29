-- Run without a user JWT in a PostgreSQL test session.
begin;
set local role authenticated;
DO $test$
DECLARE query_text text;
BEGIN
 FOREACH query_text IN ARRAY ARRAY[
 'select public.admin_get_wallet_overview(null,1,0)',
 'select public.admin_get_wallet_transactions(null,1,0)',
 'select public.admin_get_wallet_transactions_advanced(null,1,0,null,null,null,null,null,null,null,null)'
 ] LOOP
 BEGIN
 EXECUTE query_text;
 RAISE EXCEPTION 'Expected access denial';
 EXCEPTION WHEN others THEN IF SQLERRM <> 'Access denied: admin only' THEN RAISE; END IF;
 END;
 END LOOP;
END
$test$;
rollback;
