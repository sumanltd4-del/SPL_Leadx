// Pipe the generated SQL to a disposable PostgreSQL test database with ON_ERROR_STOP.
import { readFileSync } from "node:fs";
const migration = readFileSync("supabase/migrations/20261229161215_spl_withdrawal_safety.sql","utf8")
  .replaceAll("public.","spl_wtest.").replaceAll("auth.uid()","spl_wtest.actor()");
const fixture = `begin;
create schema spl_wtest;
set local search_path=spl_wtest,pg_catalog;
create function spl_wtest.actor() returns uuid language sql as $$select current_setting('spl.actor')::uuid$$;
create function spl_wtest.is_account_active() returns boolean language sql as $$select current_setting('spl.active')='yes'$$;
create table user_roles(id uuid,role text);
create table wallet_accounts(user_id uuid,balance numeric,total_withdrawn numeric,updated_at timestamptz);
create table withdrawal_requests(id uuid default gen_random_uuid(),user_id uuid,amount numeric,payout_method text,payout_details jsonb,bank_account_id uuid,status text,idempotency_key text,admin_note text,payout_reference text,updated_at timestamptz,paid_at timestamptz,refunded_at timestamptz);
create table wallet_transactions(user_id uuid,transaction_type text,category text,amount numeric,status text,description text,reference_id uuid,idempotency_key text unique);
create table user_bank_accounts(id uuid,user_id uuid,account_holder_name text,account_number text,ifsc text,bank_name text,branch_name text,status text);
-- MIGRATION
do $test$
declare u uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); r uuid; b uuid; c uuid; payload jsonb:='{"upi_id":"fixture@test"}';
begin
perform set_config('spl.actor',u::text,true);
perform set_config('spl.active','yes',true);
insert into wallet_accounts values(u,500,0,now());
insert into user_roles values(a,'admin');
insert into user_bank_accounts values(gen_random_uuid(),u,'fixture','12345678','fixture','test','branch','approved');
r:=create_withdrawal_request(100,'upi',payload,'fixture-key-1');
if r is distinct from create_withdrawal_request(100,'upi',payload,'fixture-key-1') then raise exception 'retry';end if;
begin perform create_withdrawal_request(150,'upi',payload,'fixture-key-1');raise exception 'bad retry';exception when others then if sqlerrm not like 'Request key%' then raise; end if;end;
b:=create_withdrawal_request(50,'bank_transfer','{}','fixture-key-2');
c:=create_withdrawal_request(70,'google_play','{"recipient_email":"fixture@example.test"}','fixture-key-3');
if (select balance from wallet_accounts)<>280 then raise exception 'balance';end if;
begin perform admin_update_withdrawal(r,'paid',null,'abc');raise exception 'member paid';exception when others then if sqlerrm <> 'Admin access required' then raise;end if;end;
perform set_config('spl.active','no',true);
begin perform create_withdrawal_request(50,'upi',payload,'fixture-key-4');raise exception 'blocked';exception when others then if sqlerrm <> 'Authentication required' then raise;end if;end;
perform set_config('spl.actor',a::text,true);
begin perform admin_get_withdrawal_bank_details(b);raise exception 'blocked read';exception when others then if sqlerrm <> 'Admin access required' then raise;end if;end;
begin perform admin_update_withdrawal(b,'rejected');raise exception 'blocked admin';exception when others then if sqlerrm <> 'Admin access required' then raise;end if;end;
perform set_config('spl.active','yes',true);
perform admin_get_withdrawal_bank_details(b);
perform admin_update_withdrawal(b,'processing');
perform admin_update_withdrawal(b,'paid',null,' TestRef ');
perform admin_update_withdrawal(b,'paid',null,'testref');
begin perform admin_get_withdrawal_bank_details(b);raise exception 'closed read';exception when others then if sqlerrm not like 'Bank details are restricted%' then raise;end if;end;
begin perform admin_update_withdrawal(r,'paid',null,'TESTREF');raise exception 'duplicate';exception when unique_violation then null;end;
if (select total_withdrawn from wallet_accounts)<>50 or (select status from withdrawal_requests where id=r)<>'pending' then raise exception 'duplicate changed wallet';end if;
perform admin_update_withdrawal(r,'failed');
perform admin_update_withdrawal(r,'failed');
update user_roles set role='super_admin';
perform admin_update_withdrawal(c,'rejected');
if (select balance from wallet_accounts)<>450 or (select count(*) from wallet_transactions)<>5 then raise exception 'refund';end if;
end $test$;
select 'passed' checks;
rollback;`;
console.log(fixture.replace("-- MIGRATION",()=>migration));