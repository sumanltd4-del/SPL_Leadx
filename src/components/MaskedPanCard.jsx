import {BadgeCheck,CreditCard,LockKeyhole,ShieldCheck} from "lucide-react";
import {safePanMask} from "../utils/partnerCard";
const statusLabel={approved:"Approved · manual review",pending:"Awaiting review",rejected:"Correction required",expired:"Review expired",withdrawn:"Withdrawn"};
export default function MaskedPanCard({mask,status,name,reviewedAt}){
 const safe=safePanMask(mask);
 if(!safe)return null;
 const approved=status==="approved";
 return <section aria-label="Masked PAN details" className="relative isolate overflow-hidden rounded-[22px] border border-cyan-300/25 bg-gradient-to-br from-[#12444a] via-[#0c2639] to-[#071424] p-5 text-white shadow-[0_10px_35px_rgba(0,0,0,.24)]">
  <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full border border-cyan-100/10 shadow-[0_0_0_24px_rgba(165,243,252,.025),0_0_0_48px_rgba(165,243,252,.025),0_0_0_72px_rgba(165,243,252,.025)]"/>
  <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-center gap-3"><div className="grid size-11 shrink-0 place-items-center rounded-xl border border-cyan-200/20 bg-cyan-200/10 text-cyan-200"><CreditCard size={23}/></div><div><h3 className="text-base font-extrabold">PAN details</h3><p className="text-xs text-cyan-100/60">Protected identity record</p></div></div><span className={"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold "+(approved?"border-emerald-300/25 bg-emerald-300/10 text-emerald-200":"border-amber-200/20 bg-amber-200/10 text-amber-100")}>{approved?<BadgeCheck size={13}/>:<ShieldCheck size={13}/>} {statusLabel[status]||"Status unavailable"}</span></div>
  <div className="mt-7"><p className="mb-2 text-[10px] font-bold uppercase tracking-[.16em] text-cyan-100/55">Masked PAN number</p><p aria-label={"PAN ending "+safe.slice(-4)} className="break-all font-mono text-2xl font-semibold tracking-[.13em] text-white sm:text-3xl">{safe.slice(0,6)} <span className="text-cyan-100">{safe.slice(-4)}</span></p></div>
  <div className="mt-6 flex flex-wrap items-end justify-between gap-4">{name&&<div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-widest text-cyan-100/55">Name on document</p><p className="mt-1 break-words text-sm font-bold">{name}</p></div>}{reviewedAt&&<div><p className="text-[10px] font-bold uppercase tracking-widest text-cyan-100/55">Review date</p><p className="mt-1 text-sm">{new Date(reviewedAt).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric"})}</p></div>}</div>
  <div className="mt-5 flex gap-2 border-t border-white/10 pt-3 text-xs leading-5 text-cyan-100/65"><LockKeyhole size={15} className="mt-0.5 shrink-0"/> Private display · Full PAN is not shown. {approved?"SPL LEADX manual review, not government PAN validation.":""}</div>
 </section>;
}
