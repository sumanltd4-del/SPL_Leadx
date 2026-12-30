import { useRef,useState } from "react";
import { Gem, ShieldCheck, History } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import { useInsight,Header,ReportState,panel,muted,money,button } from "../../components/intelligence/InsightKit";
import { LevelBadge,toneFor } from "../../components/levels/LevelUI";
export default function PartnerLevelsAdminPage(){
 const {user}=useAuth(), {data,error,loading,refresh}=useInsight("admin_level_campaigns",user?.id);
 const [selected,setSelected]=useState(null),[message,setMessage]=useState(""),[saving,setSaving]=useState(false),lock=useRef(false);
 async function apply(){
  if(!selected||lock.current)return;
  const c=selected;lock.current=true;setSaving(true);setMessage("");
  try{
   const {data,error}=await supabase.rpc("admin_set_campaign_level_bonus",{p_campaign:c.id,p_enabled:!c.level_bonus_enabled,p_expected_enabled:c.level_bonus_enabled,p_expected_reward:c.reward_amount});
   if(error||data?.id!==c.id||data?.enabled!==!c.level_bonus_enabled)throw Error("Failed");
   setMessage("Campaign bonus setting saved.");setSelected(null);refresh();
  }catch{setSelected(null);setMessage("Setting was not changed or could not be confirmed. Refresh and review before retrying.");refresh();}
  finally{lock.current=false;setSaving(false);}
 }
 return <main className="mx-auto max-w-7xl space-y-5 pb-12 text-white">
 <Header title="Partner level management" subtitle="Manage campaign participation in the fixed-reward level program. Level upgrades are based on completed reward credits; existing lead snapshots remain unchanged." icon={Gem} refresh={()=>{if(!saving){setSelected(null);refresh();}}} loading={loading||saving}/>
 {!!message&&<p role="status" className={panel+" text-sm text-emerald-200"}>{message}</p>}
 {(loading||error)&&<ReportState loading={loading} error={error} refresh={refresh}/>}
 {data&&!loading&&!error&&<>
 <section className={panel}><h2 className="font-bold text-lg">Approved milestone schedule</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{data.tiers.map(t=><div key={t.level_code} className={"flex items-center gap-3 rounded-xl border p-3 "+toneFor(t.level_code).edge}><LevelBadge code={t.level_code} size="sm"/><div><p className={"font-bold "+toneFor(t.level_code).text}>{t.label}</p><p className="text-xs text-slate-300">{money(t.threshold)} · +{t.bonus_percent}%</p></div></div>)}</div><p className={muted+" mt-4"}>No automatic activation. At Diamond, maximum uplift is 8% of each enabled fixed base reward. Disable a campaign to stop bonuses for future leads; already locked amounts remain payable only after approval.</p></section>
 <section className={panel}><h2 className="font-bold text-lg">Campaign reward controls</h2><p className={muted+" mt-1"}>{data.enabled_count} enabled · Showing {data.campaigns.length} of {data.campaign_count} campaigns</p><div className="mt-4 divide-y divide-white/10">
 {data.campaigns.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1"><p className="break-words font-semibold">{c.title}</p><p className="mt-1 text-xs text-slate-400">{c.status} · {c.reward_type==="fixed"?money(c.reward_amount):"Variable reward"}</p>{c.level_bonus_enabled&&<p className="mt-1 text-xs text-emerald-300">Level bonus enabled</p>}</div><button className={button} disabled={saving||(!c.level_bonus_enabled&&c.reward_type!=="fixed")} onClick={()=>{setSelected(c);setMessage("");}}>{c.level_bonus_enabled?"Disable bonus":c.reward_type==="fixed"?"Enable bonus":"Not eligible"}</button></div>)}
 </div>{selected&&<div role="region" aria-label="Confirm campaign bonus change" className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/5 p-4"><h3 className="font-bold text-amber-100">{selected.level_bonus_enabled?"Disable":"Enable"} level bonus?</h3><p className="mt-2 text-sm text-slate-300">{selected.title} · Base {money(selected.reward_amount)}. {selected.level_bonus_enabled?"Future submissions will receive the base reward. Already locked bonuses remain unchanged.":"Future approved leads can earn up to 8% more according to the partner level at submission. Existing leads are not modified."}</p><div className="mt-4 flex flex-wrap gap-2"><button className={button} disabled={saving} onClick={apply}>{saving?"Saving…":"Confirm change"}</button><button className={button} disabled={saving} onClick={()=>setSelected(null)}>Cancel</button></div></div>}</section>
 <section className={panel}><h2 className="flex items-center gap-2 text-lg font-bold"><History size={20} className="text-amber-300"/> Bonus settings activity</h2><p className={muted+" mt-1"}>Latest 20 authorized configuration changes.</p>{data.audit.length?<div className="mt-3 divide-y divide-white/10">{data.audit.map(a=><div key={a.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><div>{a.campaign_title}<p className="text-xs text-slate-400">{new Date(a.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</p></div><span className={a.enabled?"text-emerald-300":"text-slate-300"}>{a.enabled?"Enabled":"Disabled"}</span></div>)}</div>:<p className="mt-4 text-sm text-slate-400">No bonus-setting changes yet.</p>}</section>
 <div className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={16}/> Bonus controls cannot create payments or modify approved reward history.</div>
 </>}
 </main>;
}
