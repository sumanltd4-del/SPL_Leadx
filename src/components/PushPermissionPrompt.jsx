import {useEffect,useState} from "react";
import {Bell, BellRing, CheckCircle2, Gift, ShieldCheck, X} from "lucide-react";
import {useNotifications} from "../context/NotificationContext";
import {useAuth} from "../context/AuthContext";
const labels={enabled:"Enabled on this device",registered:"Device registered · delivery paused",connecting:"Connecting securely…",prompt:"Not enabled",denied:"Blocked in Android settings",error:"Connection unavailable",unavailable:"Not configured in this build"};

export function PushPreferencesCard() {
  const {isNative,nativePushAvailable,pushStatus,enableNativePush,offers,updateOffers}=useNotifications();
  if(!nativePushAvailable) return isNative ? <section className="rounded-2xl border border-white/10 bg-[#0b192b] p-4"><h2 className="font-bold text-white">Mobile alerts</h2><p className="mt-1 text-sm text-slate-300">Mobile delivery setup pending. Your in-app notifications are available.</p></section> : null;
  return <section className="rounded-3xl border border-emerald-300/20 bg-gradient-to-br from-[#0c302e] via-[#0b192b] to-[#060e1a] p-4 shadow-lg">
    <div className="flex items-start gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-emerald-300/20 bg-emerald-400/10 text-emerald-300"><BellRing size={23}/></span><div className="min-w-0 flex-1"><h2 className="text-base font-black text-white">Mobile alerts</h2><p className="mt-1 text-xs font-semibold text-emerald-200">{labels[pushStatus]||labels.prompt}</p><p className="mt-2 text-xs leading-5 text-slate-300">Lead and withdrawal push alerts when mobile delivery is active. Private details stay in your account.</p></div></div>
    {pushStatus!=="enabled"&&pushStatus!=="registered"&&<button type="button" onClick={enableNativePush} disabled={pushStatus==="connecting"} className="mt-4 min-h-11 w-full rounded-xl bg-emerald-400 px-4 py-3 text-sm font-black text-[#061910]">{pushStatus==="denied"?"Try permission again":"Enable mobile alerts"}</button>}
    {pushStatus==="denied"&&<p className="mt-2 text-xs text-slate-300">If Android has blocked permission, open Settings → Apps → SPL LEADX → Notifications.</p>}
    <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/15 p-3"><Gift size={19} className="shrink-0 text-amber-300"/><span className="min-w-0 flex-1"><span className="block text-sm font-bold">Offers & events</span><span className="block text-xs text-slate-400">Optional promotional alerts</span></span><input type="checkbox" className="h-5 w-5 accent-emerald-400" checked={offers} onChange={e=>void updateOffers(e.target.checked)}/></label>
  </section>;
}

export default function PushPermissionPrompt(){
  const { user }=useAuth();
  const { nativePushAvailable,pushStatus,enableNativePush }=useNotifications();
  const [show,setShow]=useState(false);
  const [busy,setBusy]=useState(false);
  const key=user?.id?"spl.push.prompted.v1:"+user.id:null;
  useEffect(()=>{
    if(!nativePushAvailable||!key||pushStatus!=="prompt"||localStorage.getItem(key))return;
    const t=setTimeout(()=>setShow(true),1200);return ()=>clearTimeout(t);
  },[key,nativePushAvailable,pushStatus]);
  function dismiss(){if(key)localStorage.setItem(key,"1");setShow(false);}
  if(!show||!nativePushAvailable||pushStatus!=="prompt")return null;
  return <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="push-heading">
    <section className="w-full max-w-md rounded-[28px] border border-emerald-300/20 bg-gradient-to-br from-[#0c2e2d] via-[#0c1929] to-[#060d18] p-5 shadow-2xl" style={{marginBottom:"var(--spl-safe-bottom)"}}>
      <div className="flex items-start justify-between"><span className="grid h-16 w-16 place-items-center rounded-2xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-300"><BellRing size={30}/></span><button type="button" aria-label="Not now" onClick={dismiss} className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 text-slate-300"><X size={21}/></button></div>
      <h2 id="push-heading" className="mt-5 text-2xl font-black leading-tight text-white">Never miss an update</h2>
      <p className="mt-2 text-sm leading-6 text-slate-300">Get notified when your lead is reviewed, a reward is credited or your withdrawal changes status.</p>
      <div className="mt-4 flex gap-2 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-slate-300"><ShieldCheck className="shrink-0 text-emerald-300" size={18}/> Your private bank and identity information stays inside SPL LEADX.</div>
      <button type="button" disabled={busy} onClick={async()=>{setBusy(true);await enableNativePush();setBusy(false);dismiss();}} className="mt-5 min-h-12 w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 font-black text-[#04190f]">Enable notifications</button>
      <button type="button" onClick={dismiss} className="mt-2 min-h-11 w-full text-sm font-semibold text-slate-300">Not now</button>
    </section>
  </div>;
}
