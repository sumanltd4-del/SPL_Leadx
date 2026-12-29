// Pipe to a disposable PostgreSQL test database. The fixtures are rolled back.
import {readFileSync} from "node:fs";
const migration=readFileSync("supabase/migrations/20261229164005_spl_wallet_history.sql","utf8").replaceAll("public.","spl_history_test.").replaceAll("auth.uid()","spl_history_test.actor()");
const fixture=`begin;
create schema spl_history_test;
set local search_path=spl_history_test,pg_catalog;
create function actor() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;
create function is_account_active() returns boolean language sql as $$select current_setting('test.active')='yes'$$;
create table wallet_transactions(id uuid default gen_random_uuid(),created_at timestamptz,user_id uuid,category text default 'task_reward',transaction_type text default 'credit',status text default 'completed',amount numeric default 15,description text default 'Fixture',reference_id uuid);
-- MIGRATION
do $test$
declare u uuid:=gen_random_uuid(); j jsonb; k jsonb;
begin
perform set_config('test.actor',u::text,true);
perform set_config('test.active','yes',true);
insert into wallet_transactions(user_id,created_at) select u,'2026-11-30T18:30:00Z' from generate_series(1,65);
insert into wallet_transactions(user_id,created_at,status,description) values
(u,'2026-12-31T18:29:59.999Z','pending','special 100%'),
(u,'2026-12-31T18:30:00Z','completed','January'),
(gen_random_uuid(),'2026-11-30T18:30:00Z','completed','other');
j:=spl_wallet_history();
if jsonb_array_length(j->'items')<>51 or (j->>'pending')::numeric<>15 then raise exception 'size';end if;
k:=spl_wallet_history(p_before:=(j#>>'{items,49,created_at}')::timestamptz,p_before_id:=(j#>>'{items,49,id}')::uuid);
if jsonb_array_length(k->'items')<>17 or k#>>'{items,0,id}' is distinct from j#>>'{items,50,id}' then raise exception 'cursor';end if;
if jsonb_array_length(spl_wallet_history('OTHER')->'items')<>0 or jsonb_array_length(spl_wallet_history('100%')->'items')<>1 then raise exception 'search';end if;
if jsonb_array_length(spl_wallet_history(p_type:='debit')->'items')<>0 then raise exception 'filter';end if;
if jsonb_array_length(spl_wallet_history(p_from:='2026-12-31',p_to:='2026-12-31')->'items')<>1 then raise exception 'date';end if;
if jsonb_array_length(spl_wallet_history('ignore',p_month:='2026-12-01')->'items')<>66 then raise exception 'month';end if;
perform set_config('test.active','no',true);
begin perform spl_wallet_history();raise exception 'inactive';exception when insufficient_privilege then null;end;
end $test$;
select 'passed' checks;
rollback;`;
console.log(fixture.replace("-- MIGRATION",()=>migration));