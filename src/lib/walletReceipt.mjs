const stamp = v => v ? Date.parse(v) : NaN;
const labels = {task_reward:"Task reward",referral_reward:"Referral reward",withdrawal:"Withdrawal",withdrawal_refund:"Withdrawal refund"};
const methods = {upi:"UPI",bank_transfer:"Bank transfer",google_play:"Google Play"};
export const human = value => String(value || "Unknown").replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
const date = new Intl.DateTimeFormat("en-IN", {timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"});
export const ist = value => Number.isFinite(stamp(value)) ? date.format(stamp(value)) + " IST" : "Unavailable";

export function duration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "Unavailable";
  if (ms < 1000) return "<1s";
  const seconds = Math.floor(ms/1000);
  const units = [[86400,"d"],[3600,"h"],[60,"m"],[1,"s"]];
  let left=seconds;
  return units.map(([size,name])=>{
    const n=Math.floor(left/size);
    left%=size;
    return n ? n+name : "";
  }).filter(Boolean).join(" ");
}

export function receipt(tx, elapsed=0) {
  const s=tx.source || {};
  const withdrawal=["withdrawal","withdrawal_refund"].includes(tx.category);
  const credit=tx.type==="credit";
  const refund=withdrawal && Boolean(s.refunded_at);
  const pending=withdrawal ? ["pending","processing"].includes(s.state) : ["pending","processing"].includes(tx.status);
  const failed=["failed","rejected"].includes(s.state || tx.status);
  const state=withdrawal ? (refund ? "Refunded" : s.state ? human(s.state) : "Payout status unavailable") : human(tx.status);
  const start=withdrawal ? s.started_at : (s.started_at || (pending ? tx.created_at : null));
  const finish=withdrawal ? (refund ? s.refunded_at : s.state==="paid" ? s.paid_at : null)
    : tx.status==="completed" ? tx.created_at : null;
  const end=pending ? stamp(tx.as_of)+elapsed : stamp(finish);
  const time=duration(end-stamp(start));
  const steps=[];
  function add(title,value) {
    if (Number.isFinite(stamp(value))) steps.push({title,value});
  }
  if (withdrawal) {
    add("Withdrawal requested",s.started_at);
    if (!credit) add("Wallet debited",tx.created_at);
    add("Processing started",s.processing_at);
    if (s.state==="paid") add("Marked paid",s.paid_at);
    if (refund) add("Refund returned to wallet",s.refunded_at);
    if (credit && !refund) add("Wallet credit recorded",tx.created_at);
  } else {
    add(tx.category==="referral_reward" ? "Referral registered" : "Task submitted",s.started_at);
    add("Reward eligible",s.eligible_at);
    add("Review recorded",s.reviewed_at);
    add(tx.status==="completed" ? (credit ? "Wallet credited" : "Wallet debited") : "Entry created",tx.created_at);
  }
  steps.sort((a,b)=>stamp(a.value)-stamp(b.value));
  return {
    state,pending,steps,time,withdrawal,
    tone:pending ? "amber" : failed && !refund ? "rose" : refund ? "blue" : (withdrawal ? s.state==="paid" : tx.status==="completed") ? "green" : "neutral",
    caption:pending ? "Elapsed" : refund ? "Refunded in" : withdrawal ? "Time to payout" : "Time to post",
    name:labels[tx.category] || human(tx.category),
    amount:(credit ? "+" : "−")+"₹"+Number(tx.amount).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2}),
    fields:[
      ["Transaction ID",tx.id],["Entry",credit ? "Credit" : "Debit"],["Wallet status",human(tx.status)],
      ["Recorded",ist(tx.created_at)],["Method",methods[s.method] || (s.method && human(s.method))],
      ["Withdrawal status",s.state && human(s.state)],["Payout reference",s.payout_reference],
      [withdrawal ? "Request ID" : "Source ID",tx.reference_id]
    ].filter(([,v])=>v)
  };
}

export function receiptText(tx,model) {
  return ["SPL LEADX · Wallet record",model.name+" · "+model.amount,model.state,
    model.caption+" · "+model.time,tx.description,"",...model.steps.map(step=>ist(step.value)+" · "+step.title),
    "",...model.fields.map(([key,value])=>key+" · "+value),"","Status as of "+ist(tx.as_of),
    "This record reflects wallet activity. Confirm bank settlement with your bank."].join("\n");
}
