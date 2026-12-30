// OCR suggestions only. Never upload OCR text, date of birth or full PAN as structured fields.
export const PAN_FORMAT = /^[A-Z]{3}P[A-Z][0-9]{4}[A-Z]$/;
export function parsePanText(value) {
  const text = String(value || "").replace(/\r/g,"");
  const lines = text.split("\n").map(s=>s.trim()).filter(Boolean);
  const pan = text.toUpperCase().match(/\b[A-Z]{3}\s*P\s*[A-Z]\s*[0-9]{4}\s*[A-Z]\b/)?.[0]?.replace(/\s/g,"") || "";
  const date = text.match(/\b(\d{2})[./-](\d{2})[./-](\d{4})\b/);
  const dob = date ? date[3]+"-"+date[2]+"-"+date[1] : "";
  const eligible = line => /^[A-Z][A-Z .'-]{2,119}$/i.test(line) && !/income tax|government|govt\b|india|permanent|account|father|signature|date of birth|department|name|pan card|male|female/i.test(line);
  let name = "";
  for(let i=0;i<lines.length;i++){
    if(/^name\s*[:.-]?\s*$/i.test(lines[i]) && eligible(lines[i+1]||"")) {name=lines[i+1];break;}
    const inline=lines[i].match(/^name\s*[:.-]\s*(.+)$/i);
    if(inline && eligible(inline[1])) {name=inline[1].trim();break;}
  }
  if(!name){
    const father = lines.findIndex(l=>/father.?s?\s*name/i.test(l));
    if(father>0 && eligible(lines[father-1])) name=lines[father-1];
  }
  return {name,pan,dob:validDate(dob)?dob:""};
}
export function validDate(value) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const d=new Date(value+"T00:00:00Z");
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0,10)===value && d.getUTCFullYear()>=1900;
}
export function isAdult(value, now = new Date()) {
  if(!validDate(value))return false;
  const birthday = new Date(value+"T00:00:00Z");
  const cutoff = new Date(Date.UTC(now.getFullYear()-18,now.getMonth(),now.getDate()));
  return birthday<=cutoff;
}
export function jpegFromCanvas(source,width,height) {
  if(!width||!height)throw new Error("Invalid image");
  const canvas = document.createElement("canvas");
  const scale = Math.min(1,1600/Math.max(width,height));
  canvas.width=Math.round(width*scale); canvas.height=Math.round(height*scale);
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)throw new Error("Canvas unavailable");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);
  let data=canvas.toDataURL("image/jpeg",0.86);
  for(const quality of [0.76,0.66,0.56]) {
    if(data.length<690000)break;
    data=canvas.toDataURL("image/jpeg",quality);
  }
  canvas.width=0;canvas.height=0;
  if(!data.startsWith("data:image/jpeg;base64,")||data.length>=690000)throw new Error("Image too large");
  return data;
}
export async function jpegFromFile(file) {
  if(!file || !["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw new Error("Choose JPG, PNG or WebP up to 8 MB.");
  const bitmap=await createImageBitmap(file);
  try{
    if(bitmap.width<320||bitmap.height<180||bitmap.width*bitmap.height>30_000_000)throw new Error("Image dimensions unsupported");
    return jpegFromCanvas(bitmap,bitmap.width,bitmap.height);
  }finally{bitmap.close();}
}
export async function readPanImage(data, onProgress, registerWorker) {
  const {createWorker}=await import("tesseract.js");
  const root=new URL("/ocr/",window.location.origin).href;
  const worker=await createWorker("eng",1,{
    workerPath:root+"worker.min.js",corePath:root+"core",langPath:root+"lang",
    workerBlobURL:false,cacheMethod:"none",logger:msg=>{if(msg.status==="recognizing text")onProgress(Math.round(msg.progress*100));},
  });
  try {
    if(!registerWorker(worker)) return null;
    const {data:result}=await worker.recognize(data);
    return parsePanText(result.text);
  }finally{await worker.terminate().catch(()=>{});}
}
