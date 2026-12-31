import Tesseract from "tesseract.js/dist/tesseract.esm.min.js";
import {parsePanText,mergePanSuggestions} from "./panOcrParser.js";

self.onmessage=async ({data:{image,root,compatibility}})=>{
  let worker,ended=false;
  const progress=(phase,percent)=>{if(!ended)self.postMessage({kind:"progress",phase,percent});};
  const fail=()=>{if(!ended){ended=true;self.postMessage({kind:"error"});}};
  try{
    // Missing static files must not be mistaken for the application's HTML fallback.
    // Only same-origin OCR assets are retrieved; nothing from the image goes to a server.
    if(new URL(root).origin!==self.location.origin)throw new Error();
    progress("Preparing scanner",2);
    const manifest=await fetch(root+"manifest.json",{cache:"no-cache",credentials:"same-origin"});
    if(!manifest.ok||(await manifest.json()).version!=="spl-pan-ocr-2")throw new Error();
    let pass=1;
    worker=await Tesseract.createWorker("eng",1,{
      workerPath:root+"worker.min.js",
      corePath:compatibility?root+"core/tesseract-core-lstm.wasm.js":root+"core",
      langPath:root+"lang",workerBlobURL:false,cacheMethod:"none",
      errorHandler:fail,
      logger:msg=>{
        const p=Math.max(0,Math.min(1,msg.progress||0));
        if(msg.status==="loading tesseract core")progress("Loading scanner",5+Math.round(15*p));
        else if(msg.status==="loading language traineddata")progress("Loading English model",20+Math.round(20*p));
        else if(msg.status==="initializing api"||msg.status==="initializing tesseract")progress("Preparing recognition",40+Math.round(10*p));
        else if(msg.status==="recognizing text")progress(pass===1?"Reading PAN card":"Checking unread fields",pass===1?50+Math.round(35*p):85+Math.round(14*p));
      }
    });
    if(ended)return;
    await worker.setParameters({tessedit_pageseg_mode:"11"});
    let result=await worker.recognize(image);
    let details=parsePanText(result.data.text);
    if(!details.name||!details.pan||!details.dob){
      pass=2;
      progress("Checking unread fields",85);
      await worker.setParameters({tessedit_pageseg_mode:"6"});
      result=await worker.recognize(image);
      details=mergePanSuggestions(details,parsePanText(result.data.text));
    }
    if(!ended){ended=true;self.postMessage({kind:"result",details});}
  }catch{fail();}
  finally{await worker?.terminate().catch(()=>{});}
};
