import { useEffect, useRef, useState } from "react";
import { UsersRound, ShieldCheck, X, RefreshCw, Clock3, LockKeyhole, LoaderCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { campaignInputToIso, formatCampaignDate } from "../../lib/campaignAvailability.js";

const field="w-full rounded-xl border border-white/10 bg-[#101827] px-3 py-2.5 text-sm text-white outline-none focus:border-yellow-400/60";
const statusStyle={active:"text-emerald-300 bg-emerald-400/10",scheduled:"text-sky-300 bg-sky-400/10",expired:"text-slate-400 bg-white/5",revoked:"text-rose-300 bg-rose-400/10"};

export default function CampaignAudience({campaign,onClose}) {
  const [data,setData]=useState(null),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false);
  const [error,setError]=useState(""),[result,setResult]=useState("");
  const [action,setAction]=useState("grant"),[uid,setUid]=useState(""),[start,setStart]=useState(""),[end,setEnd]=useState(""),[reason,setReason]=useState("");
  const lock=useRef(false),request=useRef(null),mounted=useRef(false),modal=useRef(null);
  const selected=campaign.visibility==="selected";
  async function refresh() {
    request.current?.abort();const controller=new AbortController();request.current=controller;
    setLoading(true);setError("");
    try{
      const response=await supabase.rpc("admin_campaign_audience",{p_campaign:campaign.id}).abortSignal(controller.signal);
      if(controller.signal.aborted)return;
      if(response.error)throw response.error;
      if(!Array.isArray(response.data?.grants)||!Array.isArray(response.data?.audit)||!Number.isSafeInteger(Number(response.data.total)))throw new Error("Invalid audience response.");
      setData(response.data);
    }catch(e){if(!controller.signal.aborted){setData(null);setError(e.message||"Unable to load audience.");}}
    finally{if(!controller.signal.aborted)setLoading(false);}
  }
  useEffect(()=>{mounted.current=true;refresh();modal.current?.focus();return()=>{mounted.current=false;request.current?.abort();};},[campaign.id]);
  const chooseRevoke=(value)=>{setAction("revoke");setUid(value);setReason("");setResult("");modal.current?.querySelector("#audience-reason")?.focus();};
  async function submit(e){
    e.preventDefault();if(lock.current||loading||!data)return;
    const partner=uid.trim(),note=reason.trim();
    if(!partner||note.length<3){setError("Enter the partner's public ID and a reason of at least 3 characters.");return;}
    if(action==="grant"&&!selected){setError("Save this campaign with Selected Partners visibility first.");return;}
    let starts,ends;
    try{starts=action==="grant"?campaignInputToIso(start):null;ends=action==="grant"?campaignInputToIso(end):null;if(ends&&Date.parse(ends)<=Math.max(Date.now(),starts?Date.parse(starts):0))throw new Error("Access end must be after start and current time.");}
    catch(e){setError(e.message);return;}
    if(!window.confirm(action==="grant"?"Grant or replace access for "+partner+"?":"Revoke future campaign access for "+partner+"? Existing leads are preserved."))return;
    lock.current=true;setSaving(true);setError("");setResult("");
    try{
      const {data:response,error}=await supabase.rpc("admin_set_campaign_access",{p_campaign:campaign.id,p_partner_uid:partner,p_action:action,p_starts_at:starts,p_ends_at:ends,p_reason:note});
      if(error)throw error;
      if(response?.ok!==true||response.action!==action||response.partner_uid!==partner)throw new Error("Unconfirmed server response. Refresh before retrying.");
      if(!mounted.current)return;
      setResult(action==="grant"?"Access saved.":"Access revoked. Existing leads are unchanged.");setReason("");setUid("");setStart("");setEnd("");await refresh();
    }catch(e){if(mounted.current)setError(e.message||"Audience change failed. Refresh before retrying.");}
    finally{lock.current=false;if(mounted.current)setSaving(false);}
  }
  const close=()=>{if(!lock.current)onClose();};
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3 sm:p-6" onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <section ref={modal} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="audience-title" onKeyDown={e=>{if(e.key==="Escape")close();if(e.key==="Tab"){const items=[...modal.current.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[href]')];if(!items.length)return;const a=items[0],b=items.at(-1);if(e.shiftKey&&(document.activeElement===a||document.activeElement===modal.current)){e.preventDefault();b.focus();}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus();}}}} className="max-h-[92dvh] w-full max-w-4xl overflow-auto rounded-3xl border border-white/10 bg-[#0b1220] shadow-2xl outline-none">
      <header className="sticky top-0 z-10 flex items-start gap-4 border-b border-white/10 bg-[#0b1220] p-5">
        <div className="rounded-2xl bg-yellow-400/10 p-3 text-yellow-300"><UsersRound size={23}/></div>
        <div className="min-w-0 flex-1"><h2 id="audience-title" className="text-lg font-bold text-white">Campaign audience</h2><p className="mt-1 truncate text-sm text-slate-400">{campaign.title}</p><p className="mt-1 text-xs text-yellow-300">{selected?"Selected partners · access enforced by database":"All partners · audience grants do not restrict open campaigns"}</p></div>
        <button type="button" onClick={close} disabled={saving} className="rounded-xl border border-white/10 p-2 text-slate-300" aria-label="Close audience"><X size={19}/></button>
      </header>
      <div className="space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/5 p-4">
          <div className="flex items-center gap-3"><ShieldCheck className="text-emerald-300" size={23}/><div><p className="font-semibold text-white">{data?Number(data.total).toLocaleString("en-IN"):"—"} partner access records</p><p className="text-xs text-slate-400">No automatic grants. Revocation stops new submissions, not historical leads.</p></div></div>
          <button type="button" disabled={loading||saving} onClick={refresh} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300"><RefreshCw size={15} className={loading?"animate-spin":""}/> Refresh</button>
        </div>
        {error&&<p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        {result&&<p role="status" className="rounded-xl bg-emerald-400/10 p-3 text-sm text-emerald-200">{result}</p>}
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h3 className="flex items-center gap-2 font-bold text-white"><LockKeyhole size={17} className="text-yellow-300"/> Manage access</h3>
          <fieldset disabled={loading||saving||!data} className="space-y-3 disabled:opacity-60">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-slate-400">Action<select value={action} onChange={e=>setAction(e.target.value)} className={field}><option value="grant">Grant / replace schedule</option><option value="revoke">Revoke access</option></select></label>
              <label className="space-y-1 text-xs text-slate-400">Partner public ID<input value={uid} onChange={e=>setUid(e.target.value)} maxLength={100} required placeholder="Exact public UID from Users" className={field}/></label>
            </div>
            {action==="grant"&&<div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-slate-400">Starts (IST) · blank = now<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} className={field}/></label>
              <label className="space-y-1 text-xs text-slate-400">Ends (IST) · blank = no expiry<input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} className={field}/></label>
            </div>}
            <label className="space-y-1 text-xs text-slate-400">Audit reason<textarea id="audience-reason" value={reason} onChange={e=>setReason(e.target.value)} required minLength={3} maxLength={300} rows={2} className={field} placeholder="Why should access change?"/></label>
            <button type="submit" disabled={saving||(action==="grant"&&!selected)} className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-4 py-2.5 text-sm font-bold text-black disabled:opacity-50">{saving&&<LoaderCircle size={16} className="animate-spin"/>}{action==="grant"?"Save access":"Revoke access"}</button>
          </fieldset>
        </form>
        <section><h3 className="mb-3 text-sm font-bold text-white">Access records</h3>
          {loading?<p className="text-sm text-slate-400">Loading verified records…</p>:data?.grants.length?<div className="divide-y divide-white/10 rounded-2xl border border-white/10">{data.grants.map(g=><div key={g.partner_id} className="flex flex-wrap items-center gap-3 p-3"><div className="min-w-0 flex-1"><p className="break-all font-mono text-sm text-white">{g.public_uid}</p><p className="mt-1 text-[11px] text-slate-400">{formatCampaignDate(g.starts_at)} → {g.ends_at?formatCampaignDate(g.ends_at):"No expiry"}</p></div><span className={"rounded-full px-2 py-1 text-xs "+(statusStyle[g.access_status]||statusStyle.expired)}>{g.access_status}</span>{g.access_status!=="revoked"&&<button type="button" disabled={saving} onClick={()=>chooseRevoke(g.public_uid)} className="rounded-lg border border-rose-400/20 px-3 py-1.5 text-xs text-rose-300">Revoke</button>}</div>)}</div>:<p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">{data?"No access records yet.":"Audience unavailable."}</p>}
          {Number(data?.total)>250&&<p className="mt-2 text-xs text-slate-400">Showing latest 250 records. Use an exact public ID above to change older records.</p>}
        </section>
        <section><h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white"><Clock3 size={16}/> Recent audience activity</h3>
          {data?.audit.length?<div className="space-y-2">{data.audit.map((a,i)=><div key={a.created_at+i} className="rounded-xl border border-white/10 p-3"><p className="text-xs font-semibold text-white">{a.action==="grant"?"Granted":"Revoked"} · {a.public_uid||"Former partner"}</p><p className="mt-1 break-words text-xs text-slate-400">{a.reason} · {formatCampaignDate(a.created_at)}</p><p className="mt-1 break-all text-[10px] text-slate-500">Actor: {a.actor_id}</p></div>)}</div>:<p className="text-sm text-slate-400">No access changes recorded.</p>}
        </section>
      </div>
    </section>
  </div>;
}
