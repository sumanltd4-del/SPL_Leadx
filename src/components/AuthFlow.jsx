import {useEffect,useRef} from "react";
import {Link} from "react-router-dom";
import {motion,AnimatePresence, useReducedMotion} from "framer-motion";
import {ArrowLeft,ArrowRight,LoaderCircle,ShieldCheck,Hexagon,Zap} from "lucide-react";
export const inputClass="w-full rounded-2xl border border-slate-700/80 bg-[#0b1c2b] px-4 py-4 text-base text-white outline-none placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 disabled:opacity-60";
export const secondary="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-white/[.035] px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-white/[.08] disabled:opacity-50";
export function Primary({children,busy=false,disabled=false,onClick,type="submit"}){
 return <button type={type} onClick={onClick} disabled={disabled||busy} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-4 font-bold text-[#031a1a] shadow-[0_12px_35px_-14px_#00dca5] transition hover:brightness-110 active:scale-[.985] disabled:cursor-not-allowed disabled:opacity-45">{busy?<LoaderCircle className="animate-spin" size={20}/>:<>{children}<ArrowRight size={19}/></>}</button>;
}
export function Brand(){return <Link to="/" className="inline-flex items-center gap-2.5 text-sm font-bold tracking-[.18em] text-amber-200"><span className="relative grid h-9 w-9 place-items-center rounded-xl border border-amber-300/40 bg-amber-300/10"><Hexagon size={24} strokeWidth={1.7}/><Zap className="absolute" size={13} fill="currentColor"/></span>SPL LEADX</Link>}
export function AuthFlow({step=0,total=0,title,description,icon:Icon=ShieldCheck,back,children,footer}){
 const reduced=useReducedMotion();const titleRef=useRef(null);
 useEffect(()=>{titleRef.current?.focus();},[step,title]);
 return <main className="relative isolate min-h-[100dvh] overflow-hidden bg-[#040c15] text-slate-100">
 <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_4%,#07504d55,transparent_43%),radial-gradient(ellipse_at_8%_80%,#07304755,transparent_44%)]"/>
 <div className="mx-auto flex min-h-[100dvh] w-full max-w-[520px] flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(22px,env(safe-area-inset-top))] sm:px-9 lg:max-w-[590px]">
 <header className="flex items-center justify-between gap-4 py-2"><Brand/>{back?<button type="button" onClick={back} className={secondary+" !min-h-10 !p-2.5"} aria-label="Go back"><ArrowLeft size={19}/></button>:<span className="flex items-center gap-1.5 text-xs font-medium text-emerald-300"><ShieldCheck size={16}/> Secure access</span>}</header>
 {total>0&&<div className="mt-8"><div className="mb-3 flex justify-between text-xs text-slate-400"><span>Account setup</span><span className="tabular-nums text-emerald-300">{step} / {total}</span></div><div className="flex gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}>{Array.from({length:total},(_,i)=><div key={i} className={"h-1.5 flex-1 rounded-full "+(i<step?"bg-emerald-400":"bg-slate-800")}/>)}</div></div>}
 <AnimatePresence mode="wait" initial={false}><motion.section key={title} initial={reduced?false:{opacity:0,x:18}} animate={{opacity:1,x:0}} exit={reduced?undefined:{opacity:0,x:-12}} transition={{duration:reduced?0:.22}} className="flex flex-1 flex-col justify-center py-9 sm:py-12">
 <div className="mb-6 inline-grid h-16 w-16 place-items-center self-start rounded-[22px] border border-emerald-300/25 bg-gradient-to-br from-emerald-400/20 to-cyan-400/5 text-emerald-300 shadow-[0_0_55px_-18px_#1fe3be]"><Icon size={31} strokeWidth={1.7}/></div>
 <h1 tabIndex={-1} ref={titleRef} className="mb-3 text-[clamp(2rem,8vw,2.7rem)] font-bold leading-[1.08] tracking-tight outline-none">{title}</h1>
 {description&&<p className="mb-8 max-w-md text-sm leading-6 text-slate-400 sm:text-base">{description}</p>}
 {children}</motion.section></AnimatePresence>
 <footer className="mt-auto border-t border-slate-800/80 pt-5 text-center text-xs leading-5 text-slate-500">{footer||<>Your information is protected. Never share your OTP or PIN.</>}</footer>
 </div></main>;
}
export function Notice({children,error=false}){return children?<p role={error?"alert":"status"} className={"rounded-xl border px-4 py-3 text-sm leading-5 "+(error?"border-rose-400/25 bg-rose-500/10 text-rose-200":"border-emerald-300/20 bg-emerald-400/5 text-emerald-200")}>{children}</p>:null}
export function CodeField({value,onChange,length=6,label="Verification code",pin=false,name="code"}){
 return <label className="block text-sm font-semibold text-slate-300">{label}<input name={name} aria-label={label} type={pin?"password":"text"} inputMode="numeric" autoComplete={pin?"off":"one-time-code"} pattern={pin?"[0-9]{6}":undefined} maxLength={length} value={value} onChange={e=>onChange(e.target.value.replace(/\D/g,"").slice(0,length))} className={inputClass+" mt-2 !text-center !text-3xl tracking-[.4em] tabular-nums"} required/></label>;
}
