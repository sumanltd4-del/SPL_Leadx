import { useState } from "react";
import { ArrowUpRight, CheckCircle2, ClipboardCheck, Clock3, ExternalLink, Info, LockKeyhole, RotateCcw, ShieldCheck } from "lucide-react";

const portal = "https://www.incometax.gov.in/iec/foportal/";
const help = "https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/verify-your-pan/verify-pan-UM";
const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const formatDate = value => value ? `${dateTime.format(new Date(value))} IST` : "";
const states = {
  not_submitted: { title: "Self-check not reported", tone: "text-slate-300 border-white/10 bg-white/5" },
  awaiting_review: { title: "Awaiting review", tone: "text-amber-200 border-amber-400/20 bg-amber-400/10" },
  reviewed: { title: "Report reviewed", tone: "text-sky-200 border-sky-400/20 bg-sky-400/10" },
  follow_up: { title: "Action requested", tone: "text-orange-200 border-orange-400/20 bg-orange-400/10" },
};

export default function ManualPanCheck({ ticket, loading, busy, onReport, providerReady }) {
  const [result, setResult] = useState("");
  const [consent, setConsent] = useState(false);
  const status = ticket?.manual_review_status;
  const state = states[status];
  if (!ticket || !state || ticket.pan_status === "verified" || (providerReady && status === "not_submitted")) return null;
  const eligible = Boolean(ticket.request_id) && ["required", "rejected"].includes(ticket.pan_status) && ["not_submitted", "follow_up"].includes(status);
  const noReport = status === "not_submitted";
  const reviewed = status === "reviewed" || status === "follow_up";
  async function submit(event) {
    event.preventDefault();
    if (!eligible || !consent || !["match", "issue"].includes(result) || busy || loading) return;
    if (await onReport(result === "match" ? "report_match" : "report_issue")) {
      setConsent(false);
      setResult("");
    }
  }
  return (
    <section className="overflow-hidden rounded-3xl border border-sky-300/15 bg-gradient-to-br from-[#102943] via-[#0b1b30] to-[#071321] shadow-lg" aria-labelledby="manual-pan-title">
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-sky-300/20 bg-sky-400/10 text-sky-200"><ShieldCheck size={24}/></span>
            <div><h2 id="manual-pan-title" className="text-lg font-extrabold">PAN self-check</h2><p className="text-xs text-slate-400">Income Tax Department · Free</p></div>
          </div>
          <span className={`rounded-full border px-3 py-1.5 text-xs font-bold ${state.tone}`} role="status">{state.title}</span>
        </div>
        <p className="text-sm leading-6 text-slate-300">Check whether your own PAN details match government records. Then report the outcome to SPL LEADX. The government service does not send a verification result back to this platform.</p>
        <div className="rounded-2xl border border-amber-300/20 bg-amber-400/5 p-4 text-sm leading-6 text-amber-100">
          <div className="flex items-start gap-2"><Info className="mt-1 shrink-0" size={17}/><span><strong>Not a completed KYC.</strong> A self-report or staff acknowledgement does not verify your identity, unlock face verification or change payout eligibility.</span></div>
        </div>
        <ol className="space-y-4 border-l border-white/10 pl-5 ml-2 text-sm">
          <li className="relative"><span className="absolute -left-[29px] top-0 grid size-5 place-items-center rounded-full bg-sky-300 text-[#061321] text-[11px] font-black">1</span><p className="font-semibold">Check your PAN privately</p><p className="mt-1 text-xs leading-5 text-slate-400">Open the official portal, choose Verify PAN Status, enter your own PAN, name, date of birth and mobile, then complete OTP there.</p></li>
          <li className="relative"><span className={`absolute -left-[29px] top-0 grid size-5 place-items-center rounded-full text-[11px] font-black ${noReport ? "bg-slate-700 text-slate-200" : "bg-sky-300 text-[#061321]"}`}>{noReport ? "2" : <CheckCircle2 size={14}/>}</span><p className="font-semibold">Report the outcome here</p><p className="mt-1 text-xs leading-5 text-slate-400">Only a match/issue selection and submission time are saved.</p>{ticket.manual_reported_at && <p className="mt-1 text-xs font-medium text-sky-200">{ticket.manual_result === "match_reported" ? "Match self-reported" : "Issue self-reported"} · {formatDate(ticket.manual_reported_at)}</p>}</li>
          <li className="relative"><span className={`absolute -left-[29px] top-0 grid size-5 place-items-center rounded-full text-[11px] font-black ${reviewed ? "bg-sky-300 text-[#061321]" : "bg-slate-700 text-slate-200"}`}>{reviewed ? <ClipboardCheck size={13}/> : "3"}</span><p className="font-semibold">Staff review and follow-up</p><p className="mt-1 text-xs leading-5 text-slate-400">{status === "follow_up" ? "Please repeat your private check and report the new outcome." : status === "reviewed" ? "The team has reviewed your self-report; provider verification remains pending." : "A team member can acknowledge the report or request another check."}</p>{ticket.manual_reviewed_at && <p className="mt-1 text-xs text-slate-400">{formatDate(ticket.manual_reviewed_at)}</p>}</li>
        </ol>
        <a href={portal} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sky-300 px-4 text-center text-sm font-black text-[#061321] hover:bg-sky-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200">Open official Verify PAN portal <ArrowUpRight size={18}/></a>
        <a href={help} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-sky-200 underline underline-offset-4">Official step-by-step guide <ExternalLink size={12}/></a>
        {!ticket.request_id && <p className="text-sm text-slate-300">Create a KYC request above before reporting your outcome.</p>}
        {eligible && <form onSubmit={submit} className="space-y-4 rounded-2xl border border-white/10 bg-black/20 p-4">
          <fieldset className="space-y-2" disabled={busy || loading}>
            <legend className="mb-2 text-sm font-bold">What did your check show?</legend>
            {[['match','My PAN is active and my details matched'],['issue','I could not confirm a match / the check failed']].map(([value,label])=><label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-5 ${result===value ? 'border-sky-300/40 bg-sky-300/10' : 'border-white/10 bg-white/5'}`}><input type="radio" name="pan-self-result" value={value} checked={result===value} onChange={()=>{setResult(value);setConsent(false);}} className="mt-1 accent-sky-300" required/><span>{label}</span></label>)}
          </fieldset>
          <label className="flex items-start gap-3 text-xs leading-5 text-slate-300"><input type="checkbox" required checked={consent} onChange={event=>setConsent(event.target.checked)} disabled={busy||loading} className="mt-1 accent-sky-300"/>I confirm that I am reporting my own check, and consent to SPL LEADX saving this outcome and time for staff review. This is not proof of identity.</label>
          <button type="submit" disabled={busy || loading || !consent || !result} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-sky-300/25 bg-sky-300/10 px-4 text-sm font-bold text-sky-100 disabled:opacity-40">{status === "follow_up" ? <RotateCcw size={17}/> : <ClipboardCheck size={17}/>} {busy ? "Submitting…" : status === "follow_up" ? "Report new outcome" : "Submit self-report"}</button>
        </form>}
        {status === "awaiting_review" && <p className="flex items-center gap-2 rounded-xl bg-white/5 p-3 text-xs text-amber-200"><Clock3 size={16} className="shrink-0"/> Your report is locked until reviewed. Refresh KYC status for updates.</p>}
      </div>
      <div className="flex items-start gap-3 border-t border-white/10 bg-black/20 px-5 py-4 text-xs leading-5 text-slate-300"><LockKeyhole size={17} className="mt-0.5 shrink-0 text-sky-200"/><span>Never share PAN, Aadhaar, OTP, date of birth or screenshots with SPL LEADX or through support chat.</span></div>
    </section>
  );
}
