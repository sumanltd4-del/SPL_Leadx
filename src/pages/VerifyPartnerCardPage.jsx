import {useRef,useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {BadgeCheck,IdCard,ShieldCheck,AlertCircle} from "lucide-react";
import {supabase} from "../lib/supabase";
import {parseCardId,formatCardId} from "../utils/partnerCard";
export default function VerifyPartnerCardPage(){
 const [params]=useSearchParams();
 const [card,setCard]=useState(()=>formatCardId(params.get("card"))),[name,setName]=useState(""),[busy,setBusy]=useState(false),[result,setResult]=useState(null);
 const lock=useRef(false);
 async function verify(e){
  e.preventDefault();const id=parseCardId(card),printedName=name.trim();
  if(lock.current||!id||printedName.length<2||printedName.length>120)return;
  lock.current=true;setBusy(true);setResult(null);
  try{const {data,error}=await supabase.rpc("spl_verify_partner_card",{p_card:id,p_name:printedName});setResult(error||typeof data!=="boolean"?"error":data?"valid":"invalid");}
  catch{setResult("error");}finally{lock.current=false;setBusy(false);}
 }
 const field="mt-1.5 w-full rounded-xl border border-white/15 bg-[#061321] p-3 text-sm text-white outline-none focus:border-cyan-200";
 return <main className="min-h-screen bg-[#040914] px-4 py-10 text-slate-100 sm:py-16"><div className="mx-auto max-w-xl space-y-5">
  <header className="flex items-center gap-3"><div className="grid size-12 place-items-center rounded-2xl border border-amber-200/25 bg-amber-200/10 text-amber-200"><IdCard size={27}/></div><div><p className="text-xs font-bold tracking-[.14em] text-amber-200">SPL LEADX</p><h1 className="text-2xl font-black">Verify a Partner Card</h1></div></header>
  <section className="space-y-5 rounded-3xl border border-cyan-200/20 bg-gradient-to-br from-[#102c38] to-[#08131f] p-5 sm:p-7"><p className="text-sm leading-6 text-slate-300">Enter the card reference and the name exactly as printed on a card shared with you. This checks current SPL LEADX membership eligibility and name match; it reveals no private account information.</p>
  <form onSubmit={verify} className="space-y-4"><label className="block text-sm font-bold">Partner Card ID<input className={field+" font-mono"} value={card} maxLength={45} disabled={busy} required placeholder="SPL-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" onChange={e=>{setCard(e.target.value);setResult(null);}} autoComplete="off"/></label><label className="block text-sm font-bold">Name on card<input className={field} value={name} maxLength={120} required disabled={busy} onChange={e=>{setName(e.target.value);setResult(null);}} autoComplete="off" placeholder="Full name as printed"/></label><button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 py-3 font-bold text-slate-950 disabled:opacity-40" disabled={busy||!parseCardId(card)||name.trim().length<2}><ShieldCheck size={19}/>{busy?"Checking…":"Check card validity"}</button></form>
  {result&&<div role="status" className={"flex gap-3 rounded-2xl border p-4 text-sm "+(result==="valid"?"border-emerald-300/25 bg-emerald-300/10 text-emerald-100":"border-amber-200/25 bg-amber-200/10 text-amber-100")}>{result==="valid"?<BadgeCheck className="shrink-0" size={22}/>:<AlertCircle className="shrink-0" size={22}/>}<div><p className="font-bold">{result==="valid"?"Valid membership card":result==="invalid"?"Card match not confirmed":"Verification unavailable"}</p><p className="mt-1 text-xs leading-5">{result==="valid"?"The supplied card reference and name match a currently eligible partner record.":result==="invalid"?"Check the exact details or ask the member to refresh their card. No private details are disclosed.":"Try again later."}</p></div></div>}
  <p className="text-xs leading-5 text-slate-400">This is not a government identity, bank, employment or payment verification service.</p></section>
  <Link to="/" className="text-sm font-bold text-cyan-200 underline">Back to SPL LEADX</Link>
 </div></main>;
}
