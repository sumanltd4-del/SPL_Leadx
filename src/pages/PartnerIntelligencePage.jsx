import { useRef, useState } from "react";
import { Activity, TrendingUp, Target, Users, ClipboardList, Gift, Clock3, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { LevelMiniCard } from "../components/levels/LevelUI";
import { supabase } from "../lib/supabase";
import { useInsight, Header, ReportState, Metric, Action, panel, muted, money, number, monthLabel, button } from "../components/intelligence/InsightKit";

function Goal({report,onSaved}) {
 const [input,setInput]=useState(String(report.target||""));
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const lock=useRef(false);
 const target=Number(report.target);
 const pct=target>0?Math.min(100,Math.max(0,Number(report.earned)/target*100)):0;
 async function save(e){
  e.preventDefault(); if(lock.current) return;
  const v=Number(input);
  if(!input.trim()||!/^(?:\d+)(?:\.\d{1,2})?$/.test(input)||!Number.isFinite(v)||v<0||v>1000000){setNotice("Enter ₹0 to ₹10,00,000, with up to two decimal places.");return;}
  lock.current=true;setSaving(true);setNotice("");
  try{
   const {data,error}=await supabase.rpc("my_set_monthly_goal",{p_target:v});
   if(error||Number(data?.target_amount)!==v||!data?.month)throw Error("Save failed");
   onSaved();
  }catch{setNotice("Could not save your target. Please try again.");}
  finally{lock.current=false;setSaving(false);}
 }
 return <section className={panel+" bg-gradient-to-br from-[#12332c] via-[#0c1728] to-[#0c1728]"}>
  <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-lg font-semibold text-white"><Target className="text-emerald-300" size={21}/> Monthly earning goal</h2><span className="text-sm text-emerald-200">{monthLabel(report.month)} · IST</span></div>
  <p className="mt-5 text-3xl font-bold text-white tabular-nums">{money(report.earned)} <span className="text-base font-medium text-slate-300">{target>0?"of "+money(target):"earned"}</span></p>
  <div className="mt-4 h-3 overflow-hidden rounded-full bg-black/40" role="progressbar" aria-label="Monthly goal progress" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" style={{width:pct+"%"}}/></div>
  <p className="mt-2 text-sm text-slate-300">{target>0?(pct>=100?"Goal reached!":money(Math.max(0,target-Number(report.earned)))+" to reach your goal"):"Set a personal target to track progress."}</p>
  <form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={save}><label className="min-w-0 flex-1 text-sm text-slate-300">Target (₹)
  <input required type="number" min="0" max="1000000" step="0.01" value={input} onChange={e=>setInput(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-white focus:outline-2 focus:outline-emerald-300"/></label><button className={button} disabled={saving}>{saving?"Saving…":"Save target"}</button></form>
  {notice&&<p role="alert" className="mt-2 text-sm text-amber-200">{notice}</p>}<p className="mt-3 text-xs text-slate-400">Personal planning only. Set 0 to remove the current target. This does not change your wallet or guarantee earnings.</p>
 </section>;
}
function History({history}){
 const max=Math.max(1,...history.map(x=>Number(x.amount)));
 return <section className={panel}><h2 className="text-lg font-semibold text-white">Six-month earnings</h2><p className={muted+" mt-1"}>Completed task and referral credits · IST</p>
 <div className="mt-5 space-y-3">{history.map(row=><div key={row.month} className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-2 text-xs sm:text-sm">
 <span className="text-slate-300">{monthLabel(row.month)}</span><div className="h-4 rounded bg-white/5"><div className="h-full rounded bg-gradient-to-r from-sky-500 to-emerald-300" style={{width:Math.max(0,Number(row.amount)/max*100)+"%"}}/></div><span className="font-medium text-white tabular-nums">{money(row.amount)}</span></div>)}</div>
 <p className="mt-4 text-xs text-slate-400">Withdrawal refunds are excluded.</p></section>;
}
export default function PartnerIntelligencePage(){
 const {user}=useAuth();
 const {data,loading,error,refresh}=useInsight("my_partner_intelligence",user?.id);
 const leads=data?.leads; const referrals=data?.referrals;
 const reviewed=leads?Number(leads.approved)+Number(leads.rejected):0;
 return <main className="mx-auto max-w-6xl space-y-5 pb-20 text-white">
 <Header title="Partner intelligence" subtitle="Understand your progress, set an earning target and discover relevant live campaigns." icon={Activity} refresh={refresh} loading={loading}/>
 {(loading||error)&&<ReportState loading={loading} error={error} refresh={refresh}/>}
 {data&&!loading&&!error&&<>
 <LevelMiniCard/>
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
 <Metric icon={TrendingUp} label="Earned this month" value={money(data.earned)} detail="Completed reward credits only"/>
 <Metric icon={ClipboardList} label="Approved leads" value={number(leads.approved)} detail={number(leads.total)+" submitted in total"}/>
 <Metric icon={CheckCircle2} label="Approval rate" value={reviewed?Math.round(Number(leads.approved)/reviewed*100)+"%":"—"} detail={number(reviewed)+" approved or rejected leads"}/>
 <Metric icon={Users} label="Approved referrals" value={number(referrals.approved)} detail={number(referrals.total)+" referrals in total"}/>
 </div>
 <div className="grid gap-4 lg:grid-cols-2"><Goal key={user.id+data.month+data.target} report={data} onSaved={refresh}/><History history={data.history}/></div>
 <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
 <section className={panel}><div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg font-semibold text-white">Recommended campaigns</h2><Action to="/app/tasks">Explore all</Action></div><p className={muted+" mt-1"}>Rule-based suggestions from your live marketplace, not guaranteed availability or earnings.</p>
 <div className="mt-4 divide-y divide-white/10">{data.recommendations.length?data.recommendations.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1"><p className="break-words font-semibold text-white">{c.title}</p><p className="mt-1 text-xs text-slate-400">{[c.provider,c.category].filter(Boolean).join(" · ")}</p><p className="mt-2 text-xs text-emerald-300">{c.reason}</p></div><div className="text-right"><p className="mb-2 text-sm font-semibold">{c.reward_type==="fixed"?money(c.reward_amount):"Variable reward"}</p><Action to={"/app/tasks/"+c.id}>View task</Action></div></div>):<p className="py-5 text-sm text-slate-300">No matching campaigns right now. Check the marketplace for updates.</p>}</div></section>
 <div className="space-y-4"><section className={panel}><h2 className="flex gap-2 text-lg font-semibold"><Clock3 size={20} className="text-amber-300"/> Review reminders</h2><p className="mt-4 text-3xl font-bold">{number(leads.stale)}</p><p className={muted+" mt-2"}>Your open leads submitted over 48 hours ago. This is a review signal, not a promised response time.</p><div className="mt-4"><Action to="/app/leads">Track leads</Action></div></section>
 <section className={panel}><h2 className="flex gap-2 text-lg font-semibold"><Gift size={20} className="text-emerald-300"/> Referral progress</h2><p className="mt-4 text-sm text-slate-300">{number(referrals.eligible)} eligible · {number(referrals.approved)} approved · {number(referrals.rejected)} rejected</p><div className="mt-4"><Action to="/app/referrals">Referral activity</Action></div></section></div></div>
 </>}
 </main>;
}
