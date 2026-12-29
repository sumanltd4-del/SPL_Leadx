// Pipe to a disposable PostgreSQL test database. Fixtures are rolled back.
import { readFileSync } from "node:fs";
const migration=readFileSync("supabase/migrations/20261229163127_spl_wallet_transaction_detail.sql","utf8")
  .replaceAll("public.","spl_receipt_test.").replaceAll("auth.uid()","spl_receipt_test.actor()");
const fixture=`begin;
create schema spl_receipt_test;
set local search_path=spl_receipt_test,pg_catalog;
create function actor() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;
create function is_account_active() returns boolean language sql as $$select current_setting('test.active')='yes'$$;
create table wallet_transactions(id uuid default gen_random_uuid(),user_id uuid,reference_id uuid,category text,amount numeric default 50,transaction_type text default 'credit',status text default 'completed',description text,created_at timestamptz default now());
create table withdrawal_requests(id uuid,user_id uuid,status text,created_at timestamptz,payout_method text,paid_at timestamptz,refunded_at timestamptz,payout_reference text);
create table spl_withdrawal_events(request_id uuid,member_id uuid,status text,created_at timestamptz);
create table lead_submissions(id uuid,partner_user_id uuid,created_at timestamptz,reviewed_at timestamptz);
create table referral_relationships(id uuid,referrer_user_id uuid,created_at timestamptz,eligible_at timestamptz,reviewed_at timestamptz);
-- MIGRATION
do $test$
declare u uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); ref uuid:=gen_random_uuid(); tid uuid; rid uuid; d jsonb;
begin
perform set_config('test.actor',u::text,true);
perform set_config('test.active','yes',true);
insert into wallet_transactions(user_id,reference_id,category,transaction_type) values(u,ref,'withdrawal','debit') returning id into tid;
insert into withdrawal_requests values(ref,other,'paid',now(),'upi',now(),null,'private');
if spl_wallet_transaction_detail(tid) ? 'source' then raise exception 'cross member join';end if;
update withdrawal_requests set user_id=u,status='processing',paid_at=null;
insert into spl_withdrawal_events values(ref,u,'processing',now());
d:=spl_wallet_transaction_detail(tid)->'source';
if d ? 'payout_reference' or not (d ? 'processing_at') then raise exception 'processing';end if;
update withdrawal_requests set status='paid',paid_at=now();
if spl_wallet_transaction_detail(tid)#>>'{source,payout_reference}' is distinct from 'private' then raise exception 'paid';end if;
update withdrawal_requests set status='failed',paid_at=null,refunded_at=now();
insert into wallet_transactions(user_id,reference_id,category) values(u,ref,'withdrawal_refund') returning id into rid;
if spl_wallet_transaction_detail(rid)#>>'{source,related_id}' is distinct from tid::text then raise exception 'refund';end if;
insert into lead_submissions values(ref,u,now(),now());
update wallet_transactions set category='task_reward' where id=tid;
if not (spl_wallet_transaction_detail(tid)->'source' ? 'reviewed_at') then raise exception 'task';end if;
insert into referral_relationships values(ref,u,now(),now(),now());
update wallet_transactions set category='referral_reward' where id=tid;
if not (spl_wallet_transaction_detail(tid)->'source' ? 'eligible_at') then raise exception 'referral';end if;
perform set_config('test.actor',other::text,true);
if spl_wallet_transaction_detail(tid) is not null then raise exception 'cross account';end if;
perform set_config('test.active','no',true);
begin perform spl_wallet_transaction_detail(tid);raise exception 'blocked';exception when insufficient_privilege then null;end;
if has_function_privilege('anon','spl_receipt_test.spl_wallet_transaction_detail(uuid)','execute') then raise exception 'guest';end if;
end $test$;
select 'passed' checks;
rollback;`;
console.log(fixture.replace("-- MIGRATION",()=>migration));