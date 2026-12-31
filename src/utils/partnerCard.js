const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const CARD_VERIFY_URL="https://splleadx.vercel.app/verify-partner";
export function safePanMask(value){
 if(typeof value!=="string"||!(/^[•*]{6}[0-9]{3}[A-Z]$/.test(value)))return "";
 return "••••••"+value.slice(-4);
}
export function parseCardId(value){
 if(typeof value!=="string")return null;
 const id=value.trim().replace(/^SPL-/i,"");
 return UUID.test(id)?id.toLowerCase():null;
}
export function formatCardId(value){const id=parseCardId(value);return id?"SPL-"+id.toUpperCase():"";}
export function safeCard(value){
 const id=parseCardId(value?.id);
 const name=typeof value?.name==="string"?value.name.trim():"";
 const date=typeof value?.issued_at==="string"?value.issued_at:"";
 if(!id||name.length<2||name.length>120||/[\u0000-\u001f\u007f]/.test(name)||!date||!Number.isFinite(Date.parse(date)))return null;
 return {id,name,issued_at:date};
}
export function verifiedCardResponse(data,uid){
 if(!uid||data?.user_id!==uid||typeof data.eligible!=="boolean")throw new Error("Could not confirm your account status.");
 const checks=Object.fromEntries(["email","mobile","identity","address","active"].map(k=>[k,data.checks?.[k]===true]));
 const eligible=data.eligible&&Object.values(checks).every(Boolean);
 const card=eligible?safeCard(data.card):null;
 if(data.card&&eligible&&!card)throw new Error("Card details could not be confirmed.");
 return {eligible,checks,card};
}
export function issueDate(value){return new Date(value).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric"});}

function rounded(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function text(ctx,value,x,y,{font="500 26px Arial, sans-serif",color="#ffffff",align="left"}={}){
 ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="alphabetic";ctx.fillText(value,x,y);ctx.textAlign="left";
}
function nameLayout(ctx,name,maxWidth){
 for(let size=54;size>=24;size-=2){
  ctx.font="700 "+size+"px Arial, sans-serif";
  const chars=Array.from(name),lines=[];let line="";
  while(chars.length){
   const ch=chars.shift();
   if(line&&ctx.measureText(line+ch).width>maxWidth){
    const pos=line.lastIndexOf(" ");
    if(pos>0){const next=line.slice(pos+1)+ch;lines.push(line.slice(0,pos));line=next;}
    else{lines.push(line);line=ch;}
   }else line+=ch;
  }
  if(line)lines.push(line.trim());
  if(lines.length<=3)return {size,lines};
 }
 return {size:22,lines:[name]};
}
export function renderPartnerCard(canvas,input){
 const card=safeCard(input);if(!card)throw new Error("No active card.");
 canvas.width=1260;canvas.height=800;
 const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Card export is unavailable in this browser.");
 const w=1260,h=800;
 // Card preview and downloadable artwork are the same canvas: no external image or font service.
 rounded(ctx,0,0,w,h,42);ctx.save();ctx.clip();
 const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#07333b");bg.addColorStop(.45,"#0b2435");bg.addColorStop(1,"#07111e");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const glow=ctx.createRadialGradient(1120,120,10,1120,120,620);glow.addColorStop(0,"rgba(46,217,187,.24)");glow.addColorStop(1,"rgba(46,217,187,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle="rgba(133,241,215,.13)";ctx.lineWidth=1.7;
 for(let i=0;i<15;i++){ctx.beginPath();ctx.ellipse(1250,245,230+i*22,310+i*20,-.65,0,Math.PI*2);ctx.stroke();}
 // Accent stripe and premium brand seal.
 const stripe=ctx.createLinearGradient(0,0,w,0);stripe.addColorStop(0,"#a7f3d0");stripe.addColorStop(.45,"#35c6bc");stripe.addColorStop(1,"#d7b96a");ctx.fillStyle=stripe;ctx.fillRect(0,0,w,9);
 ctx.strokeStyle="#e7ca83";ctx.lineWidth=3;rounded(ctx,32,32,w-64,h-64,29);ctx.stroke();
 rounded(ctx,61,56,74,74,19);ctx.fillStyle="#123d43";ctx.fill();ctx.strokeStyle="#e7ca83";ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();ctx.moveTo(98,71);ctx.lineTo(118,79);ctx.lineTo(114,105);ctx.lineTo(98,118);ctx.lineTo(82,105);ctx.lineTo(78,79);ctx.closePath();ctx.strokeStyle="#e7ca83";ctx.lineWidth=3;ctx.stroke();
 ctx.beginPath();ctx.moveTo(90,94);ctx.lineTo(96,100);ctx.lineTo(108,86);ctx.strokeStyle="#8cf6cd";ctx.lineWidth=4;ctx.lineCap="round";ctx.stroke();
 text(ctx,"SPL LEADX",158,91,{font:"800 34px Arial, sans-serif",color:"#f7df9d"});
 text(ctx,"DIGITAL PARTNER CARD",158,121,{font:"600 19px Arial, sans-serif",color:"#c7e6e6"});
 // Status pill.
 rounded(ctx,886,59,306,64,32);ctx.fillStyle="rgba(64,218,168,.12)";ctx.fill();ctx.strokeStyle="rgba(133,241,215,.55)";ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();ctx.arc(920,91,9,0,Math.PI*2);ctx.fillStyle="#83ecc5";ctx.fill();
 text(ctx,"VERIFIED PARTNER",942,99,{font:"bold 19px Arial, sans-serif",color:"#b5ffde"});
 text(ctx,"PARTNER NAME",65,221,{font:"600 21px Arial, sans-serif",color:"#91c4cb"});
 const layout=nameLayout(ctx,card.name,1120);
 let y=278;for(const line of layout.lines){text(ctx,line,65,y,{font:"700 "+layout.size+"px Arial, sans-serif",color:"#f8fafc"});y+=layout.size+9;}
 const idY=Math.max(414,y+23);
 ctx.strokeStyle="rgba(199,230,230,.22)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(65,idY-24);ctx.lineTo(1194,idY-24);ctx.stroke();
 text(ctx,"PARTNER CARD ID",65,idY+14,{font:"600 21px Arial, sans-serif",color:"#91c4cb"});
 text(ctx,formatCardId(card.id),65,idY+61,{font:"bold 29px monospace",color:"#e9f6f2"});
 text(ctx,"ISSUED ON",65,622,{font:"600 19px Arial, sans-serif",color:"#91c4cb"});
 text(ctx,issueDate(card.issued_at),65,656,{font:"bold 26px Arial, sans-serif",color:"#ffffff"});
 ctx.textAlign="right";text(ctx,"CHECK CARD VALIDITY",1194,622,{align:"right",font:"600 19px Arial, sans-serif",color:"#91c4cb"});
 text(ctx,"splleadx.vercel.app/verify-partner",1194,656,{align:"right",font:"600 23px Arial, sans-serif",color:"#c9f9e7"});
 ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(33,698,w-66,70);
 text(ctx,"SPL LEADX platform membership  •  Manual identity review",65,729,{font:"600 18px Arial, sans-serif",color:"#d1e3e4"});
 text(ctx,"Not a government ID or payment authorization. Check current validity before relying on this card.",65,754,{font:"500 16px Arial, sans-serif",color:"#9ab5bf"});
 ctx.restore();
 return canvas;
}
export function cardPng(card){
 const canvas=document.createElement("canvas");renderPartnerCard(canvas,card);
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare the card.")),"image/png"));
}
export async function cardPdf(card){
 const png=await cardPng(card);const {PDFDocument}=await import("pdf-lib");const pdf=await PDFDocument.create();
 const img=await pdf.embedPng(await png.arrayBuffer());const page=pdf.addPage([630,400]);page.drawImage(img,{x:0,y:0,width:630,height:400});
 return new Blob([await pdf.save()],{type:"application/pdf"});
}
export function downloadBlob(blob,filename){
 const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
