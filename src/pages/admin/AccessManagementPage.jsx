import { useEffect, useRef, useState } from "react";
import { ShieldCheck, Users, KeyRound, Search, RefreshCw, UserCog, LockKeyhole, ClipboardList, ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { useStaffAccess } from "../../hooks/useStaffAccess";
import AccessMfaGate from "../../components/AccessMfaGate";
import AccessSessionGate from "../../components/AccessSessionGate";
import { permissions,templates,readablePermission,formatTime } from "../../components/StaffPermissionCatalog";

const btn="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold disabled:opacity-40";
const input="w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline focus:outline-2 focus:outline-sky-300/50";
const panel="rounded-3xl border border-white/10 bg-[#0a1728] p-4 sm:p-6";
const primary=btn+" border-sky-300/25 bg-sky-300/15 text-sky-100";
export default function AccessManagementPage(){
  const {access,error,refresh}=useStaffAccess({monitor:true});
  return <section className="space-y-5">
    <div className="rounded-3xl border border-sky-300/15 bg-gradient-to-br from-[#18394e] via-[#0c2139] to-[#071321] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex items-center gap-3"><div className="rounded-2xl border border-sky-300/25 bg-sky-300/10 p-3 text-sky-100"><ShieldCheck size={28}/></div><div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Access control centre</h1><p className="mt-1 text-sm text-slate-300">Super Admin · Role-based permissions</p></div></div>
      <Link to="/staff" className={btn}><Users size={16}/>Scoped workspace</Link></div>
    </div>
    {error?<div className={panel}><p role="alert">Could not verify access.</p><button className={btn+" mt-3"} onClick={refresh}>Retry</button></div>:!access?<p role="status" className={panel}>Verifying your access…</p>:access.role!=="super_admin"?<div className={panel}>Only the designated Super Admin can manage staff access.</div>:!access.session_valid?<AccessSessionGate admin/>:!access.mfa?<AccessMfaGate onVerified={refresh}/>:<StaffManager key={access.user_id}/>}
  </section>;
}
function StaffManager(){
  const [target,setTarget]=useState(null),[search,setSearch]=useState(""),[label,setLabel]=useState(""),[scopes,setScopes]=useState([]);
  const [rows,setRows]=useState([]),[audit,setAudit]=useState([]),[tab,setTab]=useState("staff"),[page,setPage]=useState(0),[revision,setRevision]=useState(0);
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[confirmation,setConfirmation]=useState(null);
  const lock=useRef(false);
  useEffect(()=>{
    let active=true;const controller=new AbortController();setLoading(true);
    async function load(){
      try{const {data,error}=await supabase.rpc("spl_access_manage",{p_action:tab==="staff"?"list":"audit",p_offset:page*20}).abortSignal(controller.signal);
        if(error||!Array.isArray(data))throw new Error();
        if(active)(tab==="staff"?setRows:setAudit)(data);
      }catch{if(active){setRows([]);setAudit([]);setError("Unable to confirm access records. Refresh or reverify your session.");}}
      finally{if(active)setLoading(false);}
    }load();return()=>{active=false;controller.abort();};
  },[tab,page,revision]);
  function edit(row){
    setTarget(row);setLabel(row.label||"");setScopes(row.permissions||[]);setConfirmation(null);setNotice("");setError("");
  }
  async function find(event){
    event.preventDefault();if(lock.current||search.trim().length<3)return;
    lock.current=true;setBusy(true);setError("");setNotice("");setTarget(null);setConfirmation(null);
    try{const {data,error}=await supabase.rpc("spl_access_manage",{p_action:"search",p_lookup:search.trim()});if(error)throw new Error();
      if(data)edit(data);else setNotice("No matching account. Enter their exact registered email or partner UID.");
    }catch{setError("Could not verify that account. Refresh your session and retry.");}
    finally{lock.current=false;setBusy(false);}
  }
  function toggle(key){
    setConfirmation(null);setScopes(old=>{
      if(old.includes(key))return old.filter(x=>x!==key&&!(key==="kyc.read"&&x==="kyc.review"));
      return [...new Set([...old,key,...(key==="kyc.review"?["kyc.read"]:[])])];
    });
  }
  async function commit(){
    if(lock.current||!confirmation||!target)return;
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{const {data,error}=await supabase.rpc("spl_access_manage",{
      p_action:confirmation,p_user:target.id,p_label:confirmation==="grant"?label.trim():null,
      p_permissions:confirmation==="grant"?scopes:null,p_version:target.version,
    });if(error||!data)throw new Error();
      edit(data);setNotice(confirmation==="revoke"?"Staff access revoked. New scoped calls are blocked immediately.":"Scoped staff assignment saved.");
      setRevision(n=>n+1);
    }catch{setError("Access change was not confirmed. Search again before retrying.");setConfirmation(null);}
    finally{lock.current=false;setBusy(false);}
  }
  const valid=Boolean(target?.eligible&&/^[A-Za-z][A-Za-z0-9 -]{1,47}$/.test(label.trim())&&scopes.length);
  const list=tab==="staff"?rows:audit;
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3">
      {[[ShieldCheck,"Super Admin","Two-step verified"],[KeyRound,"Permission catalog",permissions.length+" scoped permissions"],[LockKeyhole,"Least privilege","No legacy admin grants"]].map(([Icon,title,value])=><div key={title} className="rounded-2xl border border-sky-300/10 bg-[#0b1b2c] p-4"><Icon size={22} className="mb-3 text-sky-200"/><p className="text-xs text-slate-400">{title}</p><p className="mt-1 font-extrabold">{value}</p></div>)}
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.05fr_.95fr]">
      <section className={panel+" space-y-5"}>
        <div><h2 className="text-lg font-extrabold">Assign staff permissions</h2><p className="mt-1 text-sm text-slate-400">Search an active, email-confirmed partner. Assign only the permissions they need.</p></div>
        <form onSubmit={find} className="flex flex-col gap-2 sm:flex-row"><input aria-label="Exact email or partner UID" placeholder="Exact email or partner UID" value={search} onChange={e=>setSearch(e.target.value)} className={input} maxLength={254}/><button className={primary} disabled={busy||search.trim().length<3}><Search size={16}/>Find</button></form>
        {target&&<div className="space-y-4"><div className="rounded-2xl border border-sky-300/20 bg-sky-300/5 p-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold break-words">{target.name}</p><p className="mt-1 text-xs text-slate-300">{target.member_code} · {target.email_mask}</p></div><span className={target.active?"text-emerald-200 text-xs font-bold":"text-slate-400 text-xs"}>{target.active?"Scoped staff":"Partner account"}</span></div>{!target.eligible&&<p className="mt-3 text-sm text-amber-200">This account is an unrestricted administrator or is not eligible for delegation.</p>}</div>
        {target.eligible&&<>
          <div><label htmlFor="role-label" className="mb-2 block text-sm font-bold">Staff role name</label><input id="role-label" value={label} maxLength={48} className={input} placeholder="e.g. Lead Analyst" onChange={e=>{setLabel(e.target.value);setConfirmation(null);}}/></div>
          <div><p className="mb-2 text-xs font-bold text-slate-400">Role templates</p><div className="flex flex-wrap gap-2">{templates.map(t=><button type="button" key={t.label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold hover:border-sky-300/30" onClick={()=>{setLabel(t.label);setScopes(t.scopes);setConfirmation(null);}}>{t.label}</button>)}</div></div>
          <fieldset className="space-y-2" disabled={busy}><legend className="mb-2 text-sm font-bold">Permission matrix · {scopes.length} selected</legend>{permissions.map(p=><label className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer ${scopes.includes(p.key)?"border-sky-300/25 bg-sky-300/10":"border-white/10 bg-white/[.025]"}`} key={p.key}><input type="checkbox" className="mt-1 accent-sky-300" checked={scopes.includes(p.key)} onChange={()=>toggle(p.key)}/><span><span className="block text-sm font-bold">{p.label}</span><span className="mt-1 block text-xs text-slate-400">{p.detail}</span></span></label>)}</fieldset>
          <div className="flex flex-wrap gap-2"><button className={primary} disabled={!valid||busy} onClick={()=>setConfirmation("grant")}><UserCog size={16}/>Review assignment</button>{target.active&&<button className={btn+" text-rose-200"} disabled={busy} onClick={()=>setConfirmation("revoke")}>Revoke access</button>}</div>
          {confirmation&&<div role="alert" className="rounded-2xl border border-amber-300/25 bg-amber-300/5 p-4 space-y-3"><p className="font-bold text-amber-200">{confirmation==="grant"?"Confirm staff assignment":"Confirm access revocation"}</p><p className="text-sm text-slate-300">{target.name} · {target.member_code}</p><p className="text-sm">{confirmation==="grant"?label+": "+scopes.map(readablePermission).join(", "):"All scoped staff permissions will be revoked. Their normal partner account stays active."}</p><div className="flex gap-2"><button disabled={busy} className={primary} onClick={commit}>{busy?"Saving…":"Confirm "+(confirmation==="grant"?"assignment":"revocation")}</button><button disabled={busy} className={btn} onClick={()=>setConfirmation(null)}>Cancel</button></div></div>}
        </>}
        </div>}
        {notice&&<p role="status" className="rounded-xl border border-sky-300/20 bg-sky-300/10 p-3 text-sm text-sky-100">{notice}</p>}
        {error&&<p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">{error}</p>}
      </section>
      <section className={panel+" space-y-4"}><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-extrabold">Access records</h2><button className={btn} disabled={busy||loading} onClick={()=>{setError("");setRevision(n=>n+1);}}><RefreshCw size={15}/>Refresh</button></div>
        <div className="flex gap-2">{[["staff","Staff directory"],["audit","Audit trail"]].map(([key,title])=><button key={key} className={tab===key?primary:btn} aria-pressed={tab===key} onClick={()=>{setTab(key);setPage(0);setError("");}}>{title}</button>)}</div>
        {loading?<p role="status" className="py-10 text-center text-sm text-slate-400">Loading records…</p>:list.length===0?<p className="py-10 text-center text-sm text-slate-400">No records on this page.</p>:list.slice(0,20).map(row=>tab==="staff"?<div key={row.id} className="rounded-2xl border border-white/10 bg-black/15 p-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">{row.name}</p><p className="text-xs text-slate-400">{row.member_code} · {row.label}</p></div><span className={row.active?"text-xs text-emerald-200":"text-xs text-rose-200"}>{row.active?"Active":"Revoked"}</span></div><p className="mt-2 text-xs text-slate-300">{row.permissions.map(readablePermission).join(" · ")}</p><div className="mt-3 flex justify-between gap-2 items-center"><span className="text-xs text-slate-500">{formatTime(row.changed_at)}</span><button disabled={busy} className={btn} onClick={()=>edit(row)}>Manage</button></div></div>:<div key={row.id} className="rounded-2xl border border-white/10 bg-black/15 p-4"><p className="flex gap-2 items-center font-bold capitalize"><ClipboardList size={15} className="text-sky-200"/>{row.action.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-slate-400">{row.target_code||"System"} · {formatTime(row.created_at)}</p>{row.detail?.label&&<p className="mt-2 text-xs text-slate-300">{row.detail.label} · {(row.detail.permissions||[]).map(readablePermission).join(", ")}</p>}</div>)}
        <div className="flex justify-between items-center gap-2"><button className={btn} disabled={loading||page===0} onClick={()=>setPage(n=>n-1)}><ArrowLeft size={15}/>Prev</button><span className="text-xs text-slate-400">Page {page+1}</span><button className={btn} disabled={loading||list.length<=20} onClick={()=>setPage(n=>n+1)}>Next<ArrowRight size={15}/></button></div>
      </section>
    </div>
  </div>;
}
