import { useEffect,useRef,useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck,ArrowLeft,ArrowRight,RefreshCw,LockKeyhole,BriefcaseBusiness,ClipboardList,Headset,Wallet,Users,FileCheck2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useStaffAccess } from "../../hooks/useStaffAccess";
import AccessMfaGate from "../../components/AccessMfaGate";
import AccessSessionGate from "../../components/AccessSessionGate";
import { permissions,formatTime } from "../../components/StaffPermissionCatalog";
const icons={campaigns:BriefcaseBusiness,leads:ClipboardList,support:Headset,finance:Wallet,members:Users,kyc:FileCheck2};
const btn="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold disabled:opacity-40";
const panel="rounded-3xl border border-white/10 bg-[#0a1728] p-4 sm:p-6";
export default function StaffWorkspacePage(){
  const {access,error,refresh}=useStaffAccess({monitor:true});
  const allowed=access?.role==="staff"||access?.role==="super_admin";
  return <main className="min-h-screen bg-[#050d1a] text-slate-100 p-4 sm:p-8"><div className="mx-auto max-w-6xl space-y-5"><header className="flex items-center justify-between gap-3"><Link to="/app" className={btn}><ArrowLeft size={16}/>Partner dashboard</Link>{access?.role==="super_admin"&&<Link className={btn} to="/admin/access">Access control</Link>}</header>
    <div className="rounded-3xl border border-sky-300/20 bg-gradient-to-br from-[#153149] via-[#0e2136] to-[#071422] p-5 sm:p-7"><div className="flex items-center gap-3"><span className="rounded-2xl bg-sky-300/10 p-3 text-sky-100"><ShieldCheck size={28}/></span><div><h1 className="text-2xl font-extrabold sm:text-3xl">Staff workspace</h1><p className="mt-1 text-sm text-slate-300">{allowed?access.label:"Assigned access only"}</p></div></div></div>
    {error?<div className={panel}><p role="alert">Unable to verify staff access.</p><button className={btn+" mt-3"} onClick={refresh}>Retry</button></div>:!access?<div className={panel} role="status">Checking staff permissions…</div>:!allowed?<section className={panel}><LockKeyhole className="mb-3 text-slate-400" size={24}/><h2 className="font-bold">No staff assignment</h2><p className="mt-2 text-sm text-slate-300">The Super Admin must assign a role before you can use this workspace.</p></section>:!access.session_valid?<AccessSessionGate/>:!access.mfa?<AccessMfaGate onVerified={refresh}/>:<ScopedModules key={access.user_id+":"+access.permissions.join(",")} access={access} onAccessError={refresh}/>}
  </div></main>;
}
function ScopedModules({access,onAccessError}){
  const modules=permissions.filter(p=>p.module&&access.permissions.includes(p.key));
  const [selected,setSelected]=useState(modules[0]?.module);
  const [page,setPage]=useState(0),[rows,setRows]=useState([]),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0),[error,setError]=useState(""),[notice,setNotice]=useState(""),[pending,setPending]=useState(false);
  const mutation=useRef(false);
  useEffect(()=>{
    if(!selected)return;
    let active=true;const ctl=new AbortController();
    setLoading(true);setRows([]);setError("");
    async function load(){try{
      const {data,error}=await supabase.rpc("spl_staff_workspace",{p_module:selected,p_offset:page*20}).abortSignal(ctl.signal);
      if(error||!Array.isArray(data))throw new Error();
      if(active)setRows(data);
    }catch{if(active){setError("Could not access this module. Your permissions may have changed.");setRows([]);onAccessError();}}
    finally{if(active)setLoading(false);}}
    load();return()=>{active=false;ctl.abort();};
  },[selected,page,revision,onAccessError]);
  async function act(row,action){
    if(mutation.current||pending||loading)return;
    mutation.current=true;setPending(true);setError("");setNotice("");
    try{
      const {data,error}=await supabase.rpc("spl_staff_workspace",{p_module:"kyc",p_offset:page*20,p_action:action,p_request:row.request_id,p_reported_at:action==="acknowledge"?null:row.manual_reported_at});
      if(error||!Array.isArray(data))throw new Error();
      setRows(data);setNotice("Self-report action recorded. Identity verification and payout status are unchanged.");
    }catch{setError("Action not confirmed. Refresh and check your assigned access before retrying.");setRows([]);onAccessError();}
    finally{mutation.current=false;setPending(false);}
  }
  if(!modules.length)return <section className={panel}>No modules assigned.</section>;
  const canReview=access.permissions.includes("kyc.review");
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{modules.map(m=>{const Icon=icons[m.module];return <button type="button" className={`text-left rounded-2xl border p-4 transition ${selected===m.module?"border-sky-300/40 bg-sky-300/10":"border-white/10 bg-[#0a182a] hover:border-sky-300/20"}`} key={m.key} aria-pressed={selected===m.module} disabled={pending} onClick={()=>{setSelected(m.module);setPage(0);setNotice("");setRevision(n=>n+1);}}><Icon className="mb-3 text-sky-200" size={22}/><p className="font-bold">{m.label}</p><p className="mt-1 text-xs leading-5 text-slate-400">{m.detail}</p></button>;})}</div>
    <section className={panel+" space-y-4"}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold">{modules.find(m=>m.module===selected)?.label}</h2><p className="mt-1 text-xs text-slate-400">{selected==="kyc"&&canReview?"Review self-reports only":"Read-only operational view"}</p></div><button disabled={loading||pending} className={btn} onClick={()=>{setNotice("");setRevision(n=>n+1);}}><RefreshCw size={16}/>Refresh</button></div>
      {error&&<p role="alert" className="rounded-xl bg-rose-300/10 p-3 text-sm text-rose-100">{error}</p>}
      {notice&&<p role="status" className="rounded-xl bg-sky-300/10 p-3 text-sm text-sky-100">{notice}</p>}
      {loading?<p role="status" className="py-8 text-center text-slate-400">Loading authorized data…</p>:!rows.length?<p className="py-8 text-center text-sm text-slate-400">No records on this page.</p>:<div className="space-y-3">{rows.slice(0,20).map((r,i)=><article key={r.reference||i} className="rounded-2xl border border-white/10 bg-black/15 p-4"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-bold">{r.title}</p><p className="mt-1 text-xs text-slate-400">{selected==="kyc"?r.reference.slice(0,8).toUpperCase():r.reference} · {r.detail}</p></div><span className="rounded-full border border-sky-300/15 bg-sky-300/5 px-3 py-1.5 text-xs font-bold capitalize text-sky-100">{String(r.status||"unknown").replaceAll("_"," ")}</span></div>{r.created_at&&<p className="mt-2 text-xs text-slate-400">{formatTime(r.created_at)}</p>}
      {selected==="kyc"&&<><p className="mt-3 text-xs text-slate-300">Self-report: {r.manual_result==="match_reported"?"Match reported":r.manual_result==="issue_reported"?"Issue reported":"Not submitted"} · {formatTime(r.manual_reported_at)}</p>{canReview&&!r.own_request&&<div className="mt-3 flex flex-wrap gap-2">{!r.acknowledged_at&&<button disabled={pending||Boolean(error)} className={btn} onClick={()=>act(r,"acknowledge")}>Acknowledge</button>}{r.status==="awaiting_review"&&<><button disabled={pending||Boolean(error)} className={btn+" bg-sky-300/10 text-sky-100"} onClick={()=>act(r,"reviewed")}>Mark report reviewed</button><button disabled={pending||Boolean(error)} className={btn} onClick={()=>act(r,"follow_up")}>Request follow-up</button></>}</div>}</>}
    </article>)}</div>}
    <div className="flex justify-between items-center gap-2"><button className={btn} disabled={loading||pending||page===0} onClick={()=>setPage(n=>n-1)}><ArrowLeft size={15}/>Prev</button><span className="text-xs text-slate-400">Page {page+1}</span><button className={btn} disabled={loading||pending||rows.length<=20} onClick={()=>setPage(n=>n+1)}>Next<ArrowRight size={15}/></button></div></section>
    <p className="flex items-center gap-2 text-xs text-slate-400"><LockKeyhole size={14}/> Only assigned modules are available. The database rechecks permission for every request.</p>
  </div>;
}
