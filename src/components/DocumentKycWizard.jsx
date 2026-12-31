import {useEffect,useRef,useState} from "react";
import {BadgeCheck, Camera, CheckCircle2, ChevronRight, CreditCard, ImageUp, LockKeyhole, RefreshCw, ScanLine, ShieldCheck, Timer, X} from "lucide-react";
import {supabase} from "../lib/supabase";
import MaskedPanCard from "./MaskedPanCard";
import {Link} from "react-router-dom";
import {isAdult,jpegFromCanvas,preparePanFile,PAN_FORMAT,readPanImage} from "../utils/documentKyc";

const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 disabled:opacity-40";
const primary=button+" bg-emerald-300 text-slate-950";
const secondary=button+" border border-white/15 bg-white/5 text-slate-100";
const field="mt-1 w-full rounded-xl border border-white/15 bg-slate-950/50 px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-300/70";
const dates=v=>v?new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})+" IST":"—";
const reasonLabels={unclear:"Images were not clear.",mismatch:"Details did not match the document or selfie.",ineligible:"Eligibility could not be confirmed.",other:"Review could not be completed."};
const statusLabels={pending:"Awaiting manual review",approved:"Document approved",rejected:"Resubmission required",withdrawn:"Request withdrawn",expired:"Request expired"};

export default function DocumentKycWizard({userId}) {
  const [status,setStatus]=useState(null),[error,setError]=useState(""),[loading,setLoading]=useState(true);
  const [step,setStep]=useState(0),[panImage,setPanImage]=useState(""),[selfie,setSelfie]=useState("");
  const [name,setName]=useState(""),[pan,setPan]=useState(""),[dob,setDob]=useState(""),[consent,setConsent]=useState(false);
  const [scanHint,setScanHint]=useState("");
  const [scan,setScan]=useState(null),[camera,setCamera]=useState(false),[busy,setBusy]=useState(false);
  const live=useRef(true),scanAbort=useRef(null),scanInput=useRef(null),serial=useRef(0),stream=useRef(null),video=useRef(null),request=useRef(null),lock=useRef(false);
  const file=useRef(null);
  const stopCamera=()=>{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current)video.current.srcObject=null;};
  function stopScan(){serial.current++;scanAbort.current?.abort();scanAbort.current=null;}
  function clearDraft(){stopCamera();stopScan();scanInput.current=null;setScanHint("");setCamera(false);setPanImage("");setSelfie("");setName("");setPan("");setDob("");setScan(null);setConsent(false);setStep(0);request.current=null;if(file.current)file.current.value="";}
  async function refresh() {
    if(!userId||!supabase)return;
    setLoading(true);setError("");
    try{
      const {data,error}=await supabase.rpc("spl_document_self",{p_action:"status"});
      if(error||!data||data.user_id!==userId)throw new Error();
      if(live.current){setStatus(data);if(!data.ready||["pending","approved"].includes(data.case?.status))clearDraft();}
    }catch{if(live.current){setStatus(null);clearDraft();setError("Document service is unavailable. Refresh to check again.");}}
    finally{if(live.current)setLoading(false);}
  }
  useEffect(()=>{live.current=true;refresh();return()=>{live.current=false;stopCamera();stopScan();};},[userId]);
  useEffect(()=>{if(camera&&video.current&&stream.current){video.current.srcObject=stream.current;video.current.play().catch(()=>{});}},[camera]);
  async function runScan(image,id,compatibility=false){
    const controller=new AbortController();
    scanAbort.current=controller;setScan({phase:"Preparing scanner",percent:0});setScanHint("");
    try{
      const extracted=await readPanImage(image,{signal:controller.signal,compatibility,onProgress:(phase,percent)=>{
        if(live.current&&id===serial.current)setScan({phase,percent});
      }});
      if(live.current&&id===serial.current&&extracted){
        setName(current=>extracted.name||current);setPan(current=>extracted.pan||current);setDob(current=>extracted.dob||current);
        const detected=["name","pan","dob"].filter(key=>extracted[key]).length;
        setScanHint(detected===3?"All 3 fields auto-filled. Match them with the printed card.":detected?"Auto-filled "+detected+" of 3 fields. Check them and complete any missing details.":"No reliable text found. Try a clearer, well-lit image or enter the details yourself.");
      }
    }catch(e){
      if(live.current&&id===serial.current&&e?.name!=="AbortError"){
        setScanHint("Scanner could not finish. Tap Scan again to use compatibility mode, or enter the details manually.");
      }
    }finally{
      if(live.current&&id===serial.current){scanAbort.current=null;setScan(null);}
    }
  }
  async function choose(event){
    const chosen=event.target.files?.[0];event.target.value="";
    if(!chosen||busy||!status?.ready)return;
    stopScan();const id=serial.current;scanInput.current=null;
    setError("");setScanHint("");setScan({phase:"Preparing image",percent:0});setName("");setPan("");setDob("");setPanImage("");setConsent(false);request.current=null;
    try{
      const prepared=await preparePanFile(chosen);
      if(!live.current||id!==serial.current)return;
      setPanImage(prepared.image);scanInput.current=prepared.scan;
      await runScan(prepared.scan,id);
    }catch{
      if(live.current&&id===serial.current){setError("Could not read this image. Choose a clear JPG, PNG or WebP up to 8 MB.");setScan(null);}
    }
  }
  function retryScan(){
    if(!scanInput.current||scan!==null||busy)return;
    stopScan();setError("");request.current=null;runScan(scanInput.current,serial.current,true);
  }
  function cancelScan(){stopScan();setScan(null);setScanHint("Scan stopped. Scan again or fill the fields manually.");}
  async function startCamera(){
    if(!status?.ready||busy||camera)return;
    setError("");setBusy(true);
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error();
      const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:960}},audio:false});
      if(!live.current){s.getTracks().forEach(t=>t.stop());return;}
      stream.current=s;setCamera(true);setSelfie("");request.current=null;
    }catch{if(live.current)setError("Camera unavailable. Allow camera access and use a supported browser.");}
    finally{if(live.current)setBusy(false);}
  }
  function capture(){
    try{
      const v=video.current;if(!v||v.readyState<2)throw new Error();
      setSelfie(jpegFromCanvas(v,v.videoWidth,v.videoHeight));stopCamera();setCamera(false);setError("");setConsent(false);
    }catch{setError("Camera is not ready. Try again.");}
  }
  const valid=Boolean(panImage&&name.trim().length>=2&&name.trim().length<=120&&PAN_FORMAT.test(pan)&&isAdult(dob));
  async function submit(){
    if(lock.current||!status?.ready||!valid||!selfie||!consent)return;
    lock.current=true;setBusy(true);setError("");
    try{
      request.current ||= crypto.randomUUID();
      const {data,error}=await supabase.rpc("spl_document_self",{
        p_action:"submit",p_case_id:request.current,p_name:name.trim(),p_tail:pan.slice(-4),
        p_pan:panImage.split(",")[1],p_selfie:selfie.split(",")[1],p_consent:"manual-pan-v1",
      });
      if(error||data?.user_id!==userId||data?.case?.status!=="pending")throw new Error();
      if(live.current){setStatus(data);clearDraft();}
    }catch{if(live.current)setError("Submission could not be confirmed. Refresh status before retrying. Your draft stays on this screen until you leave.");}
    finally{lock.current=false;if(live.current)setBusy(false);}
  }
  async function remove(action){
    if(lock.current||!status?.case?.id||!window.confirm(action==="withdraw"?"Withdraw this request and delete both images now?":"Delete the retained images now? The review record will remain."))return;
    lock.current=true;setBusy(true);setError("");
    try{
      const {data,error}=await supabase.rpc("spl_document_self",{p_action:action,p_case_id:status.case.id});
      if(error||!data||data.user_id!==userId)throw new Error();
      if(live.current)setStatus(data);
    }catch{if(live.current)setError("Action not confirmed. Refresh to check.");}
    finally{lock.current=false;if(live.current)setBusy(false);}
  }
  const c=status?.case;
  const canStart=status?.ready&&!["pending","approved"].includes(c?.status);
  return <section className="overflow-hidden rounded-3xl border border-emerald-300/20 bg-gradient-to-br from-[#102d32] via-[#0b2131] to-[#071422] text-slate-100 shadow-xl">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
      <div className="flex min-w-0 gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-300/10 text-emerald-200 ring-1 ring-emerald-300/20"><ShieldCheck size={27}/></div>
        <div><h2 className="text-xl font-extrabold tracking-tight">Document KYC</h2><p className="mt-1 text-xs leading-5 text-slate-300">PAN document and camera selfie · reviewed by SPL LEADX</p></div></div>
      <button type="button" className={secondary} onClick={refresh} disabled={busy||loading}><RefreshCw size={15} className={loading?"animate-spin":""}/>Refresh</button>
    </div>
    <div className="space-y-5 p-5 sm:p-6">
      {loading&&<p role="status" className="text-sm text-slate-300">Checking secure service…</p>}
      {error&&<p role="alert" className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100">{error}</p>}
      {c&&<div className="space-y-4 rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="flex items-center gap-2 text-sm font-bold">{c.status==="approved"?<BadgeCheck className="text-emerald-300"/>:<Timer className="text-amber-300"/>}{statusLabels[c.status]||"Review status"}</div>
        <div className="grid gap-3 sm:grid-cols-2"><div><p className="text-xs text-slate-400">Name submitted</p><p className="break-words font-bold">{c.name}</p></div><div><p className="text-xs text-slate-400">Submitted</p><p className="text-sm">{dates(c.created_at)}</p></div><div><p className="text-xs text-slate-400">{c.status==="pending"?"Review deadline":"Review date"}</p><p className="text-sm">{dates(c.status==="pending"?c.expires_at:c.reviewed_at)}</p></div></div>
        <MaskedPanCard mask={c.pan_mask} status={c.status} name={c.name} reviewedAt={c.reviewed_at}/>
        {c.status==="approved"&&<p className="text-sm text-emerald-200">{c.name_current?"Your profile name has been confirmed by manual document review.":"Your current profile name differs from the approved name. Contact support for correction."} This is not government PAN validation or biometric verification.</p>}
        {c.status==="approved"&&<Link to="/app/profile/partner-card" className={secondary}>My Partner Card <ChevronRight size={15}/></Link>}
        {c.reason&&<p className="text-sm text-amber-200">{reasonLabels[c.reason]}</p>}
        <p className="text-xs text-slate-400">Full images are available to the authorized reviewer only while the request is pending. {c.evidence_retained&&c.delete_after?"Scheduled deletion: "+dates(c.delete_after)+".":"No full PAN or DOB shown here."}</p>
        {c.status==="pending"&&<button type="button" className={secondary} disabled={busy} onClick={()=>remove("withdraw")}>Withdraw request</button>}
        {c.status!=="pending"&&c.evidence_retained&&<button type="button" className={secondary} disabled={busy} onClick={()=>remove("erase")}>Delete retained images now</button>}
      </div>}
      {!loading&&!status?.ready&&!["approved","pending"].includes(c?.status)&&<div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4"><p className="flex items-center gap-2 font-bold text-amber-200"><LockKeyhole size={18}/>Secure document collection is not open yet</p><p className="mt-2 text-sm leading-6 text-slate-300">The authorized reviewer must activate the protected workflow. No document or selfie can be submitted until then.</p></div>}
      {canStart&&!loading&&<>
        <div className="grid grid-cols-3 gap-2">{[[CreditCard,"PAN card"],[Camera,"Camera selfie"],[ShieldCheck,"Confirm"]].map(([Icon,label],i)=><div key={label} className={"rounded-xl border p-3 "+(step===i?"border-emerald-300/40 bg-emerald-300/10":step>i?"border-emerald-300/15 bg-emerald-300/5":"border-white/10 bg-white/5")}><Icon size={19} className={step>=i?"text-emerald-200":"text-slate-400"}/><p className="mt-2 text-xs font-bold">{label}</p></div>)}</div>
        {step===0&&<div className="space-y-4"><p className="text-sm leading-6 text-slate-300">Upload a clear image of your PAN card. Name, PAN number and DOB will be auto-filled when detected; check each field before continuing.</p>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-300/30 bg-black/20 p-5 text-center"><ImageUp size={26} className="text-emerald-200"/><span className="font-bold">{panImage?"Replace PAN image":"Choose PAN card image"}</span><span className="text-xs text-slate-400">JPG, PNG or WebP · up to 8 MB</span><input ref={file} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={choose} className="sr-only" disabled={busy}/></label>
          {panImage&&<img src={panImage} alt="Private PAN image preview" className="mx-auto max-h-56 max-w-full rounded-xl object-contain"/>}
          {scan!==null&&<div role="status" className="space-y-2 rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-3 text-sm text-emerald-200"><div className="flex items-center gap-2"><ScanLine size={17} className="shrink-0"/><span className="flex-1">{scan.phase}…</span><span className="tabular-nums">{scan.percent}%</span><button type="button" className="ml-2 text-xs underline" onClick={cancelScan}>Stop</button></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-300 transition-all" style={{width:Math.max(2,scan.percent)+"%"}}/></div></div>}
          {scan===null&&panImage&&<div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-white/10 bg-white/5 p-3"><p role="status" className="max-w-sm text-xs leading-5 text-slate-300">{scanHint||"Check your details against the PAN card."}</p><button type="button" className="flex items-center gap-1 text-xs font-bold text-emerald-200 underline" onClick={retryScan}><RefreshCw size={14}/>Scan again</button></div>}
          <label className="block text-xs font-bold text-slate-300">Name exactly as printed<input className={field} value={name} maxLength={120} onChange={e=>{setName(e.target.value);request.current=null;}} autoComplete="off" disabled={scan!==null}/></label>
          <label className="block text-xs font-bold text-slate-300">PAN number<input className={field+" font-mono uppercase"} value={pan} maxLength={10} onChange={e=>{setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""));request.current=null;}} autoComplete="off" spellCheck={false} disabled={scan!==null}/></label>
          <label className="block text-xs font-bold text-slate-300">Date of birth (18+)<input className={field} type="date" value={dob} onChange={e=>{setDob(e.target.value);request.current=null;}} disabled={scan!==null}/></label>
          <p className="text-xs leading-5 text-slate-400">Confirm any auto-filled suggestions against your card. Full PAN and DOB fields remain on this device; the image itself contains those details.</p>
          <button type="button" className={primary+" w-full"} disabled={!valid||scan!==null} onClick={()=>{setError("");setStep(1);}}>Continue to camera <ChevronRight size={17}/></button>
        </div>}
        {step===1&&<div className="space-y-4"><p className="text-sm leading-6 text-slate-300">Use your front camera in bright light. Remove face coverings and keep your face centered. This is a camera capture, not automated liveness detection.</p>
          <div className="grid min-h-48 place-items-center overflow-hidden rounded-2xl border border-white/10 bg-black/30">{camera?<video ref={video} autoPlay muted playsInline className="max-h-64 w-full object-contain"/>:selfie?<img src={selfie} alt="Private selfie preview" className="max-h-64 w-full object-contain"/>:<Camera size={44} className="text-slate-500"/>}</div>
          {camera?<div className="grid grid-cols-2 gap-2"><button type="button" className={secondary} onClick={()=>{stopCamera();setCamera(false);}}>Stop camera</button><button type="button" className={primary} onClick={capture}><Camera size={17}/>Capture</button></div>:<button type="button" className={secondary+" w-full"} disabled={busy} onClick={startCamera}>{selfie?"Retake selfie":"Start camera"}</button>}
          <div className="grid grid-cols-2 gap-2"><button type="button" className={secondary} disabled={busy} onClick={()=>{stopCamera();setCamera(false);setStep(0);}}>Back</button><button type="button" className={primary} disabled={!selfie||camera||busy} onClick={()=>{setStep(2);setError("");}}>Review <ChevronRight size={16}/></button></div>
        </div>}
        {step===2&&<div className="space-y-4"><div className="space-y-2 rounded-2xl bg-black/20 p-4"><p className="text-sm text-slate-300">Confirm your details</p><p className="break-words text-lg font-bold">{name}</p><p className="font-mono tracking-widest">{'••••••'+pan.slice(-4)}</p><p className="flex items-center gap-2 text-sm text-emerald-200"><CheckCircle2 size={17}/>PAN image and camera selfie attached</p></div>
          <label className="flex items-start gap-3 rounded-xl border border-white/10 p-4 text-sm leading-6 text-slate-300"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-emerald-400" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I am 18 or older, this is my own PAN and selfie, and I consent to manual identity review and the profile name update if approved. Images are encrypted, accessible to the authorized reviewer only while pending, and scheduled for deletion within 30 days of review or after 7 days without review. Review records and masked details remain. Backups may retain encrypted copies for their configured retention period.</label>
          <div className="grid grid-cols-2 gap-2"><button type="button" className={secondary} disabled={busy} onClick={()=>setStep(1)}>Back</button><button type="button" className={primary} disabled={!consent||!valid||!selfie||busy} onClick={submit}>{busy?"Submitting…":"Submit for review"}</button></div>
        </div>}
        <button type="button" className="inline-flex items-center gap-1 text-xs text-slate-400 underline" disabled={busy} onClick={clearDraft}><X size={14}/>Discard draft</button>
      </>}
      <p className="flex items-start gap-2 text-xs leading-5 text-slate-400"><LockKeyhole size={15} className="mt-0.5 shrink-0 text-emerald-200"/>Manual review is separate from payment eligibility and government PAN or face verification. Never send PAN through chat or support tickets.</p>
    </div>
  </section>;
}
