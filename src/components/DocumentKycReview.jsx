import {useEffect,useRef,useState} from "react";
import {BadgeCheck, CheckCircle2, ChevronLeft, ChevronRight, Eye, LockKeyhole, RefreshCw, ShieldCheck, X, CircleAlert} from "lucide-react";
import {supabase} from "../lib/supabase";
import AccessMfaGate from "./AccessMfaGate";
import { documentReviewError, matchesSubmittedDocument } from "../utils/accountAccess";

const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold disabled:opacity-40 focus-visible:outline focus-visible:outline-sky-300";
const primary=button+" !border-emerald-300/30 !bg-emerald-300 !text-slate-950";
const field="mt-1 w-full rounded-xl border border-white/15 bg-slate-950/60 p-3 text-sm";
const fmt=v=>v?new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})+" IST":"—";
const filters=["pending","approved","rejected","expired","withdrawn","all"];
const label={pending:"Awaiting review",approved:"Approved",rejected:"Rejected",expired:"Expired",withdrawn:"Withdrawn",all:"All"};
const reasons={unclear:"Unclear images",mismatch:"Details or selfie do not match",ineligible:"Eligibility not confirmed",other:"Other review issue"};
const checks=[
  ["mfa_enrolled","Verified owner authenticator"],["encryption_key","Evidence encryption configured"],
  ["retention_scheduled","Retention job scheduled (5 min)"],["retention_recent_success","Recent scheduled deletion run"],
  ["retention_heartbeat","Cleanup heartbeat current"],["logging_safe","Sensitive logging checks passed"],
];
const base64Image=v=>"data:image/jpeg;base64,"+String(v||"").replace(/\s/g,"");

export default function DocumentKycReview(){
  const [access,setAccess]=useState(null),[filter,setFilter]=useState("pending"),[page,setPage]=useState(0);
  const [health,setHealth]=useState(null);
  const [queue,setQueue]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
  const [error,setError]=useState(""),[notice,setNotice]=useState(""),[evidence,setEvidence]=useState(null);
  const [name,setName]=useState(""),[tail,setTail]=useState(""),[attest,setAttest]=useState(false),[reason,setReason]=useState("");
  const live=useRef(true),seq=useRef(0),listSeq=useRef(0),locked=useRef(false),closeTimer=useRef(null);
  function close(){
    seq.current++;clearTimeout(closeTimer.current);setEvidence(null);setName("");setTail("");setAttest(false);setReason("");
  }
  async function checkAccess(){
    try{
      const {data,error}=await supabase.rpc("spl_access_context");
      if(error||!data)throw new Error();
      if(live.current)setAccess(data);
      return data;
    }catch{if(live.current)setAccess({role:"none",error:true});return null;}
  }
  useEffect(()=>{
    live.current=true;checkAccess();
    function hide(){if(document.hidden)close();}
    document.addEventListener("visibilitychange",hide);
    const {data}=supabase.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"||event==="USER_UPDATED"||event==="SIGNED_IN"||event==="TOKEN_REFRESHED"){close();listSeq.current++;setAccess(null);setQueue(null);setHealth(null);setTimeout(()=>{if(live.current)checkAccess();},0);}});
    return()=>{live.current=false;seq.current++;listSeq.current++;clearTimeout(closeTimer.current);document.removeEventListener("visibilitychange",hide);data?.subscription?.unsubscribe();};
  },[]);
  async function list(){
    if(access?.role!=="super_admin"||!access?.mfa||!access?.session_valid)return;
    const id=++listSeq.current;setLoading(true);setError("");
    try{
      const [{data,error},healthResult]=await Promise.all([supabase.rpc("spl_document_review",{p_action:"list",p_filter:filter,p_offset:page*20}),supabase.rpc("spl_document_health")]);
      if(error||!Array.isArray(data?.cases))throw new Error();
      if(live.current&&listSeq.current===id){setQueue(data);setHealth(!healthResult.error&&healthResult.data?.checks?healthResult.data:null);}
    }catch{if(live.current&&listSeq.current===id){setQueue(null);setHealth(null);setError("Could not load the protected queue. Confirm your MFA session or retry.");}}
    finally{if(live.current&&listSeq.current===id)setLoading(false);}
  }
  useEffect(()=>{close();list();},[access?.role,access?.mfa,access?.session_valid,filter,page]);
  async function act(action,row){
    if(locked.current||(action==="enable"&&!health?.can_enable))return;
    if(row?.own_request){setError("Your own KYC requires an independent reviewer. Self-approval is not allowed.");return;}
    if(action==="approve"&&(!attest||!matchesSubmittedDocument(row,name,tail))){setError("Transcribe the exact submitted name and PAN ending before approval. If OCR was incorrect, reject as a mismatch and ask the member to resubmit.");return;}
    if(["approve","reject","enable","disable"].includes(action)&&!window.confirm(action==="approve"?"Approve this manual document review and update the member profile name?":action==="reject"?"Reject this request and immediately revoke full image access?":action==="enable"?"Open document collection for signed-in members? The retention and MFA checks must pass.":"Pause new document submissions? Existing cases remain reviewable."))return;
    const id=++seq.current;
    locked.current=true;setBusy(true);setError("");setNotice("");
    try{
      const params={p_action:action,p_filter:filter,p_offset:page*20};
      if(row)params.p_case_id=row.id;
      if(action==="approve")Object.assign(params,{p_name:name.trim(),p_tail:tail,p_attest:attest});
      if(action==="reject")params.p_reason=reason;
      const {data,error}=await supabase.rpc("spl_document_review",params);
      if(error||!data)throw error||new Error();
      if(!live.current||seq.current!==id)return;
      if(action==="open"){
        if(document.hidden||!data.case||!data.pan||!data.selfie)throw new Error();
        setEvidence({info:data.case,pan:base64Image(data.pan),selfie:base64Image(data.selfie)});
        setName("");setTail("");setReason("");setAttest(false);
        clearTimeout(closeTimer.current);closeTimer.current=setTimeout(close,10*60*1000);
      }else{
        if(!Array.isArray(data.cases))throw new Error();
        close();setQueue(data);list();setNotice(action==="approve"?"Manual review approved; profile name updated.":action==="reject"?"Request rejected; images are no longer reviewable.":action==="enable"?"Document collection enabled.":"New submissions paused.");
      }
    }catch(err){if(live.current&&seq.current===id){if(action!=="open")close();setError(documentReviewError(action,err));}}
    finally{locked.current=false;if(live.current)setBusy(false);}
  }
  if(!access)return <section className="rounded-3xl border border-white/10 bg-[#0b1c30] p-5 text-sm text-slate-300">Checking document reviewer access…</section>;
  if(access.role!=="super_admin"||!access.session_valid)return <section className="rounded-3xl border border-white/10 bg-[#0b1c30] p-5"><h2 className="flex items-center gap-2 font-bold"><LockKeyhole size={18}/>Protected document review</h2><p className="mt-2 text-sm text-slate-300">Only an active Super Admin session can access this document workspace.</p><button className={button+" mt-3"} onClick={checkAccess}>Check access</button></section>;
  if(!access.mfa)return <AccessMfaGate onVerified={checkAccess}/>;
  const rows=queue?.cases?.slice(0,20)||[];
  return <section className="space-y-5 rounded-3xl border border-sky-300/20 bg-gradient-to-br from-[#0f2b43] via-[#0b1e32] to-[#071323] p-4 sm:p-6 text-slate-100">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sky-300/10 text-sky-200"><ShieldCheck size={26}/></div><div><h2 className="text-xl font-extrabold">Secure document review</h2><p className="mt-1 text-xs leading-5 text-slate-300">Super Admin · MFA protected · evidence access audited</p></div></div>
      <button className={button} disabled={busy||loading} onClick={()=>{close();list();}}><RefreshCw size={15} className={loading?"animate-spin":""}/>Refresh</button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs text-slate-400">Secure collection</p><p className={"mt-1 font-bold "+(queue?.ready?"text-emerald-200":"text-amber-200")}>{loading||!queue?"Checking…":queue.ready?"Accepting requests":queue.enabled?"Paused by readiness checks":"Disabled"}</p><button type="button" className={button+" mt-3"} disabled={busy||loading||!queue||(!queue.enabled&&(!health?.can_enable||health.retained_cases>=health.capacity))} onClick={()=>act(queue?.enabled?"disable":"enable")}>{queue?.enabled?"Pause submissions":"Enable document collection"}</button></div>
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs text-slate-400">Last retention sweep</p><p className="mt-1 font-bold">{fmt(queue?.last_sweep)}</p><p className="mt-2 text-xs leading-5 text-slate-400">Pending cases expire after 7 days. Reviewed images are scheduled for deletion after 30 days.</p></div>
    </div>
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="font-bold">Collection readiness</h3><p className="mt-1 text-xs text-slate-400">Uploads automatically pause if a required check fails.</p></div>
        <span className={"rounded-full border px-3 py-1 text-xs font-bold "+(health?.can_enable?"border-emerald-300/20 bg-emerald-300/10 text-emerald-200":"border-amber-300/20 bg-amber-300/10 text-amber-200")}>{health?.can_enable?"Checks passed":health?"Checks pending":"Status unavailable"}</span>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {checks.map(([key,label])=>{const ok=health?.checks?.[key]===true;return <div key={key} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium text-slate-200">{ok?<CheckCircle2 size={16} className="shrink-0 text-emerald-300"/>:<CircleAlert size={16} className="shrink-0 text-amber-300"/>}<span>{label}</span><span className={"ml-auto shrink-0 "+(ok?"text-emerald-200":"text-amber-200")}>{ok?"Passed":health?"Pending":"—"}</span></div>;})}
      </div>
      <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2"><div><p className="text-xs text-slate-400">Latest successful scheduled run</p><p className="mt-1 text-sm font-bold">{fmt(health?.checks?.last_cron_success)}</p></div><div><p className="text-xs text-slate-400">Retained evidence capacity</p><p className="mt-1 text-sm font-bold">{health?health.retained_cases+" / "+health.capacity+" requests":"—"}</p>{health&&<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Document evidence capacity" aria-valuemin={0} aria-valuemax={health.capacity} aria-valuenow={health.retained_cases}><div className="h-full rounded-full bg-sky-300" style={{width:Math.min(100,100*health.retained_cases/health.capacity)+"%"}}/></div>}</div></div>
    </div>
    <p className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100">Manual review does not validate PAN with the government or establish biometric liveness. Never download, screenshot or share member images. You cannot review your own request.</p>
    <div className="flex flex-wrap gap-2">{filters.map(f=><button type="button" key={f} aria-pressed={filter===f} className={button+(f===filter?" !border-sky-300/40 !bg-sky-300/15":"")} disabled={busy} onClick={()=>{close();setPage(0);setFilter(f);}}>{label[f]}</button>)}</div>
    {error&&<p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-200">{error}</p>}
    {notice&&<p role="status" className="rounded-xl bg-emerald-300/10 p-3 text-sm text-emerald-200">{notice}</p>}
    {evidence&&<section aria-label="Pending evidence review" className="space-y-4 rounded-2xl border border-sky-300/30 bg-slate-950/75 p-4">
      <div className="flex justify-between gap-2"><div><h3 className="font-bold">Private evidence preview</h3><p className="text-xs text-slate-400">Automatically closes after 10 minutes or when you hide this tab.</p></div><button type="button" className={button} onClick={close} disabled={busy}><X size={17}/>Close</button></div>
      <div className="grid gap-3 lg:grid-cols-2">{[[evidence.pan,"PAN card"],[evidence.selfie,"Camera selfie"]].map(([src,title])=><div key={title} className="rounded-xl border border-white/10 bg-black/30 p-3"><p className="mb-2 text-xs font-bold text-slate-300">{title}</p><img src={src} alt={title+" submitted for manual review"} className="max-h-[420px] w-full object-contain" draggable={false} onContextMenu={e=>e.preventDefault()}/></div>)}</div>
      <p className="text-sm text-slate-300">Review legibility, printed name, PAN and date of birth (18+); compare the face visible on the card with the camera selfie. Verify visually, not from the OCR suggestion.</p>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-300">Transcribe exact printed name<input className={field} value={name} maxLength={120} autoComplete="off" onChange={e=>setName(e.target.value)}/></label><label className="text-xs font-bold text-slate-300">Transcribe last 4 PAN characters<input className={field+" font-mono uppercase"} value={tail} maxLength={4} autoComplete="off" onChange={e=>setTail(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""))}/></label></div>
      <label className="flex gap-3 text-sm text-slate-300"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-emerald-400" checked={attest} onChange={e=>setAttest(e.target.checked)}/>I personally reviewed both images, the printed details match, and the member appears eligible (18+). I understand this is a manual review.</label>
      <div className="space-y-2"><p className="text-xs text-slate-300">Submitted details: {evidence.info.name} · {evidence.info.pan_mask}. Compare the printed document yourself, not just the submitted suggestions.</p>
      {name.trim()&&tail.length===4&&!matchesSubmittedDocument(evidence.info,name,tail)&&<p role="status" className="text-sm text-amber-200">The transcribed name or PAN ending differs from the submission. If the submitted details are wrong, reject as a mismatch and allow correction.</p>}
      <button type="button" className={primary} disabled={busy||!attest||!matchesSubmittedDocument(evidence.info,name,tail)} onClick={()=>act("approve",evidence.info)}><BadgeCheck size={18}/>Approve & update name</button></div>
      <div className="flex flex-wrap items-end gap-3 border-t border-white/10 pt-4"><label className="min-w-[200px] flex-1 text-xs font-bold text-slate-300">Rejection reason<select className={field} value={reason} onChange={e=>setReason(e.target.value)}><option value="">Choose reason</option>{Object.entries(reasons).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><button type="button" className={button+" !text-rose-200"} disabled={busy||!reason} onClick={()=>act("reject",evidence.info)}>Reject request</button></div>
    </section>}
    <div className="space-y-3">
      {loading?<p role="status" className="py-6 text-center text-sm text-slate-400">Loading protected queue…</p>:queue&&!rows.length?<p className="py-6 text-center text-sm text-slate-400">No matching document requests.</p>:rows.map(c=><article key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="min-w-0"><p className="text-sm font-bold break-words">{c.name}</p><p className="mt-1 text-xs font-mono tracking-wide text-slate-300">{c.pan_mask}</p><p className="mt-1 text-xs text-slate-400">{label[c.status]} · {fmt(c.created_at)} · Ref {c.id.slice(0,8).toUpperCase()}</p></div>
        {c.status==="pending"?(c.own_request?<span className="inline-flex items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-xs font-bold text-amber-100"><LockKeyhole size={15}/>Own request · independent review required</span>:<button type="button" disabled={busy||Boolean(evidence)} className={button} onClick={()=>act("open",c)}><Eye size={16}/>Review images</button>):<span className="inline-flex gap-1 rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-300"><LockKeyhole size={14}/>Full images hidden</span>}
      </article>)}
    </div>
    <div className="flex justify-between"><button type="button" disabled={page===0||busy||loading} className={button} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={16}/>Previous</button><span className="self-center text-xs text-slate-400">Page {page+1}</span><button type="button" disabled={(queue?.cases?.length||0)<=20||busy||loading} className={button} onClick={()=>setPage(p=>p+1)}>Next<ChevronRight size={16}/></button></div>
  </section>;
}
