import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
const source = readFileSync("src/pages/admin/WithdrawalsPage.jsx","utf8");
const handlers = source.slice(source.indexOf("  const openRequest ="), source.indexOf("  const updateRequest ="));
const waiting = new Map();
const state = {actionLoading:false,detailSequence:{current:0},supabase:{
  rpc:(_,args)=>new Promise(resolve=>waiting.set(args.p_request_id,resolve))
}};
for (const key of ["SelectedRequest","PayoutReference","AdminNote","BankPayoutDetails","BankDetailsError","BankDetailsLoading","Error","Success"]) {
  state["set"+key] = value=>{state[key]=value};
}
const {openRequest,closeRequest}=runInNewContext(handlers+";({openRequest,closeRequest})",state);
const open=(id,status="pending")=>openRequest({id,status,payout_method:"bank_transfer"});
const first=open(1);
const second=open(2);
waiting.get(1)({data:[{id:1}]});
await first;
assert.equal(state.BankPayoutDetails,null);
assert.equal(state.BankDetailsLoading,true);
waiting.get(2)({data:[{id:2}]});
await second;
assert.equal(state.BankPayoutDetails.id,2);
const third=open(3);
closeRequest();
waiting.get(3)({data:[{id:3}]});
await third;
assert.equal(state.BankPayoutDetails,null);
const fourth=open(4);
const fifth=open(5);
waiting.get(5)({data:[{id:5}]});
waiting.get(4)({error:{message:"old"}});
await Promise.all([fourth,fifth]);
assert.equal(state.BankDetailsError,"");
assert.equal(state.BankPayoutDetails.id,5);
await open(6,"paid");
assert.equal(waiting.has(6),false);
assert.equal(state.BankPayoutDetails,null);
console.log("Withdrawal detail isolation passed");
