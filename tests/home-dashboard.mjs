import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";

// Mock only read-only dashboard requests; no live account or payout operations.
const home = readFileSync(new URL("../src/pages/HomePage.jsx", import.meta.url), "utf8");
const wallet = readFileSync(new URL("../src/pages/WalletPage.jsx", import.meta.url), "utf8");
const withdrawal = readFileSync(new URL("../src/pages/WithdrawalPage.jsx", import.meta.url), "utf8");
const logic = home.slice(home.indexOf("const EMPTY_DASHBOARD"), home.indexOf("const containerStagger"));
const { readDashboardSummary, dashboardNumber, formatDashboardValue } = runInNewContext(
  logic + ";({readDashboardSummary,dashboardNumber,formatDashboardValue})", {}
);
const calls = [];
let responses = [];
const client = {
  from(table) {
    const call = {table, filters:[]};
    calls.push(call);
    return {
      select(columns, options) { call.columns = columns; call.options = options; return this; },
      eq(column,value) { call.filters.push([column,value]); return this; },
      in(column,value) { call.filters.push([column,...value]); return this; },
      maybeSingle() { call.single = true; return this; },
      abortSignal(signal) {
        call.signal = signal;
        const response = responses.shift();
        return response instanceof Error ? Promise.reject(response) : Promise.resolve(response);
      },
    };
  },
};
const signal = new AbortController().signal;
responses = [{data:{balance:"0.00",total_earned:"300.00"}},{count:2},{count:1},{count:3}];
const summary = await readDashboardSummary(client, "test-user", signal);
assert.equal(summary.availableBalance,0);
assert.equal(summary.totalEarnings,300);
assert.equal(summary.approvedLeads,2);
assert.equal(summary.pendingLeads,1);
assert.equal(summary.referralsCount,3);
assert.equal(calls.length,4);
assert.deepEqual(calls.map(call=>call.table),["wallet_accounts","lead_submissions","lead_submissions","referral_relationships"]);
assert.equal(calls[0].columns,"balance,total_earned");
assert.deepEqual(calls[0].filters,[["user_id","test-user"]]);
assert.deepEqual(calls[1].filters,[["partner_user_id","test-user"],["status","approved"]]);
assert.deepEqual(calls[2].filters,[["partner_user_id","test-user"],["status","pending","in_progress"]]);
assert.deepEqual(calls[3].filters,[["referrer_user_id","test-user"]]);
for(const call of calls.slice(1)) {
  assert.equal(call.columns,"id");
  assert.equal(call.options.count,"exact");
  assert.equal(call.options.head,true);
  assert.equal(call.signal,signal);
}
responses = [{data:null},{error:{message:"Denied"}},{count:0},new Error("Network error")];
const partial = await readDashboardSummary(client, "test-user", signal);
assert.equal(partial.availableBalance,null);
assert.equal(partial.totalEarnings,null);
assert.equal(partial.approvedLeads,null);
assert.equal(partial.pendingLeads,0);
assert.equal(partial.referralsCount,null);
const length = calls.length;
const none = await readDashboardSummary(client, null, signal);
assert.equal(calls.length,length);
assert.equal(none.availableBalance,null);
for (const value of [null,undefined,"", "not a number",-1,Infinity]) assert.equal(dashboardNumber(value),null);
assert.equal(formatDashboardValue(null,true),"—");
assert.equal(formatDashboardValue(0,true),"₹0.00");
assert.match(home,/to="\/app\/withdrawal"/);
assert(home.includes('to="/app/withdrawal#withdrawal-history"'));
assert(wallet.includes('navigate("/app/withdrawal#withdrawal-history")'));
assert(wallet.includes('onClick={openWithdrawalHistory}'));
assert(withdrawal.includes('id="withdrawal-history"'));
assert(withdrawal.includes('historyRef.current?.scrollIntoView'));
console.log("Home dashboard regression checks passed: owner-scoped exact counts, verified zero vs unavailable, partial failure, cancellation signal, distinct withdrawal navigation.");
