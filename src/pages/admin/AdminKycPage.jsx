import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, Clock3, RefreshCw, ShieldCheck, ArrowLeft, ArrowRight, CircleAlert, CheckCircle2, RotateCcw, ChevronDown } from "lucide-react";
import DocumentKycReview from "../../components/DocumentKycReview";
import { supabase } from "../../lib/supabase";

const filters = [["all","All requests"],["awaiting_review","Awaiting review"],["reviewed","Reviewed"],["follow_up","Follow-up"]];
const states = {
  not_submitted: ["No self-report","border-white/10 bg-white/5 text-slate-300"],
  awaiting_review: ["Awaiting review","border-amber-300/20 bg-amber-300/10 text-amber-200"],
  reviewed: ["Report reviewed","border-sky-300/20 bg-sky-300/10 text-sky-200"],
  follow_up: ["Follow-up requested","border-orange-300/20 bg-orange-300/10 text-orange-200"],
};
const fmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const date = value => value ? fmt.format(new Date(value)) + " IST" : "—";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300";
function Badge({ status }) {
  return <span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${status === "verified" ? "border-emerald-300/20 bg-emerald-300/10 text-emerald-200" : "border-white/10 bg-white/5 text-slate-300"}`}>{status}</span>;
}
export default function AdminKycPage() {
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const mutation = useRef(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    async function load() {
      try {
        const { data, error } = await supabase.rpc("spl_kyc_admin_review", { p_filter: filter, p_offset: page * 20 }).abortSignal(controller.signal);
        if (error || !Array.isArray(data)) throw new Error();
        if (active) setRows(data);
      } catch {
        if (active) { setRows([]); setError("Could not load the queue. Refresh to retry."); }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; controller.abort(); };
  }, [filter, page, revision]);

  function switchPage(next, nextFilter = filter) {
    setNotice("");
    setLoading(true);
    setFilter(nextFilter);
    setPage(next);
    setRevision(n => n + 1);
  }

  async function act(row, action) {
    if (loading || mutation.current) return;
    mutation.current = true;
    setPending(true);
    setNotice("");
    setError("");
    try {
      const { data, error } = await supabase.rpc("spl_kyc_admin_review", {
        p_offset: page * 20, p_filter: filter, p_action: action, p_request_id: row.request_id,
        p_reported_at: action === "acknowledge" ? null : row.manual_reported_at,
      });
      if (error || !Array.isArray(data)) throw new Error();
      setRows(data);
      setNotice(action === "acknowledge" ? "Request acknowledged." : action === "reviewed" ? "Self-report marked reviewed. Identity remains unverified." : "A new self-check was requested.");
      if (!data.length && page > 0) { setLoading(true); setPage(0); }
    } catch {
      setError("Could not confirm the action. Refresh the queue before retrying.");
    } finally {
      mutation.current = false;
      setPending(false);
    }
  }
  const visible = rows.slice(0,20);
  const disabled = loading || pending;
  return (
    <section className="space-y-5 text-slate-100">
      <DocumentKycReview />
      <details className="group rounded-2xl border border-white/10 bg-[#07152c] p-4 sm:p-5">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 [&::-webkit-details-marker]:hidden">
          <span>Legacy self-report requests</span><ChevronDown size={18} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180"/>
        </summary>
        <div className="mt-4 space-y-5">
      <div className="overflow-hidden rounded-3xl border border-sky-300/15 bg-gradient-to-br from-[#12334e] via-[#0c2037] to-[#07152c] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-sky-300/20 bg-sky-300/10 text-sky-200"><ShieldCheck size={26}/></span>
            <div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Self-report queue</h1><p className="mt-1 text-sm text-slate-300">Older requests, separate from document verification.</p></div>
          </div>
          <button className={button} disabled={disabled} onClick={() => switchPage(0)}><RefreshCw size={16} className={loading ? "animate-spin" : ""}/>Refresh</button>
        </div>
        <div className="mt-5 flex gap-3 rounded-2xl border border-amber-300/20 bg-amber-400/5 p-4 text-sm leading-6 text-amber-100"><CircleAlert size={19} className="mt-1 shrink-0"/><p><strong>Review is not verification.</strong> A self-reported match is not government-confirmed KYC. These actions never change PAN or face verification, wallet or payout eligibility. Do not request documents or OTPs through the self-report queue.</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[[ClipboardCheck,"Requests on this page",visible.length],[Clock3,"Awaiting review on page",visible.filter(r=>r.manual_review_status === "awaiting_review").length],[CheckCircle2,"Reviewed on page",visible.filter(r=>r.manual_review_status === "reviewed").length]].map(([Icon,label,count])=>(
            <div key={label} className="rounded-2xl border border-white/10 bg-black/15 p-4"><Icon size={19} className="mb-3 text-sky-200"/><p className="text-2xl font-extrabold tabular-nums">{loading || error ? "—" : count}</p><p className="mt-1 text-xs text-slate-300">{label}</p></div>
          ))}
        </div>
      </div>
      <div className="rounded-3xl border border-white/10 bg-[#07152c] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Request queue</h2><p className="text-xs text-slate-400">Pending reports first</p></div>
        <div className="my-4 flex flex-wrap gap-2" aria-label="Filter KYC requests">
          {filters.map(([value,label])=><button key={value} type="button" aria-pressed={filter===value} disabled={disabled} className={`min-h-10 rounded-xl border px-3 text-xs font-bold disabled:opacity-50 ${filter===value ? "border-sky-300/30 bg-sky-300/15 text-sky-100" : "border-white/10 bg-white/5 text-slate-300"}`} onClick={()=>switchPage(0,value)}>{label}</button>)}
        </div>
        {notice && <p role="status" className="mb-4 rounded-xl border border-sky-300/20 bg-sky-300/10 p-3 text-sm text-sky-100">{notice}</p>}
        {error && <p role="alert" className="mb-4 rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-200">{error}</p>}
        {loading ? <div role="status" className="py-12 text-center text-sm text-slate-400">Loading requests…</div> : !error && visible.length===0 ? <div className="py-12 text-center text-sm text-slate-400">No requests match this filter.</div> : (
          <ul className="space-y-3">
            {visible.map(row=>{
              const state = states[row.manual_review_status] || states.not_submitted;
              const report = row.manual_result === "match_reported" ? "Match self-reported" : row.manual_result === "issue_reported" ? "Issue self-reported" : "Not reported";
              return <li key={row.request_id} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="font-bold [overflow-wrap:anywhere]">{row.member_code || "Member"} · {row.request_id.slice(0,8).toUpperCase()}</p><p className="mt-1 text-xs text-slate-400">Requested {date(row.requested_at)}</p></div><span className={`rounded-full border px-3 py-1.5 text-xs font-bold ${state[1]}`}>{state[0]}</span></div>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-black/15 p-3"><p className="text-xs font-semibold text-slate-400">Provider verification</p><div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>PAN</span><Badge status={row.pan_status}/><span className="ml-1">Face</span><Badge status={row.face_status}/></div><p className="mt-2 text-xs text-slate-400">Acknowledged: {date(row.acknowledged_at)}</p></div>
                  <div className="rounded-xl border border-white/10 bg-black/15 p-3"><p className="text-xs font-semibold text-slate-400">Self-report (not identity proof)</p><p className="mt-2 text-sm font-semibold">{report}</p><p className="mt-1 text-xs leading-5 text-slate-400">Submitted: {date(row.manual_reported_at)}<br/>Last review: {date(row.manual_reviewed_at)}</p></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {!row.acknowledged_at && <button className={button} disabled={disabled || Boolean(error)} onClick={()=>act(row,"acknowledge")}>Acknowledge request</button>}
                  {row.manual_review_status==="awaiting_review" && <><button className={button+" border-sky-300/30 bg-sky-300/10 text-sky-100"} disabled={disabled || Boolean(error)} onClick={()=>act(row,"reviewed")}><ClipboardCheck size={16}/>Mark report reviewed</button><button className={button} disabled={disabled || Boolean(error)} onClick={()=>act(row,"follow_up")}><RotateCcw size={16}/>Request another check</button></>}
                </div>
              </li>;
            })}
          </ul>
        )}
        <div className="mt-5 flex items-center justify-between gap-2"><button className={button} disabled={disabled || page===0} onClick={()=>switchPage(page-1)}><ArrowLeft size={16}/>Previous</button><span className="text-xs text-slate-400">Page {page+1}</span><button className={button} disabled={disabled || rows.length<=20 || Boolean(error)} onClick={()=>switchPage(page+1)}>Next<ArrowRight size={16}/></button></div>
      </div>
        </div>
      </details>
    </section>
  );
}
