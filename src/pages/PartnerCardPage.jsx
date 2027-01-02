import { isNative, saveNativeCard, shareNativeCard } from "@spl-platform";
import {useCallback,useEffect,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {ArrowLeft,BadgeCheck,CheckCircle2,Copy,Download,FileText,IdCard,LockKeyhole,RefreshCw,Share2,ShieldCheck,ChevronRight,Mail,Smartphone,MapPin} from "lucide-react";
import {useAuth} from "../context/AuthContext";
import {supabase} from "../lib/supabase";
import {cardPng,cardPdf,downloadBlob,renderPartnerCard,verifiedCardResponse,formatCardId,formatMemberDate,CARD_VERIFY_URL} from "../utils/partnerCard";

const panel="rounded-3xl border border-cyan-200/15 bg-[#0a1b2b] p-4 sm:p-6";
const btn="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.06] px-4 py-3 text-sm font-bold text-white hover:border-cyan-200/40 disabled:cursor-not-allowed disabled:opacity-40";
const primary=btn+" !bg-emerald-300 !text-slate-950 !border-emerald-300";
const items=[
 {key:"email",title:"Email verification",description:"Confirmed email matches your account",icon:Mail,to:"/app/profile/personal"},
 {key:"mobile",title:"Mobile verification",description:"Account-bound mobile confirmation",icon:Smartphone,to:"/app/profile/personal"},
 {key:"identity",title:"Document KYC & verified name",description:"Approved PAN document and selfie review",icon:ShieldCheck,to:"/app/profile/kyc"},
 {key:"address",title:"Residential address",description:"Independently reviewed address",icon:MapPin,to:"/app/profile/personal"},
];
async function getStatus(uid,action){
 const {data,error}=await supabase.rpc("spl_partner_card",{p_action:action});
 if(error)throw new Error("Card eligibility could not be confirmed. Check your session and try again.");
 return verifiedCardResponse(data,uid);
}
function CardArtwork({card}){
 const ref=useRef(null),[failed,setFailed]=useState(false);
 useEffect(()=>{try{renderPartnerCard(ref.current,card);setFailed(false);}catch{setFailed(true);}},[card.id,card.name,card.joined_at]);
 return <div className="overflow-hidden rounded-[23px] border border-[#d7ba72]/40 bg-[#0b0b0b] shadow-2xl shadow-black/40 sm:rounded-[32px]">
  <canvas ref={ref} role="img" aria-label={"SPL LEADX digital partner card for "+card.name+". Verified. Joined "+formatMemberDate(card.joined_at)+"."} className="block h-auto w-full" hidden={failed}/>
  {failed&&<div className="p-6 text-slate-100"><h2 className="text-xl font-bold">SPL LEADX · Verified partner</h2><p className="mt-4 break-words">{card.name}</p><p className="mt-2 text-sm">Joined {formatMemberDate(card.joined_at)}</p><p className="mt-3 text-xs text-slate-300">Card preview unavailable on this browser. Try another supported browser.</p></div>}
 </div>;
}
function MemberCardWorkspace({uid}){
 const [state,setState]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(""),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const live=useRef(false),seq=useRef(0),lock=useRef(false);
 const refresh=useCallback(async()=>{
  if(lock.current||!uid)return;const request=++seq.current;setLoading(true);setError("");setNotice("");
  try{
   let result=await getStatus(uid,"status");
   if(!live.current||request!==seq.current)return;
   // Automatic, idempotent first issuance only for eligibility-confirmed members.
   if(result.eligible&&!result.card)result=await getStatus(uid,"issue");
   if(live.current&&request===seq.current)setState(result);
  }catch{if(live.current&&request===seq.current){setState(null);setError("Unable to confirm your Partner Card. Please refresh or sign in again.");}}
  finally{if(live.current&&request===seq.current)setLoading(false);}
 },[uid]);
 useEffect(()=>{
  live.current=true;refresh();
  const visible=()=>{if(!document.hidden&&!lock.current)refresh();};
  window.addEventListener("focus",visible);document.addEventListener("visibilitychange",visible);
  return()=>{live.current=false;++seq.current;window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible);};
 },[refresh]);
 async function action(kind){
  if(lock.current||loading||!state?.card)return;
  const previous=state.card;lock.current=true;setBusy(kind);setError("");setNotice("");
  try{
   const {data,error}=await supabase.auth.getUser();
   if(error||data?.user?.id!==uid){if(live.current)setState(null);throw new Error("Your account changed. Sign in again.");}
   let latest;try{latest=await getStatus(uid,"status");}catch(e){if(live.current)setState(null);throw e;}
   if(!live.current)return;
   setState(latest);
   if(!latest.eligible||!latest.card||latest.card.id!==previous.id)throw new Error("Your card status changed. Refresh to confirm current eligibility.");
   const card=latest.card;
   if(kind==="copy"){
    if(!navigator.clipboard?.writeText)throw new Error("Copy is unavailable. You can select your card ID below.");
    await navigator.clipboard.writeText(formatCardId(card.id));
    if(live.current)setNotice("Card ID copied.");
   }else if(kind==="verifyLink"){
    if(!navigator.clipboard?.writeText)throw new Error("Copy is unavailable. Open the verification page below.");
    await navigator.clipboard.writeText(CARD_VERIFY_URL+"?card="+encodeURIComponent(card.id));
    if(live.current)setNotice("Verification link copied. The recipient also enters the name printed on the card.");
   }else{
    const blob=kind==="pdf"?await cardPdf(card):await cardPng(card);
    if(!live.current)return;
    const filename="SPL-LEADX-Partner-Card."+ (kind==="pdf"?"pdf":"png");
    if(isNative){
     if(kind==="share"){
      await shareNativeCard(blob,filename,"SPL LEADX Partner Card. Verify at "+CARD_VERIFY_URL+"?card="+encodeURIComponent(card.id));
      if(live.current)setNotice("Share dialog completed.");
     }else{
      const saved=await saveNativeCard(blob,filename);
      if(live.current)setNotice(saved?"Card saved to the location you selected.":"Save cancelled.");
     }
    }else if(kind==="share"){
     const file=typeof File==="function"?new File([blob],filename,{type:"image/png"}):null;
     if(file&&navigator.share&&navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file],title:"SPL LEADX Partner Card",text:"SPL LEADX Partner Card. Verify at "+CARD_VERIFY_URL+"?card="+encodeURIComponent(card.id)});if(live.current)setNotice("Share dialog completed.");}
      catch(e){if(e?.name==="AbortError")return;if(!live.current)return;downloadBlob(blob,filename);setNotice("Direct sharing is unavailable. The PNG is ready to share from your downloads.");}
     }else{downloadBlob(blob,filename);setNotice("PNG downloaded. Attach it to your preferred sharing app.");}
    }else{downloadBlob(blob,filename);setNotice(kind==="pdf"?"PDF download started.":"PNG download started.");}
   }
  }catch(e){if(live.current)setError(e.message||"Action could not be confirmed.");}
  finally{lock.current=false;if(live.current)setBusy("");}
 }
 const card=state?.card;
 const complete=items.filter(i=>state?.checks[i.key]).length;
 return <main className="mx-auto max-w-4xl space-y-5 px-3 pb-24 pt-3 text-slate-100 sm:px-6 sm:pt-6">
  <header className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><Link to="/app/profile" aria-label="Back to profile" className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5"><ArrowLeft size={20}/></Link><div><h1 className="text-xl font-black tracking-tight sm:text-2xl">My Partner Card</h1><p className="text-xs text-slate-400">Your SPL LEADX membership</p></div></div><button type="button" onClick={refresh} disabled={loading||!!busy} className={btn+" !px-3"} aria-label="Refresh card status"><RefreshCw size={17} className={loading?"animate-spin":""}/><span className="hidden sm:inline">Refresh</span></button></header>
  {error&&<div role="alert" className="rounded-xl border border-amber-200/20 bg-amber-200/10 p-3 text-sm text-amber-100">{error}</div>}
  {notice&&<div role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-3 text-sm text-emerald-100">{notice}</div>}
  {loading?<section role="status" className={panel}>Checking verified profile and card status…</section>:!state?<section className={panel}><button className={btn} onClick={refresh}>Check again</button></section>:card?<section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold text-emerald-100"><BadgeCheck size={15}/> Active membership card</div><span className="text-xs text-slate-400">Current eligibility confirmed</span></div>
    <CardArtwork card={card}/>
    <div className={panel+" space-y-4"}><div><h2 className="text-lg font-bold">Card actions</h2><p className="mt-1 text-xs leading-5 text-slate-400">Share your card only with people you trust. The gold card shows only the SPL LEADX brand, verified name, joined date and verified badge. The verification reference stays separate from the artwork.</p></div><div className="grid gap-2 sm:grid-cols-3"><button className={primary} onClick={()=>action("png")} disabled={!!busy}><Download size={17}/>{busy==="png"?"Preparing…":"Download PNG"}</button><button className={btn} onClick={()=>action("pdf")} disabled={!!busy}><FileText size={17}/>{busy==="pdf"?"Preparing…":"Download PDF"}</button><button className={btn} onClick={()=>action("share")} disabled={!!busy}><Share2 size={17}/>{busy==="share"?"Preparing…":"Share card"}</button></div>
      <div className="rounded-xl border border-white/10 bg-black/15 p-3"><p className="text-xs font-bold text-slate-400">Partner Card ID</p><div className="mt-2 flex items-center gap-2"><p className="min-w-0 flex-1 select-all break-all font-mono text-sm text-cyan-100">{formatCardId(card.id)}</p><button className={btn+" !min-h-9 !px-3 !py-2"} onClick={()=>action("copy")} disabled={!!busy} aria-label="Copy Partner Card ID"><Copy size={15}/></button></div></div>
      <div className="flex flex-wrap gap-2"><button className={btn} disabled={!!busy} onClick={()=>action("verifyLink")}><Copy size={15}/>Copy verification link</button><Link className={btn} to={"/verify-partner?card="+card.id} target="_blank" rel="noopener noreferrer">Verify card<ChevronRight size={15}/></Link></div>
    </div>
  </section>:<section className="space-y-4">
    <div className="relative overflow-hidden rounded-3xl border border-cyan-200/20 bg-gradient-to-br from-[#12434c] via-[#10283d] to-[#071321] p-6">
     <div className="flex items-start justify-between gap-3"><div className="grid size-14 place-items-center rounded-2xl border border-amber-200/25 bg-amber-200/10 text-amber-200"><IdCard size={29}/></div><span className="flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-amber-200/10 px-3 py-1.5 text-xs font-bold text-amber-100"><LockKeyhole size={14}/> Locked</span></div>
     <h2 className="mt-5 text-2xl font-black">Your digital Partner Card</h2><p className="mt-2 max-w-lg text-sm leading-6 text-slate-300">Verify your profile to unlock your personalized membership card. Once all checks pass, your card is issued automatically when you open this page.</p><div className="mt-5 flex items-center justify-between text-sm font-bold"><span>Verification progress</span><span>{complete}/{items.length}</span></div><div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300" style={{width:(complete/items.length*100)+"%"}}/></div>
    </div>
    <div className={panel+" space-y-3"}><h2 className="font-bold">Complete your profile</h2>{items.map(({key,title,description,icon:Icon,to})=><Link key={key} to={to} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-200/10 text-cyan-200"><Icon size={19}/></div><div className="min-w-0 flex-1"><p className="text-sm font-bold">{title}</p><p className="mt-1 text-xs text-slate-400">{description}</p></div>{state.checks[key]?<span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300"><CheckCircle2 size={16}/>Verified</span>:<span className="inline-flex items-center gap-1 text-xs font-bold text-amber-200">Required<ChevronRight size={15}/></span>}</Link>)}
    {!state.checks.active&&<p className="text-sm text-amber-200">An active account is required.</p>}
    </div></section>}
  <div className="flex gap-3 rounded-2xl border border-cyan-200/10 bg-[#071522] p-4 text-xs leading-5 text-slate-400"><ShieldCheck className="mt-0.5 shrink-0 text-cyan-200" size={20}/><p>This is an SPL LEADX platform membership card, not a government identity document, biometric certification or payment authorization. Current eligibility is checked on every export and validation; an old saved image alone does not prove current status.</p></div>
 </main>;
}
export default function PartnerCardPage(){
 const {user}=useAuth();
 return user?.id?<MemberCardWorkspace key={user.id} uid={user.id}/>:<p className="p-5 text-slate-200">Sign in to access your Partner Card.</p>;
}

