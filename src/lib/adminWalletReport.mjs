import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { ist } from "./walletReceipt.mjs";

export function reportModel(data,filter={}) {
  const total=Number(data?.total_count),s=data?.summary;
  if(!Number.isSafeInteger(total)||total<0||!s||!Number.isFinite(Date.parse(data?.generated_at)))throw new Error("Invalid server report response.");
  const read=(k,integer=false)=>{const raw=s[k];if(raw===null||raw===""||raw===undefined)throw new Error("Report metric unavailable: "+k);const n=Number(raw);if(!Number.isFinite(n)||n<0||(integer&&!Number.isSafeInteger(n)))throw new Error("Invalid report metric: "+k);return n;};
  const credits=read("credit_total"),debits=read("debit_total");
  return {total,credits,debits,net:credits-debits,completed:read("completed_count",true),pending:read("pending_count",true),failed:read("failed_count",true),generatedAt:data.generated_at,
    filters:[["Search applied",filter.search?"Yes":"No"],["Type",filter.type||"All"],["Category",filter.category||"All"],["Status",filter.status||"All"],["Date range (IST)",(filter.fromDate||"Any")+" to "+(filter.toDate||"Any")],["Amount range (INR)",(filter.minAmount||"Any")+" to "+(filter.maxAmount||"Any")]]};
}
const ink=rgb(.045,.09,.17), gold=rgb(.87,.65,.23), muted=rgb(.3,.36,.44), pale=rgb(.95,.96,.98), white=rgb(1,1,1);
const printable=v=>String(v??"").replace(/[^\x20-\x7e]/g," ").slice(0,170);
const money=v=>"INR "+v.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
export async function adminWalletReportPDF(data,filters){
 const m=reportModel(data,filters),doc=await PDFDocument.create(),p=doc.addPage([595,842]);
 doc.setTitle("SPL LEADX | Filtered wallet audit summary");
 const regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const box=(x,y,w,h,color)=>p.drawRectangle({x,y:842-y-h,width:w,height:h,color});
 const text=(v,x,y,size=11,color=ink,strong=false,max=500)=>{const font=strong?bold:regular,t=printable(v),width=font.widthOfTextAtSize(t,size);p.drawText(t,{x,y:842-y,size:width>max?size*max/width:size,font,color});};
 box(0,0,595,112,ink);box(0,112,595,4,gold);
 text("SPL LEADX",36,42,18,gold,true);text("Wallet audit summary",36,76,25,white,true);
 text("Generated "+ist(m.generatedAt),36,98,9,white);
 text("FILTERED LEDGER TOTALS",36,147,11,muted,true);
 const cards=[["Recorded credits",money(m.credits)],["Recorded debits",money(m.debits)],["Net movement",money(m.net)],["Matching records",String(m.total)]];
 cards.forEach(([label,value],i)=>{const x=36+(i%2)*267,y=162+Math.floor(i/2)*86;box(x,y,253,74,pale);text(label,x+12,y+22,10,muted);text(value,x+12,y+51,20,ink,true,229);});
 text("TRANSACTION STATUS",36,359,11,muted,true);
 [["Completed",m.completed],["Pending",m.pending],["Failed",m.failed]].forEach(([label,value],i)=>{const x=36+i*178;box(x,374,163,57,pale);text(label,x+10,393,10,muted);text(value,x+10,416,18,ink,true);});
 text("REPORT SCOPE",36,467,11,muted,true);
 m.filters.forEach(([key,value],i)=>{const y=487+i*30;if(i%2===0)box(36,y-17,523,29,pale);text(key,46,y,10,muted);text(value,245,y,11,ink,true,300);});
 text("Totals include all matching statuses, not just completed transactions.",36,692,10,muted);
 text("This summary is not confirmation of external bank settlement or a payout instruction.",36,711,10,muted);
 text("Private administrative report; no customer personal details are embedded.",36,730,10,muted);
 box(36,776,523,1,pale);text("SPL LEADX  /  Internal audit  /  All times IST",36,799,9,muted);
 return doc.save();
}
