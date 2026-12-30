import { useEffect, useRef, useState } from "react";
import { ShieldCheck, LockKeyhole, RefreshCw } from "lucide-react";
import { supabase } from "../lib/supabase";

const btn="rounded-xl bg-sky-300 px-5 py-3 text-sm font-extrabold text-[#061323] disabled:opacity-40";
export default function AccessMfaGate({ onVerified }) {
  const [factor,setFactor]=useState(null);
  const [enrollment,setEnrollment]=useState(null);
  const [code,setCode]=useState("");
  const [loading,setLoading]=useState(true);
  const [message,setMessage]=useState("");
  const lock=useRef(false);
  useEffect(()=>{
    let active=true;
    supabase.auth.mfa.listFactors().then(({data,error})=>{
      if(!active)return;
      if(error){setMessage("Could not check authenticator settings. Refresh this page.");}
      else setFactor(data?.totp?.find(f=>f.status==="verified") || null);
    }).catch(()=>{if(active)setMessage("Could not check authenticator settings.");}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[]);
  async function enroll(){
    if(lock.current || loading)return;
    lock.current=true;setLoading(true);setMessage("");
    try{
      const {data,error}=await supabase.auth.mfa.enroll({factorType:"totp",friendlyName:"SPL LEADX access "+Date.now()});
      if(error||!data?.id||!data.totp?.qr_code)throw new Error();
      setEnrollment({id:data.id,qr:data.totp.qr_code,secret:data.totp.secret});
    }catch{setMessage("Could not start authenticator enrollment. Refresh or try again.");}
    finally{lock.current=false;setLoading(false);}
  }
  async function verify(event){
    event.preventDefault();if(lock.current||loading||!/^\d{6}$/.test(code)||!(factor?.id||enrollment?.id))return;
    lock.current=true;setLoading(true);setMessage("");
    try{
      const {error}=await supabase.auth.mfa.challengeAndVerify({factorId:factor?.id||enrollment.id,code});
      if(error)throw new Error();
      setCode("");setEnrollment(null);
      if(enrollment?.id)setFactor({id:enrollment.id,status:"verified"});
      const result=await onVerified();
      if(!result?.mfa)setMessage("Code accepted. Refresh this page to confirm your elevated session.");
    }catch{setMessage("Could not verify this code. Use the current authenticator code and retry.");}
    finally{lock.current=false;setLoading(false);}
  }
  return <section className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-sky-300/20 bg-gradient-to-br from-[#142f4a] to-[#071421] p-5 sm:p-7">
    <div className="flex items-start gap-4"><div className="rounded-2xl bg-sky-300/10 p-3 text-sky-200"><ShieldCheck size={28}/></div><div><h2 className="text-xl font-extrabold">Two-step verification</h2><p className="mt-1 text-sm leading-6 text-slate-300">Access management and scoped staff data are protected with an authenticator code. Your existing partner workspace is unchanged.</p></div></div>
    {loading&&!factor&&!enrollment?<p role="status" className="text-slate-300">Checking authenticator…</p>:null}
    {!factor&&!enrollment&&!loading&&<div className="space-y-3"><p className="text-sm text-slate-300">Set up a compatible authenticator app. Confirming enrollment may sign out your other sessions. Keep your authenticator backed up before continuing.</p><button type="button" className={btn} onClick={enroll}>Set up authenticator</button></div>}
    {enrollment&&<div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-4">
      <p className="text-sm font-bold">Scan with your authenticator app</p>
      {enrollment.qr.startsWith("data:image/")&&<img src={enrollment.qr} alt="Authenticator enrollment QR code" className="mx-auto size-52 rounded-xl bg-white p-2"/>}
      <details className="text-xs text-slate-300"><summary className="cursor-pointer underline">Manual setup key (private)</summary><p className="mt-2 break-all rounded-xl bg-black/30 p-3 font-mono">{enrollment.secret}</p></details>
      <p className="flex items-center gap-2 text-xs text-amber-200"><LockKeyhole size={14}/> Never send the setup key, QR or code to anyone.</p>
    </div>}
    {(factor||enrollment)&&<form onSubmit={verify} className="space-y-3"><label className="block text-sm font-bold" htmlFor="staff-mfa-code">6-digit authenticator code</label><input id="staff-mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,""))} className="w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 font-mono text-lg tracking-[.3em]" /><button className={btn} disabled={loading||code.length!==6}>{loading?"Verifying…":"Verify and unlock"}</button></form>}
    {message&&<p role="alert" className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100">{message}</p>}
    <button type="button" className="flex items-center gap-2 text-xs text-sky-200 underline" onClick={onVerified}><RefreshCw size={13}/>Check access again</button>
  </section>;
}
