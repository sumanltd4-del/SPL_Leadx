// Pipe output to a disposable Postgres test database with ON_ERROR_STOP.
import { readFileSync } from "node:fs";
const migration = readFileSync("supabase/migrations/20261229161759_spl_admin_monitor.sql","utf8")
  .replaceAll("public.","spl_mtest.").replaceAll("auth.uid()","spl_mtest.actor()");
const fixture = `begin;
create schema spl_mtest;
set local search_path=spl_mtest,pg_catalog;
create function actor() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;
create function is_account_active() returns boolean language sql as $$select current_setting('test.active')='yes'$$;
create table user_roles(id uuid,role text);
create table profiles(id uuid,public_uid text);
create table security_audit_logs(id uuid default gen_random_uuid(),created_at timestamptz default now(),event_type text,status text,metadata text);
create table bank_account_audit_logs(user_id uuid,new_bank_account_id uuid,action text,created_at timestamptz);
create table withdrawal_requests(id uuid default gen_random_uuid(),user_id uuid,status text,created_at timestamptz default now(),amount numeric default 100,bank_account_id uuid,refunded_at timestamptz);
-- MIGRATION
do $test$
declare a uuid:=gen_random_uuid(); u uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); r uuid; result jsonb;
begin
perform set_config('test.actor',u::text,true);
perform set_config('test.active','yes',true);
insert into profiles values(a,'operator'),(u,'member');
insert into user_roles values(a,'admin');
insert into security_audit_logs(event_type,status,metadata) values('login','success','sensitive');
insert into withdrawal_requests(user_id,status,bank_account_id) values(u,'pending',b) returning id into r;
begin perform spl_admin_monitor('flags');raise exception 'user allowed';exception when insufficient_privilege then null;end;
perform set_config('test.actor',a::text,true);
perform set_config('test.active','no',true);
begin perform spl_admin_monitor('history');raise exception 'inactive allowed';exception when insufficient_privilege then null;end;
perform set_config('test.active','yes',true);
if spl_admin_monitor('flags') <> '[]' then raise exception 'false positive';end if;
insert into bank_account_audit_logs values(u,b,'approved',now()-interval '1 hour');
if not (spl_admin_monitor('flags')->0->>'recent_bank')::boolean then raise exception 'new bank';end if;
update withdrawal_requests set status='processing' where id=r;
update withdrawal_requests set status='processing' where id=r;
result:=spl_admin_monitor('history');
if jsonb_array_length(result)<>2 or result->0->>'previous_status'<>'pending' or result->0->>'actor_code'<>'operator' then raise exception 'audit';end if;
insert into withdrawal_requests(user_id,status,created_at,refunded_at) select u,'failed',now()-interval '9 days',now()-interval '1 day' from generate_series(1,2);
if spl_admin_monitor('flags')->0->>'refunds_7d'<>'2' then raise exception 'refunds';end if;
update withdrawal_requests set status='paid' where id=r;
if spl_admin_monitor('flags') <> '[]' then raise exception 'closed';end if;
update user_roles set role='super_admin';
insert into withdrawal_requests(user_id,status) select u,'pending' from generate_series(1,23);
result:=spl_admin_monitor('flags');
if jsonb_array_length(result)<>21 or result->0->>'requests_24h'<>'24' or jsonb_array_length(spl_admin_monitor('flags',20))<>3 then raise exception 'pages';end if;
if spl_admin_monitor('security')::text like '%sensitive%' then raise exception 'metadata';end if;
if has_table_privilege('authenticated','spl_mtest.spl_withdrawal_events','select') or has_function_privilege('anon','spl_mtest.spl_admin_monitor(text,integer)','execute') then raise exception 'grants'; end if;
end $test$;
select 'passed' checks;
rollback;`;
console.log(fixture.replace("-- MIGRATION",()=>migration));