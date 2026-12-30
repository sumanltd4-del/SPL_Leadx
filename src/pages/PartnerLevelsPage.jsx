import { Gem, ShieldCheck, TrendingUp, Gift } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useInsight,Header,ReportState,panel,muted,Action } from "../components/intelligence/InsightKit";
import { LevelOverview,Milestone,LevelTimeline } from "../components/levels/LevelUI";
export default function PartnerLevelsPage(){
 const {user}=useAuth(),{data,error,loading,refresh}=useInsight("my_partner_level",user?.id);
 return <main className="mx-auto max-w-6xl space-y-5 pb-20 text-white"><Header title="Partner levels" subtitle="Build your verified earnings, unlock the next milestone and grow eligible future campaign rewards." icon={Gem} refresh={refresh} loading={loading}/>
 {(loading||error)&&<ReportState loading={loading} error={error} refresh={refresh}/>}
 {data&&!loading&&!error&&<>
 <LevelOverview report={data}/>
 <section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold text-white">Your level journey</h2><span className="text-xs text-slate-400">Lifetime milestones</span></div><LevelTimeline report={data}/><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{data.tiers.map(t=><Milestone key={t.level_code} tier={t} current={data.level.level_code} earned={data.lifetime_earned}/>)}</div></section>
 <div className="grid gap-4 lg:grid-cols-3"><section className={panel}><TrendingUp className="text-emerald-300" size={22}/><h2 className="mt-3 font-bold">Earn and advance</h2><p className={muted+" mt-2"}>Completed task and referral credits increase lifetime progress. Withdrawals do not reduce this measure. Tier upgrades never change previously submitted leads.</p></section><section className={panel}><Gift className="text-amber-300" size={22}/><h2 className="mt-3 font-bold">Level reward benefit</h2><p className={muted+" mt-2"}>{data.enabled_campaign_count} currently visible fixed-reward campaign(s) configured for tier bonuses. Bonus applies only to new accepted submissions in enabled campaigns and is paid after approval.</p><div className="mt-3"><Action to="/app/tasks">Explore campaigns</Action></div></section><section className={panel}><ShieldCheck className="text-sky-300" size={22}/><h2 className="mt-3 font-bold">Transparent reward rules</h2><p className={muted+" mt-2"}>No membership purchase, deposit or guaranteed income. Bonus is calculated on the fixed base reward, rounded to the nearest paise, and subject to lead approval. Variable campaigns use their existing review rule.</p></section></div>
 </>}
 </main>;
}
