import assert from "node:assert/strict";
import {PDFDocument} from "pdf-lib";
import {receiptPDF,statementPDF} from "../src/lib/walletPDF.mjs";
const tx={id:"00000000-0000-4000-8000-000000000001",type:"debit",category:"withdrawal",status:"completed",
 amount:1250.75,created_at:"2026-12-02T08:00:00Z",as_of:"2026-12-29T10:00:00Z",
 reference_id:"00000000-0000-4000-8000-000000000002",source:{started_at:"2026-12-02T08:00:00Z",
 processing_at:"2026-12-02T08:03:00Z",paid_at:"2026-12-02T08:07:45Z",state:"paid",method:"upi",payout_reference:"DEMO-REFERENCE"}};
const rows=Array.from({length:27},(_,i)=>({...tx,transaction_type:i%2?"credit":"debit",category:i%2?"referral_reward":"withdrawal",status:i===2?"pending":"completed"}));
const a=await receiptPDF(tx),b=await statementPDF(rows,"2026-12",tx.as_of);
assert.equal((await PDFDocument.load(a)).getPageCount(),1);
assert.equal((await PDFDocument.load(b)).getPageCount(),3);
await assert.rejects(statementPDF([],"2026-12",tx.as_of));
console.log("Receipt and statement PDF tests passed");
