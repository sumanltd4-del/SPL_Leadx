export {PAN_FORMAT,parsePanText,validDate,isAdult} from "./panOcrParser.js";
function makeCanvas(source,width,height,maxEdge){
  if(!width||!height)throw new Error("Invalid image");
  const scale=Math.min(1,maxEdge/Math.max(width,height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)throw new Error("Canvas unavailable");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);
  return canvas;
}
export function jpegFromCanvas(source,width,height){
  const canvas=makeCanvas(source,width,height,1600);
  try{
    let data=canvas.toDataURL("image/jpeg",0.86);
    for(const quality of [0.76,0.66,0.56]){
      if(data.length<690000)break;
      data=canvas.toDataURL("image/jpeg",quality);
    }
    if(!data.startsWith("data:image/jpeg;base64,")||data.length>=690000)throw new Error("Image too large");
    return data;
  }finally{canvas.width=0;canvas.height=0;}
}
async function decodeFile(file){
  if(typeof createImageBitmap==="function"){
    try{const bitmap=await createImageBitmap(file);return {source:bitmap,width:bitmap.width,height:bitmap.height,close:()=>bitmap.close()};}catch{/* Older mobile browser fallback below. */}
  }
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=url;});
    return {source:img,width:img.naturalWidth,height:img.naturalHeight,close:()=>URL.revokeObjectURL(url)};
  }catch(e){URL.revokeObjectURL(url);throw e;}
}
export async function preparePanFile(file){
  const type=String(file?.type||"").toLowerCase();
  const supported=["image/jpeg","image/jpg","image/png","image/webp"].includes(type)||(!type&&/\.(jpe?g|png|webp)$/i.test(file?.name||""));
  if(!file||!supported||file.size>8*1024*1024)throw new Error("Choose JPG, PNG or WebP up to 8 MB.");
  const decoded=await decodeFile(file);
  try{
    const {source,width,height}=decoded;
    if(width<180||height<180||width*height>30_000_000)throw new Error("Image dimensions unsupported");
    const image=jpegFromCanvas(source,width,height);
    // Higher-resolution scan data stays in browser memory; only compressed evidence is submitted.
    const canvas=makeCanvas(source,width,height,2400);
    try{
      const scan=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Image decode failed")),"image/png"));
      return {image,scan};
    }finally{canvas.width=0;canvas.height=0;}
  }finally{decoded.close();}
}
export async function jpegFromFile(file){return (await preparePanFile(file)).image;}

// The controller owns the underlying OCR worker, including initialization.
// Termination/abort works even while its WASM or language model is loading.
export function readPanImage(image,{signal,onProgress=()=>{},compatibility=false,timeoutMs=90000}={}){
  return new Promise((resolve,reject)=>{
    if(signal?.aborted){reject(new DOMException("Scan stopped","AbortError"));return;}
    let worker,timer,finished=false;
    const complete=(error,result)=>{
      if(finished)return;
      finished=true;clearTimeout(timer);signal?.removeEventListener("abort",abort);
      worker?.terminate();
      if(error)reject(error);else resolve(result);
    };
    const abort=()=>complete(new DOMException("Scan stopped","AbortError"));
    try{
      worker=new Worker(new URL("./panOcr.worker.js",import.meta.url),{type:"module"});
      worker.onmessage=event=>{
        const message=event.data;
        if(message.kind==="progress")onProgress(message.phase,message.percent);
        else if(message.kind==="result")complete(null,message.details);
        else if(message.kind==="error")complete(new Error("Scanner unavailable"));
      };
      worker.onerror=()=>complete(new Error("Scanner unavailable"));
      worker.onmessageerror=()=>complete(new Error("Scanner response could not be read"));
      signal?.addEventListener("abort",abort,{once:true});
      timer=setTimeout(()=>complete(new Error("Scanner timed out")),timeoutMs);
      worker.postMessage({image,root:new URL("/ocr/",window.location.origin).href,compatibility});
    }catch{complete(new Error("Scanner unavailable"));}
  });
}
