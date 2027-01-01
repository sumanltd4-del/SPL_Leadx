import { EMAIL_OTP_LENGTH, isEmailOtp } from "../lib/emailOtp.js";
import {useEffect,useRef,useState} from "react";
import {Link,useNavigate,useSearchParams} from "react-router-dom";
import {BadgeCheck,CheckCircle2,Fingerprint,Mail,MapPin,MessageSquare,ShieldCheck,Smartphone,UserRound,PartyPopper} from "lucide-react";
import {AuthFlow,CodeField,Notice,Primary,inputClass,secondary} from "../components/AuthFlow";
import {usePublishedPolicies} from "../hooks/usePublishedPolicies";
import {supabase} from "../lib/supabase";
import {newSecret,onboarding,enrollDevice} from "../services/onboardingService";
const steps=[
 ["Set up your access","Choose the permissions you are comfortable with. You can change them in your browser settings.",ShieldCheck],
 ["Your mobile number","We’ll send a six-digit verification code to your Indian mobile number.",Smartphone],
 ["Verify your mobile","Enter the code delivered by SMS.",MessageSquare],
 ["What’s your full name?","Enter your legal name exactly as shown on your PAN or identity card. KYC is a separate process.",UserRound],
 ["Your email address","Your email helps protect your account and recover access on a new device.",Mail],
 ["Verify your email","Enter the six-digit verification code from SPL LEADX in your inbox.",Mail],
 ["Create your login PIN","Choose a private six-digit PIN for this trusted device.",Fingerprint],
 ["Welcome to SPL LEADX","Your account setup is complete. You’re ready to explore your partner dashboard.",PartyPopper]
];
const digits=(value,max)=>value.replace(/\D/g,"").slice(0,max);
export default function RegisterPage(){
 const navigate=useNavigate(),[params]=useSearchParams();
 const [step,S]=useState(0),[mobile,M]=useState(""),[phoneOtp,PO]=useState(""),[name,N]=useState(""),[email,E]=useState(""),[emailOtp,EO]=useState(""),[pin,P]=useState(""),[confirm,C]=useState(""),[referral,R]=useState(params.get("ref")||params.get("referral")||""),[terms,T]=useState(false),[privacy,V]=useState(false),[adult,A]=useState(false),[busy,B]=useState(false),[error,Err]=useState(""),[notice,NoticeSet]=useState(""),[location,Location]=useState("not requested"),[status,Status]=useState(null),[ready,Ready]=useState(false),[mailVerified,MailVerified]=useState(false);
 const [statusLoading,StatusLoading]=useState(true),[statusRetry,StatusRetry]=useState(0);
 const secret=useRef(null),revisions=useRef(null),inProgress=useRef(false),lastSent=useRef(0);
 const policy=usePublishedPolicies();const termsRev=policy.data.find(p=>p.slug==="terms")?.revision,privacyRev=policy.data.find(p=>p.slug==="privacy")?.revision;
 useEffect(()=>{T(false);V(false);},[termsRev,privacyRev]);
 useEffect(()=>{let active=true;Status(null);StatusLoading(true);onboarding("status").then(v=>{if(active)Status(v);}).catch(e=>{if(active)Err(e.message);}).finally(()=>{if(active)StatusLoading(false);});return()=>{active=false;};},[statusRetry]);
 useEffect(()=>{
  if(step!==2||!window.OTPCredential||!navigator.credentials)return;
  const controller=new AbortController();
  navigator.credentials.get({otp:{transport:["sms"]},signal:controller.signal}).then(code=>{if(code?.code)PO(digits(code.code,6));}).catch(()=>{});
  return()=>controller.abort();
 },[step]);
 const go=s=>{Err("");NoticeSet("");S(s);};
 function requestLocation(){
  if(!navigator.geolocation){Location("unavailable");return;}
  Location("requesting");
  navigator.geolocation.getCurrentPosition(()=>Location("allowed"),()=>Location("not allowed"),{enableHighAccuracy:false,timeout:10000,maximumAge:0});
 }
 async function run(fn){if(inProgress.current)return;inProgress.current=true;B(true);Err("");NoticeSet("");try{await fn();}catch(e){Err(e?.message||"Please try again.");}finally{B(false);inProgress.current=false;}}
 const sendPhone=()=>run(async()=>{
  if(!/^[6-9]\d{9}$/.test(mobile))throw Error("Enter a valid 10-digit Indian mobile number.");
  if(Date.now()-lastSent.current<60000)throw Error("Please wait one minute before requesting another code.");
  // Keep the last usable proof if a resend fails or is rate-limited.
  const nextSecret=newSecret();lastSent.current=Date.now();
  await onboarding("send_phone",{secret:nextSecret,mobile});
  secret.current=nextSecret;PO("");go(2);
 });
 const resendEmail=()=>run(async()=>{const {error}=await supabase.auth.resend({type:"signup",email:email.trim().toLowerCase()});if(error)throw Error("Unable to resend yet. Check your inbox and try later.");EO("");NoticeSet("New six-digit verification code requested.");});
 async function submit(event){
  event.preventDefault();
  if(step===0)return go(1);
  if(step===1)return sendPhone();
  return run(async()=>{
   if(step===2){await onboarding("verify_phone",{secret:secret.current,otp:phoneOtp});PO("");go(3);}
   else if(step===3){if(name.trim().length<2)throw Error("Enter your full legal name.");go(4);}
   else if(step===4){
    if(!adult||!terms||!privacy||!termsRev||!privacyRev)throw Error("Read and accept both published policies first.");
    await onboarding("send_email",{secret:secret.current,email:email.trim(),name:name.trim(),referral:referral.trim(),terms_revision:termsRev,privacy_revision:privacyRev,terms_accepted:terms,privacy_accepted:privacy,adult_confirmed:adult});
    revisions.current={terms:termsRev,privacy:privacyRev};secret.current=null;go(5);
   }else if(step===5){
    if(!mailVerified){
     if(!isEmailOtp(emailOtp))throw Error("Enter the six-digit code from your email. Request a new code if needed.");
     const {data,error}=await supabase.auth.verifyOtp({email:email.trim().toLowerCase(),token:emailOtp,type:"signup"});
     if(error||!data?.session||!data.user?.email_confirmed_at)throw Error("Email code could not be verified. Try again.");
     MailVerified(true);EO("");
    }
    const {data:mobileStatus,error:mobileError}=await supabase.rpc("spl_my_mobile_status");
    if(mobileError||mobileStatus?.verified!==true)throw Error("Mobile verification could not be confirmed. Contact support before continuing.");
    const {data:accepted,error:consentError}=await supabase.rpc("spl_accept_policies",{p_terms:revisions.current.terms,p_privacy:revisions.current.privacy});
    if(consentError||accepted!==true)throw Error("Policy acceptance was not saved. Retry to continue.");
    go(6);
   }else if(step===6){
    if(!/^\d{6}$/.test(pin)||pin!==confirm)throw Error("Enter the same six-digit PIN twice.");
    await enrollDevice(pin);P("");C("");Ready(true);go(7);
   }
  });
 }
 const [title,description,icon]=steps[step];
 return <AuthFlow step={step+1} total={8} title={title} description={description} icon={icon} back={!busy&&[1,2,3,4].includes(step)?()=>{if(step===2){secret.current=null;PO("");}go(step===3?1:step-1);}:undefined} footer={<><Link className="text-slate-300" to="/login">Already registered? Sign in</Link><span className="mx-2">·</span><Link to="/legal/privacy">Privacy</Link></>}>
 <form onSubmit={submit} className="space-y-5">
 <Notice error>{error}</Notice><Notice>{notice}</Notice>
 {step===0&&<>
 <div className="space-y-3"><div className="flex items-start gap-3 rounded-2xl border border-slate-700 bg-[#0b1b28] p-4"><MessageSquare className="mt-1 shrink-0 text-emerald-300"/><div><h2 className="font-semibold">SMS code autofill</h2><p className="mt-1 text-sm leading-5 text-slate-400">Supported browsers can offer the code automatically. No access to your SMS inbox is requested; manual entry always works.</p></div></div>
 <div className="rounded-2xl border border-slate-700 bg-[#0b1b28] p-4"><div className="flex items-start gap-3"><MapPin className="mt-1 shrink-0 text-cyan-300"/><div><h2 className="font-semibold">Location <span className="text-xs font-normal text-slate-400">· optional</span></h2><p className="mt-1 text-sm leading-5 text-slate-400">You may grant browser location access for future address assistance. Your coordinates are not saved or used as address verification here.</p></div></div><button type="button" onClick={requestLocation} disabled={location==="requesting"||location==="allowed"} className={secondary+" mt-4 w-full"}>{location==="allowed"?"Location permission allowed":location==="requesting"?"Waiting for permission…":"Allow location"}</button>{location==="not allowed"&&<p className="mt-2 text-xs text-slate-400">You can continue without location permission.</p>}</div></div>
 <Primary disabled={!status?.registration||!status?.sms}>Continue</Primary>
 {statusLoading?<p role="status" className="text-sm text-slate-400">Checking registration availability…</p>:(!status?.registration||!status?.sms)?<div className="space-y-2"><p className="text-sm text-amber-300">Registration is temporarily unavailable. Please try again later.</p><button type="button" className={secondary+" w-full"} onClick={()=>{Err("");StatusRetry(n=>n+1);}}>Check availability again</button></div>:null}
 <p className="text-center text-xs text-slate-400">Camera access will only be requested when you choose to complete KYC.</p></>}
 {step===1&&<><label className="block text-sm font-semibold text-slate-300">Mobile number<div className="mt-2 flex items-center overflow-hidden rounded-2xl border border-slate-700 bg-[#0b1c2b] focus-within:border-emerald-400"><span className="border-r border-slate-700 px-4 py-4 text-slate-300">IN +91</span><input className="min-w-0 flex-1 bg-transparent px-4 py-4 text-lg outline-none" type="tel" inputMode="numeric" autoComplete="tel-national" value={mobile} onChange={e=>M(digits(e.target.value,10))} placeholder="10-digit number" required pattern="[6-9][0-9]{9}"/></div></label><Primary busy={busy}>Send OTP</Primary></>}
 {step===2&&<><p className="flex items-center gap-2 rounded-xl bg-emerald-400/[.06] p-3 text-sm text-emerald-200"><Smartphone size={17}/> +91 {mobile}</p><CodeField value={phoneOtp} onChange={PO} length={6} label="6-digit SMS code"/><Primary busy={busy} disabled={phoneOtp.length!==6}>Verify mobile</Primary><button type="button" className={secondary+" w-full"} disabled={busy} onClick={sendPhone}>Resend SMS</button></>}
 {step===3&&<><div className="flex items-center gap-2 text-sm font-semibold text-emerald-300"><BadgeCheck size={20}/> Mobile verified</div><label className="block text-sm font-semibold text-slate-300">Legal full name<input className={inputClass+" mt-2"} value={name} onChange={e=>N(e.target.value)} autoComplete="name" maxLength={120} placeholder="As printed on your ID" required/></label><Primary>Continue</Primary></>}
 {step===4&&<><label className="block text-sm font-semibold text-slate-300">Email address<input type="email" className={inputClass+" mt-2"} value={email} onChange={e=>E(e.target.value)} autoComplete="email" maxLength={254} placeholder="name@example.com" required/></label><label className="block text-sm font-semibold text-slate-300">Referral code <span className="text-xs text-slate-500">(optional)</span><input className={inputClass+" mt-2"} value={referral} onChange={e=>R(e.target.value.toUpperCase())} maxLength={40} placeholder="Enter referral code"/></label>
 <div className="space-y-3 rounded-2xl border border-slate-700/80 p-4 text-sm leading-5"><label className="flex items-start gap-3"><input type="checkbox" checked={adult} onChange={e=>A(e.target.checked)} required className="mt-1 accent-emerald-400"/><span>I confirm I am 18 or older.</span></label><label className="flex items-start gap-3"><input type="checkbox" checked={terms} onChange={e=>T(e.target.checked)} disabled={!termsRev} required className="mt-1 accent-emerald-400"/><span>I agree to the <Link className="text-emerald-300 underline" target="_blank" to={"/legal/terms?revision="+termsRev}>Terms & Conditions</Link>.</span></label><label className="flex items-start gap-3"><input type="checkbox" checked={privacy} onChange={e=>V(e.target.checked)} disabled={!privacyRev} required className="mt-1 accent-emerald-400"/><span>I acknowledge the <Link className="text-emerald-300 underline" target="_blank" to={"/legal/privacy?revision="+privacyRev}>Privacy Policy</Link>.</span></label>{policy.error&&<button type="button" onClick={policy.refresh} className="text-amber-300">Reload policies</button>}</div><Primary busy={busy} disabled={!adult||!terms||!privacy||!termsRev||!privacyRev}>Send email OTP</Primary></>}
 {step===5&&<><div className="break-all rounded-xl bg-emerald-400/[.06] p-3 text-sm text-emerald-200">{email}</div>{!mailVerified&&<CodeField value={emailOtp} onChange={EO} length={EMAIL_OTP_LENGTH} label="6-digit email verification code"/>}<Primary busy={busy} disabled={!mailVerified&&!isEmailOtp(emailOtp)}>{mailVerified?"Confirm account setup":"Verify email"}</Primary>{!mailVerified&&<button type="button" className={secondary+" w-full"} disabled={busy} onClick={resendEmail}>Resend email</button>}</>}
 {step===6&&<><div className="flex gap-3 text-sm text-emerald-300"><BadgeCheck size={19}/> Mobile & email verified</div><CodeField name="pin" pin value={pin} onChange={P} label="New PIN"/><CodeField name="confirm-pin" pin value={confirm} onChange={C} label="Confirm PIN"/><p className="text-xs leading-5 text-slate-400">Avoid common patterns like 123456. On a new device, you’ll verify your account again. Never share your PIN.</p><Primary busy={busy} disabled={pin.length!==6||confirm.length!==6}>Create secure PIN</Primary></>}
 {step===7&&ready&&<><div className="rounded-3xl border border-amber-200/35 bg-gradient-to-br from-amber-300/[.16] via-[#142831] to-[#081721] p-6 shadow-xl"><p className="mb-3 text-xs font-bold tracking-[.18em] text-amber-200">SPL LEADX MEMBER</p><h2 className="break-words text-2xl font-bold text-white">{name}</h2><div className="mt-5 space-y-2 text-sm text-emerald-200">{["Mobile verified","Email verified","Secure PIN enabled"].map(v=><div key={v} className="flex items-center gap-2"><CheckCircle2 size={17}/>{v}</div>)}</div></div><Primary type="button" onClick={()=>navigate("/app",{replace:true})}>Open my dashboard</Primary></>}
 </form></AuthFlow>;
}
