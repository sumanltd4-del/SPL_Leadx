import { useState,useEffect } from "react";
import { Link } from "react-router-dom";
import { Shield, Crown, Gem, Award, ChevronRight, Lock, CheckCircle2, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { money,panel,muted,useInsight } from "../intelligence/InsightKit";

const tones={
 silver:{icon:Shield, text:"text-slate-200",edge:"border-slate-300/40",plate:"from-slate-500 via-slate-100 to-slate-500",bg:"from-slate-600/25 via-[#111e2f] to-[#0c1728]",glow:"shadow-slate-400/20",line:"from-slate-400 to-slate-100"},
 gold:{icon:Crown,text:"text-amber-200",edge:"border-amber-300/40",plate:"from-amber-700 via-amber-200 to-amber-500",bg:"from-amber-500/20 via-[#131d2a] to-[#0c1728]",glow:"shadow-amber-400/25",line:"from-amber-600 to-amber-200"},
 platinum:{icon:Award,text:"text-cyan-200",edge:"border-cyan-300/40",plate:"from-slate-500 via-cyan-100 to-cyan-500",bg:"from-cyan-400/20 via-[#0e2332] to-[#0c1728]",glow:"shadow-cyan-400/25",line:"from-cyan-500 to-cyan-100"},
 diamond:{icon:Gem,text:"text-violet-200",edge:"border-violet-300/40",plate:"from-indigo-700 via-violet-100 to-sky-400",bg:"from-violet-500/20 via-[#18203a] to-[#0c1728]",glow:"shadow-violet-400/25",line:"from-indigo-400 to-fuchsia-300"},
};
export const toneFor=code=>tones[code]||tones.silver;
export function LevelBadge({code,size="md"}) {
 const t=toneFor(code),Icon=t.icon;
 return <span aria-hidden="true" className={"relative flex shrink-0 items-center justify-center rounded-[27%] border bg-gradient-to-br p-1 shadow-lg "+t.edge+" "+t.plate+" "+t.glow+" "+(size==="lg"?"h-24 w-24 sm:h-28 sm:w-28":size==="sm"?"h-10 w-10":"h-16 w-16")}>
 <span className="flex h-full w-full items-center justify-center rounded-[24%] border border-white/20 bg-gradient-to-br from-[#243247] to-[#080e19]"><Icon className={t.text+" drop-shadow-md"} strokeWidth={1.7} size={size==="lg"?45:size==="sm"?20:30}/></span>
 <span className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border border-white/30 bg-[#0a1220] p-1 text-white"><Sparkles size={size==="lg"?14:10}/></span></span>;
}
export function levelProgress(report){
 const current=Number(report.level.threshold),next=report.next?Number(report.next.threshold):null,earned=Number(report.lifetime_earned);
 return next===null?100:Math.max(0,Math.min(100,(earned-current)/(next-current)*100));
}
export function Progress({report}){
 const t=toneFor(report.level.level_code),p=levelProgress(report);
 return <div><div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-300"><span>{money(report.level.threshold)}</span><span>{report.next?money(report.next.threshold):"Highest level"}</span></div><div role="progressbar" aria-label={report.next?"Progress to "+report.next.label:"Diamond achieved"} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/40"><div className={"h-full rounded-full bg-gradient-to-r "+t.line} style={{width:p+"%"}}/></div></div>;
}
export function LevelOverview({report}){
 const tier=report.level,t=toneFor(tier.level_code);
 return <section className={"relative overflow-hidden rounded-3xl border bg-gradient-to-br p-5 shadow-xl shadow-black/20 sm:p-7 "+t.edge+" "+t.bg}>
 <div className="flex flex-wrap items-center gap-5"><LevelBadge code={tier.level_code} size="lg"/><div className="min-w-0 flex-1"><p className="text-xs font-medium text-slate-300">Your current partner level</p><h2 className={"mt-1 text-3xl font-black tracking-tight sm:text-4xl "+t.text}>{tier.label}</h2><p className="mt-2 text-sm text-slate-300">{tier.bonus_percent?("+"+tier.bonus_percent+"% on enabled fixed-reward campaigns"):"Base campaign rewards"}</p></div></div>
 <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2"><div><p className="text-xs text-slate-400">Lifetime verified earnings</p><p className="mt-1 break-words text-2xl font-bold text-white tabular-nums">{money(report.lifetime_earned)}</p></div><div><p className="text-xs text-slate-400">{report.next?"Next milestone · "+report.next.label:"Milestone complete"}</p><p className="mt-1 text-lg font-bold text-white">{report.next?money(Math.max(0,Number(report.next.threshold)-Number(report.lifetime_earned)))+" to go":"Diamond achieved"}</p><Progress report={report}/></div></div>
 <p className="mt-4 text-xs text-slate-400">Includes completed task and referral rewards; pending rewards and withdrawal refunds do not count.</p>
 </section>;
}
export function LevelMiniCard(){
 const {user}=useAuth();
 const {data,error,loading,refresh}=useInsight("my_partner_level",user?.id);
 if(loading)return <div role="status" className={panel+" text-sm text-slate-400"}>Loading partner level…</div>;
 if(error||!data)return <div className={panel+" flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300"}><span>Partner level unavailable</span><button onClick={refresh} className="text-emerald-300">Retry</button></div>;
 const t=toneFor(data.level.level_code);
 return <Link to="/app/levels" className={"block rounded-2xl border bg-gradient-to-br p-4 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-emerald-300 sm:p-5 "+t.edge+" "+t.bg}>
 <div className="flex items-center gap-3"><LevelBadge code={data.level.level_code}/><div className="min-w-0 flex-1"><p className="text-xs text-slate-400">Partner level</p><p className={"text-xl font-bold "+t.text}>{data.level.label}</p><p className="text-xs text-slate-300">{data.level.bonus_percent?("+"+data.level.bonus_percent+"% on enabled campaigns"):"Unlock reward bonuses as you grow"}</p></div><ChevronRight size={20} className={t.text}/></div>
 <div className="mt-4"><Progress report={data}/><p className="mt-2 text-xs text-slate-300">{data.next?money(Number(data.next.threshold)-Number(data.lifetime_earned))+" to "+data.next.label:"All milestones achieved"}</p></div></Link>;
}
export function LevelTimeline({report}){
 const current=report.tiers.findIndex(t=>t.level_code===report.level.level_code);
 const finish=report.next?Math.min(100,(current+levelProgress(report)/100)/(report.tiers.length-1)*100):100;
 return <div className="relative mt-5 pb-1">
  <div aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-[13px] h-1.5 rounded-full bg-slate-700/80"><div className="h-full rounded-full bg-gradient-to-r from-slate-200 via-amber-300 to-violet-300" style={{width:finish+"%"}}/></div>
  <ol aria-label="Partner level milestones" className="relative grid grid-cols-4 gap-1">
   {report.tiers.map(t=>{const active=t.level_code===report.level.level_code,done=Number(report.lifetime_earned)>=Number(t.threshold),tone=toneFor(t.level_code);return <li key={t.level_code} aria-current={active?"step":undefined} className="flex min-w-0 flex-col items-center text-center"><span className={"flex h-8 w-8 items-center justify-center rounded-full border-2 "+(active?tone.edge+" bg-emerald-300 text-[#091320] ring-4 ring-emerald-300/15":done?"border-emerald-300 bg-[#17362d] text-emerald-200":"border-slate-600 bg-[#121e30] text-slate-400")}>{done?<CheckCircle2 size={17}/>:<Lock size={13}/>}</span><span className={"mt-2 text-xs font-semibold "+(done?tone.text:"text-slate-400")}>{t.label}</span></li>})}
  </ol>
 </div>;
}
export function Milestone({tier,current,earned}){
 const t=toneFor(tier.level_code),achieved=Number(earned)>=Number(tier.threshold),active=current===tier.level_code;
 return <div className={"relative flex h-full flex-col items-start gap-3 rounded-2xl border p-4 sm:p-5 "+(active?t.edge+" bg-gradient-to-br "+t.bg:"border-white/10 bg-[#0c1728]")}>
 <div className="flex w-full items-center justify-between gap-2"><LevelBadge code={tier.level_code}/>{active?<span className="rounded-full bg-emerald-300/10 px-2 py-1 text-xs font-semibold text-emerald-200">Current</span>:achieved?<CheckCircle2 className="text-emerald-300" size={19}/>:<Lock className="text-slate-400" size={16}/>}</div>
 <div><h3 className={"text-xl font-bold "+t.text}>{tier.label}</h3><p className="mt-1 text-sm text-slate-300">{money(tier.threshold)} lifetime earnings</p></div>
 <p className={"text-2xl font-black tabular-nums "+t.text}>+{tier.bonus_percent}%</p>
 <p className="text-xs text-slate-400">{tier.bonus_percent?"Eligible fixed campaign reward uplift":"Base campaign reward"}</p>
 <p className="mt-auto pt-2 text-xs text-slate-400">{tier.achieved_at?"Reached "+new Date(tier.achieved_at).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",year:"numeric"}):achieved?"Unlocked":"Not unlocked yet"}</p>
 </div>;
}
export function CampaignLevelQuote({campaignId,enabled}){
 const {user}=useAuth();const [state,setState]=useState({key:null,data:null,error:false});
 const key=enabled&&user?.id&&campaignId?user.id+":"+campaignId:null;
 useEffect(()=>{if(!key)return;const c=new AbortController();(async()=>{try{const {data,error}=await supabase.rpc("my_level_campaign_bonus",{p_campaign:campaignId}).abortSignal(c.signal);if(!c.signal.aborted)setState({key,data:error?null:data,error:!!error});}catch{if(!c.signal.aborted)setState({key,data:null,error:true});}})();return()=>c.abort();},[key,campaignId]);
 if(!key)return null;
 if(state.key!==key)return <p role="status" className="mt-3 text-xs text-slate-400">Checking your level bonus…</p>;
 if(state.error)return <p className="mt-3 text-xs text-amber-300">Bonus preview unavailable. Final eligible fixed reward is calculated at submission.</p>;
 if(!state.data?.enabled)return null;
 const q=state.data;
 return <div className="mt-3 rounded-xl border border-emerald-300/20 bg-emerald-300/5 p-3"><div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-emerald-200"><LevelBadge code={q.level} size="sm"/>{q.label} level · +{q.rate}%</div><p className="mt-2 text-xs text-slate-300">Base {money(q.base)} + bonus {money(q.bonus)}</p><p className="mt-1 font-bold text-emerald-200">Estimated total: {money(q.total)}</p><p className="mt-2 text-[11px] leading-relaxed text-slate-400">Level and eligible fixed amount lock at submission; payment only after approval.</p></div>;
}
