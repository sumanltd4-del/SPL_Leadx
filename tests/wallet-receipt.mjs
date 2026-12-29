import assert from "node:assert/strict";
import {duration,receipt,receiptText,ist} from "../src/lib/walletReceipt.mjs";

const start="2026-12-01T00:00:00Z", posted="2026-12-01T00:01:30Z";
const tx={id:"fixture",type:"debit",category:"withdrawal",status:"completed",created_at:start,amount:100,as_of:posted};
const withdraw=(state,more={})=>({...tx,source:{started_at:start,state,...more}});
const paid=withdraw("paid",{paid_at:posted,payout_reference:"TEST",method:"upi"});
assert.equal(receipt(paid).time,"1m 30s");
assert.equal(receipt(paid).state,"Paid");
assert.equal(receipt(withdraw("pending"),3000).time,"1m 33s");
assert.equal(receipt(withdraw("processing")).pending,true);
assert.equal(receipt(withdraw("processing",{processing_at:posted})).steps.at(-1).title,"Processing started");
assert.equal(receipt(withdraw("failed")).time,"Unavailable");
assert.equal(receipt(withdraw("failed",{refunded_at:posted})).state,"Refunded");
const refund={...withdraw("rejected",{refunded_at:posted}),category:"withdrawal_refund",type:"credit",created_at:posted};
assert.equal(receipt(refund).time,"1m 30s");
assert.equal(receipt(refund).amount,"+₹100.00");
assert.equal(receipt(tx).state,"Payout status unavailable");
assert.equal(receipt(withdraw("paid")).time,"Unavailable");
for(const category of ["task_reward","referral_reward"]){
  const reward={...tx,category,type:"credit",created_at:posted,source:{started_at:start,reviewed_at:posted}};
  assert.equal(receipt(reward).time,"1m 30s");
  assert.equal(receipt(reward).steps.length,3);
  assert.equal(receipt({...reward,source:null}).time,"Unavailable");
}
assert.equal(duration(-1),"Unavailable");
assert.equal(duration(0),"<1s");
assert.equal(duration(90061000),"1d 1h 1m 1s");
assert(ist(start).includes("5:30:00"));
assert(receiptText(paid,receipt(paid)).includes("Payout reference · TEST"));
console.log("Wallet receipt tests passed");
