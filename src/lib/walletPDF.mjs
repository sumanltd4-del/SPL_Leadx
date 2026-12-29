import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { receipt, ist, human } from "./walletReceipt.mjs";

const ink=rgb(.035,.095,.17), teal=rgb(.01,.42,.36), mint=rgb(.38,.95,.78);
const white=rgb(1,1,1), pale=rgb(.94,.97,.98), muted=rgb(.29,.37,.45);
const money=n=>"INR "+Number(n).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const safe=s=>String(s).replaceAll("₹","INR ").replaceAll("−","-").replace(/[^\x20-\x7e]/g," ");
async function documentFor(title,asOf) {
  const doc=await PDFDocument.create();
  doc.setTitle("SPL LEADX | "+title);
  const regular=await doc.embedFont(StandardFonts.Helvetica);
  const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  function page(index,total){
    const p=doc.addPage([595,842]);
    function text(value,x,y,size=10,color=ink,strong=false,right=false,width=510){
      const font=strong?bold:regular;
      const s=safe(value);
      const measured=font.widthOfTextAtSize(s,size);
      const actual=measured>width ? size*width/measured : size;
      p.drawText(s,{x:right?x-font.widthOfTextAtSize(s,actual):x,y:842-y,size:actual,font,color});
    }
    const box=(x,y,width,height,color)=>p.drawRectangle({x,y:842-y-height,width,height,color});
    const dot=(x,y,r,color)=>p.drawCircle({x,y:842-y,size:r,color});
    box(0,0,595,96,ink);
    box(0,96,595,3,mint);
    [10,17,24].forEach((h,i)=>box(40+i*8,56-h,5,h,mint));
    text("SPL LEADX",73,55,16,white,true);
    text(title.toUpperCase(),555,46,12,mint,true,true);
    text("As of "+ist(asOf),555,65,9,white,false,true);
    box(40,785,515,1,pale);
    text("Private wallet record  /  All times IST  /  Does not confirm bank settlement",40,808,9,muted);
    text(index+" / "+total,555,808,10,ink,true,true);
    return {text,box,dot};
  }
  return {doc,page};
}

export async function receiptPDF(tx){
  const m=receipt(tx);
  const {doc,page}=await documentFor("Transaction receipt",tx.as_of);
  const {text,box,dot}=page(1,1);
  box(40,126,515,104,pale);
  text(m.name,58,154,12,muted,true,false,270);
  text(m.amount,58,196,28,ink,true,false,285);
  text(m.state,535,155,13,teal,true,true,180);
  text(m.caption+"   "+m.time,535,194,11,muted,false,true,175);
  text("TIMELINE",40,264,11,teal,true);
  let y=294;
  m.steps.forEach(({title,value},i)=>{
    if(i<m.steps.length-1) box(46,y,2,31,pale);
    dot(47,y-3,4,teal);
    text(title,62,y,11,ink,true);
    text(ist(value),555,y,10,muted,false,true);
    y+=31;
  });
  y+=20;
  text("RECORD DETAILS",40,y,11,teal,true);
  y+=18;
  m.fields.forEach(([key,value],i)=>{
    if(i%2===0) box(40,y,515,29,pale);
    text(key,49,y+19,10,muted);
    text(value,546,y+19,10,ink,true,true,348);
    y+=30;
  });
  return doc.save();
}

export async function statementPDF(rows,month,asOf){
  if(!rows.length) throw Error("No entries");
  const {doc,page}=await documentFor("Monthly statement",asOf);
  const total=kind=>rows.filter(r=>r.status==="completed" && r.transaction_type===kind)
    .reduce((sum,r)=>sum+Math.round(Number(r.amount)*100),0)/100;
  const credits=total("credit"), debits=total("debit");
  const label=new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(month+"-01T00:00:00Z"));
  const pages=Math.ceil(rows.length/13);
  for(let i=0;i<pages;i++){
    const {text,box}=page(i+1,pages);
    text(label,40,139,21,ink,true);
    text(rows.length+" entries   /   Completed totals only",555,138,10,muted,false,true);
    box(40,158,515,67,pale);
    [["Credits",credits],["Debits",debits],["Net movement",credits-debits]].forEach(([name,amount],j)=>{
      text(name,53+j*170,181,10,muted);
      text(money(amount),53+j*170,205,14,j===0?teal:ink,true,false,154);
    });
    box(40,243,515,27,ink);
    text("DATE & TIME",48,260,9,white,true);
    text("ENTRY / TRANSACTION ID",196,260,9,white,true);
    text("STATUS",370,260,9,white,true);
    text("AMOUNT (INR)",547,260,9,white,true,true);
    rows.slice(i*13,(i+1)*13).forEach((r,k)=>{
      const y=270+k*38;
      if(k%2===0) box(40,y,515,38,pale);
      text(ist(r.created_at).replace(" IST",""),48,y+16,9,muted,false,false,141);
      text(human(r.category),196,y+16,10,ink,true,false,166);
      text(r.id,196,y+29,7,muted,false,false,166);
      text(human(r.status),370,y+16,9,muted,false,false,68);
      const credit=r.transaction_type==="credit";
      text((credit?"+":"-")+money(r.amount).slice(4),547,y+16,10,credit?teal:ink,true,true,103);
    });
  }
  return doc.save();
}

export function savePDF(file){
  const url=URL.createObjectURL(file);
  const a=document.createElement("a");
  a.href=url;
  a.download=file.name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
