import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { reportModel,adminWalletReportPDF } from "../src/lib/adminWalletReport.mjs";
const data={total_count:3,generated_at:"2026-12-30T07:00:00Z",summary:{credit_total:250,debit_total:125,completed_count:2,pending_count:1,failed_count:0}};
const filters={search:"PRIVATE CUSTOMER NAME",fromDate:"2026-12-01",toDate:"2026-12-30",status:"completed"};
const m=reportModel(data,filters);assert.equal(m.net,125);assert.equal(m.total,3);assert.equal(m.filters[0][1],"Yes");assert.ok(!JSON.stringify(m).includes(filters.search));
assert.throws(()=>reportModel({...data,summary:{...data.summary,credit_total:null}},filters),/unavailable/);
const bytes=await adminWalletReportPDF(data,filters);assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);assert.ok(bytes.length>1500);
console.log("Admin wallet report validated; server metrics, filters, no search PII, valid PDF.");
