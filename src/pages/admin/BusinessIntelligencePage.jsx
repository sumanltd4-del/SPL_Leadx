import { BarChart3, ClipboardList, Wallet, Users, Clock3, ShieldCheck, AlertTriangle, Activity } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useInsight, Header, ReportState, Metric, Action, panel, muted, money, number } from "../../components/intelligence/InsightKit";

export default function BusinessIntelligencePage(){
 const {user}=useAuth();
 const {data,loading,error,refresh}=useInsight("admin_business_intelligence",user?.id);
 const finance=data?.finance, leads=data?.leads, referrals=data?.referrals;
 const reviews=leads?Number(leads.approved)+Number(leads.rejected):0;
 return <main className="mx-auto max-w-7xl space-y-5 pb-12 text-white">
 <Header title="Business intelligence" subtitle="Live operational performance, ledger review and action queues. Read-only; no payments or messages are triggered." icon={BarChart3} refresh={refresh} loading={loading}/>
 {(loading||error)&&<ReportState loading={loading} error={error} refresh={refresh}/>}
 {data&&!loading&&!error&&<>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
 <Metric icon={ClipboardList} label="Submitted leads" value={number(leads.total)} detail={number(leads.approved)+" approved"}/>
 <Metric icon={Activity} label="Lead approval rate" value={reviews?Math.round(Number(leads.approved)/reviews*100)+"%":"—"} detail={number(reviews)+" approved or rejected"}/>
 <Metric icon={Users} label="Approved referrals" value={number(referrals.approved)} detail={number(referrals.total)+" total · "+number(referrals.eligible)+" eligible"}/>
 <Metric icon={Wallet} label="Wallet balance total" value={money(finance.stored_balance)} detail={number(finance.accounts)+" wallet accounts"}/>
 </div>
 <div className="grid gap-4 lg:grid-cols-2">
 <section className={panel}><h2 className="flex items-center gap-2 text-lg font-semibold"><Clock3 size={20} className="text-amber-300"/> Operational review queue</h2><p className={muted+" mt-2"}>Age-based reminders shown only inside the admin panel.</p>
 <div className="mt-4 divide-y divide-white/10">{[
  ["Open leads over 48h",leads.stale,"/admin/leads"],
  ["Unfinished withdrawals over 24h",data.queues.withdrawals,"/admin/withdrawals"],
  ["Open support without activity over 48h",data.queues.support,"/admin/support"],
 ].map(([label,value,to])=><div key={to} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm text-slate-300">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-white">{number(value)}</p></div><Action to={to}>Review</Action></div>)}</div></section>
 <section className={panel}><h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck size={20} className="text-emerald-300"/> Ledger reconciliation</h2><p className={muted+" mt-2"}>Completed credits minus debits, compared with stored wallet balances. Historical opening balances or adjustments may cause differences; this is not bank settlement.</p>
 <dl className="mt-5 space-y-3 text-sm">{[["Stored balance",money(finance.stored_balance)],["Completed net ledger",money(finance.ledger_net)],["Wallets with difference ≥ ₹0.01",number(finance.variance_accounts)],["Absolute variance",money(finance.absolute_variance)],["Ledger users without wallet",number(finance.orphan_ledger_accounts)]].map(([k,v])=><div key={k} className="flex justify-between gap-3"><dt className="text-slate-300">{k}</dt><dd className="text-right font-semibold tabular-nums">{v}</dd></div>)}</dl>
 <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-xs text-amber-200"><AlertTriangle size={16} className="shrink-0"/>{Number(finance.variance_accounts)||Number(finance.orphan_ledger_accounts)?"Differences require manual ledger review.":"No differences found by this comparison."}</div><div className="mt-4"><Action to="/admin/wallet">Open wallet reports</Action></div></section></div>
 <section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Campaign performance</h2><Action to="/admin/campaigns">Manage campaigns</Action></div><p className={muted+" mt-2"}>Top {data.campaigns.length} of {number(data.campaign_count)} by lead volume · Actual completed task credits linked to leads</p>
 {data.campaigns.length?<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-400"><tr>{["Campaign","Status","Submitted","Approved","Rejected","Task credits"].map(h=><th scope="col" key={h} className="p-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/10">{data.campaigns.map(c=><tr key={c.id}><th scope="row" className="max-w-[220px] break-words p-3 font-medium text-white">{c.title}</th><td className="p-3 capitalize text-slate-300">{c.status}</td><td className="p-3">{number(c.submitted)}</td><td className="p-3 text-emerald-300">{number(c.approved)}</td><td className="p-3">{number(c.rejected)}</td><td className="p-3 text-right font-semibold">{money(c.credited)}</td></tr>)}</tbody></table></div>:<p className="mt-4 text-sm text-slate-300">No campaigns found.</p>}</section>
 <section className={panel}><h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck size={20} className="text-sky-300"/> Database access review</h2><p className={muted+" mt-2"}>Public-schema SECURITY DEFINER functions: {number(data.security.public_definer_count)}. Executable by anonymous role: {number(data.security.anon_definer_count)}. Counts are monitoring signals, not a full security audit.</p><div className="mt-3"><Action to="/admin/monitor">Open system monitor</Action></div></section>
 <p className="text-xs text-slate-400">Report generated {new Date(data.generated_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST.</p>
 </>}
 </main>;
}
