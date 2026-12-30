import { useCallback, useEffect, useRef, useState } from "react";
import { Mail, ShieldCheck, Send, RefreshCw, AlertCircle, CheckCircle2, LockKeyhole, Loader2 } from "lucide-react";
import supabase, { isSupabaseConfigured } from "../../lib/supabase";

export default function ResendIntegrationCard() {
  const [status,setStatus]=useState(null);
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState("");
  const [result,setResult]=useState(null);
  const lock=useRef(false);
  const active=useRef(true);
  const run=useCallback(async(action)=>{
    if(lock.current)return;
    if(!supabase||!isSupabaseConfigured){setFeedback("Supabase is not configured.");return;}
    lock.current=true;setBusy(true);setFeedback("");
    try{
      const {data,error}=await supabase.functions.invoke("spl-resend-sandbox",{body:{action}});
      if(error)throw new Error("Request could not be confirmed. Check Resend logs before retrying.");
      if(data?.mode!=="sandbox"||data?.liveSending!==false||typeof data?.configured!=="boolean")throw new Error("Unexpected email service response.");
      if(!active.current)return;
      setStatus(data);
      if(action==="send_test"){
        if(data.accepted!==true||!data.emailId)throw new Error("Provider acceptance could not be verified.");
        setResult(data);
      }
    }catch(e){if(active.current){if(action==="status")setStatus(null);setFeedback(e.message||"Email integration unavailable.");}}
    finally{lock.current=false;if(active.current)setBusy(false);}
  },[]);
  useEffect(()=>{active.current=true;run("status");return()=>{active.current=false;};},[run]);

  return <section className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0c1424]">
    <div className="border-b border-white/10 bg-gradient-to-r from-[#17233b] to-[#0c1424] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-amber-300"><Mail size={23}/></div>
          <div><h3 className="font-bold text-white">Email delivery</h3><p className="mt-1 text-sm text-slate-400">Resend · Owner-only integration test</p></div>
        </div>
        <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1 text-xs font-semibold text-amber-200">Sandbox mode</span>
      </div>
    </div>
    <div className="space-y-5 p-5 sm:p-6">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4"><p className="text-xs font-medium text-slate-400">Server configuration</p><p className={"mt-2 flex items-center gap-2 text-sm font-semibold "+(status?.configured?"text-emerald-300":"text-slate-200")}>{status?.configured?<ShieldCheck size={17}/>:null}{busy&&!status?"Checking…":status?.configured?"Secrets configured":status?"Not configured":"Not verified"}</p></div>
        <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4"><p className="text-xs font-medium text-slate-400">Test recipient</p><p className="mt-2 break-all text-sm font-semibold text-white">{status?.recipient||"Not verified"}</p></div>
        <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4"><p className="text-xs font-medium text-slate-400">Production sending</p><p className="mt-2 flex items-center gap-2 text-sm font-semibold text-amber-200"><LockKeyhole size={16}/>Locked · domain required</p></div>
      </div>
      <p className="text-sm leading-6 text-slate-400">Send the branded test message to the configured owner email. Live user notifications and authentication emails are unchanged. Repeated tests on the same UTC date use the same delivery request.</p>
      {feedback&&<div role="alert" className="flex gap-2 rounded-xl border border-red-400/25 bg-red-500/10 p-3 text-sm text-red-200"><AlertCircle size={17} className="shrink-0"/>{feedback}</div>}
      {result&&<div role="status" className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-200"><p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17}/>Resend accepted the test email</p><p className="mt-2 break-all font-mono text-xs text-emerald-100/80">Email ID: {result.emailId}</p><p className="mt-1 text-xs">Check the recipient inbox or Resend Emails dashboard for delivery status.</p></div>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy||!status?.configured} onClick={()=>run("send_test")} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 px-4 py-2.5 text-sm font-bold text-[#0b1220] disabled:opacity-40">{busy?<Loader2 size={17} className="animate-spin"/>:<Send size={17}/>}Send test email</button>
        <button type="button" disabled={busy} onClick={()=>run("status")} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-100 disabled:opacity-40"><RefreshCw size={16}/>Refresh status</button>
        <a href="https://resend.com/emails" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl px-3 py-2.5 text-sm font-semibold text-amber-200 hover:underline">View delivery logs</a>
      </div>
    </div>
  </section>;
}
