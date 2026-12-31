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
 const joined=typeof value?.joined_at==="string"?value.joined_at:"";
 if(!id||name.length<2||name.length>120||/[\u0000-\u001f\u007f]/.test(name)||!date||!Number.isFinite(Date.parse(date))||!joined||!Number.isFinite(Date.parse(joined)))return null;
 return {id,name,issued_at:date,joined_at:joined};
}
export function verifiedCardResponse(data,uid){
 if(!uid||data?.user_id!==uid||typeof data.eligible!=="boolean")throw new Error("Could not confirm your account status.");
 const checks=Object.fromEntries(["email","mobile","identity","address","active"].map(k=>[k,data.checks?.[k]===true]));
 const eligible=data.eligible&&Object.values(checks).every(Boolean);
 const card=eligible?safeCard(data.card):null;
 if(data.card&&eligible&&!card)throw new Error("Card details could not be confirmed.");
 return {eligible,checks,card};
}
export function formatMemberDate(value){return new Date(value).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric"});}

function rounded(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function text(ctx,value,x,y,{font="500 26px Arial, sans-serif",color="#ffffff",align="left"}={}){
 ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="alphabetic";ctx.fillText(value,x,y);ctx.textAlign="left";
}
function nameLayout(ctx,name,maxWidth){
 for(let size=72;size>=24;size-=2){
  ctx.font="700 "+size+"px Georgia, 'Times New Roman', serif";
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
 // Golden membership credential with matte obsidian frame, foil lines, and one clean type hierarchy.
 rounded(ctx,0,0,w,h,48);ctx.save();ctx.clip();
 const black=ctx.createLinearGradient(0,0,w,h);black.addColorStop(0,"#252525");black.addColorStop(.32,"#030303");black.addColorStop(1,"#151515");
 ctx.fillStyle=black;ctx.fillRect(0,0,w,h);
 rounded(ctx,18,18,w-36,h-36,36);ctx.strokeStyle="#eace7e";ctx.lineWidth=2;ctx.stroke();
 rounded(ctx,28,28,w-56,h-56,29);ctx.save();ctx.clip();
 const gold=ctx.createLinearGradient(40,35,1220,770);
 gold.addColorStop(0,"#f4dea0");gold.addColorStop(.19,"#ce9e43");gold.addColorStop(.37,"#f8e5aa");gold.addColorStop(.57,"#dcb85e");gold.addColorStop(.79,"#b87c29");gold.addColorStop(1,"#f0d183");
 ctx.fillStyle=gold;ctx.fillRect(28,28,w-56,h-56);
 // Restrained brushed-metal grain and a softly illuminated diagonal sweep.
 for(let i=0;i<130;i++){const y=35+i*5.67;ctx.strokeStyle=i%3===0?"rgba(255,255,240,.075)":"rgba(67,40,11,.04)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(28,y);ctx.lineTo(w-28,y);ctx.stroke();}
 const light=ctx.createLinearGradient(90,800,1110,0);
 light.addColorStop(0,"rgba(255,249,212,0)");light.addColorStop(.43,"rgba(255,249,212,.10)");light.addColorStop(.56,"rgba(255,249,212,.36)");light.addColorStop(.69,"rgba(255,249,212,0)");light.addColorStop(1,"rgba(255,249,212,0)");
 ctx.fillStyle=light;ctx.fillRect(28,28,w-56,h-56);
 // Embossed curves, not additional text or personal details.
 ctx.lineWidth=1.7;
 for(let i=0;i<13;i++){ctx.strokeStyle=i%2===0?"rgba(75,45,9,.15)":"rgba(255,248,219,.30)";ctx.beginPath();ctx.ellipse(1260,672,240+i*23,185+i*17,-.62,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
 rounded(ctx,42,42,w-84,h-84,22);ctx.strokeStyle="rgba(37,24,8,.65)";ctx.lineWidth=2;ctx.stroke();
 rounded(ctx,49,49,w-98,h-98,19);ctx.strokeStyle="rgba(255,249,219,.55)";ctx.lineWidth=1;ctx.stroke();

 // Brand mark, only the requested SPL LEADX brand text.
 rounded(ctx,78,78,72,72,17);ctx.fillStyle="#101010";ctx.fill();
 ctx.strokeStyle="#f1d486";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(114,88);ctx.lineTo(136,100);ctx.lineTo(129,125);ctx.lineTo(114,138);ctx.lineTo(99,125);ctx.lineTo(92,100);ctx.closePath();ctx.stroke();
 ctx.beginPath();ctx.moveTo(102,110);ctx.lineTo(111,119);ctx.lineTo(125,104);ctx.strokeStyle="#f1d486";ctx.lineWidth=3;ctx.lineCap="round";ctx.stroke();
 text(ctx,"SPL LEADX",174,125,{font:"800 38px Arial, sans-serif",color:"#13110c"});

 // Clearly legible verified seal in black and gold.
 rounded(ctx,944,80,235,66,33);ctx.fillStyle="#11110f";ctx.fill();ctx.strokeStyle="#2b2114";ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();ctx.arc(980,113,15,0,Math.PI*2);ctx.fillStyle="#f3d98f";ctx.fill();
 ctx.beginPath();ctx.moveTo(973,113);ctx.lineTo(979,119);ctx.lineTo(988,106);ctx.strokeStyle="#15110b";ctx.lineWidth=3.2;ctx.stroke();
 text(ctx,"VERIFIED",1007,121,{font:"800 22px Arial, sans-serif",color:"#fae5a7"});

 // The personalized artwork includes only name and joined date.
 const layout=nameLayout(ctx,card.name,1080);
 const lineH=layout.size+12;
 let y=368-((layout.lines.length-1)*lineH/2);
 for(const line of layout.lines){text(ctx,line,630,y,{align:"center",font:"700 "+layout.size+"px Georgia, 'Times New Roman', serif",color:"#110d08"});y+=lineH;}
 // Fine understated rule with central diamond foil accent.
 ctx.strokeStyle="rgba(54,35,10,.55)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(350,494);ctx.lineTo(609,494);ctx.moveTo(651,494);ctx.lineTo(910,494);ctx.stroke();
 ctx.beginPath();ctx.moveTo(630,485);ctx.lineTo(639,494);ctx.lineTo(630,503);ctx.lineTo(621,494);ctx.closePath();ctx.fillStyle="#31220e";ctx.fill();
 text(ctx,"JOINED DATE",630,569,{align:"center",font:"700 23px Arial, sans-serif",color:"#372910"});
 text(ctx,formatMemberDate(card.joined_at),630,612,{align:"center",font:"700 38px Arial, sans-serif",color:"#100d06"});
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
