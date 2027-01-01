import { authRedirectUrl } from "@spl-platform";
import { EMAIL_OTP_LENGTH, isEmailOtp } from "../lib/emailOtp.js";
import {useEffect,useRef,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {Fingerprint,Mail,LockKeyhole,ShieldCheck} from "lucide-react";
import {AuthFlow,CodeField,Notice,Primary,inputClass,secondary} from "../components/AuthFlow";
import {supabase} from "../lib/supabase";
import {useAuth} from "../context/AuthContext";
import {clearLegacyPinCache,enrollDevice,forgetDevice,getDevice,onboarding,signInDevice} from "../services/onboardingService";
export default function LoginPage(){
 const {user,loading,login,loginWithGoogle}=useAuth();
 const navigate=useNavigate();
 const [mode,Mode]=useState(()=>getDevice()?"pin":"email");
 const [email,E]=useState(""),[code,C]=useState(""),[password,W]=useState(""),[pin,P]=useState(""),[confirm,F]=useState(""),[busy,B]=useState(false),[error,Err]=useState(""),[notice,Info]=useState("");
 const busyRef=useRef(false);
 useEffect(()=>{clearLegacyPinCache();},[]);
 // OAuth/email links may return an already authenticated session. Offer enrollment, not a fake PIN verification.
 useEffect(()=>{if(!loading&&user&&mode!=="enroll"&&!busyRef.current){Mode(getDevice()?"active":"enroll");}},[user,loading,mode]);
 const switchTo=m=>{Err("");Info("");P("");C("");W("");F("");Mode(m);};
 const run=async fn=>{if(busyRef.current)return;busyRef.current=true;B(true);Err("");Info("");try{await fn();}catch(e){Err(e.message||"Unable to sign in. Please try again.");}finally{busyRef.current=false;B(false);}};
 async function submit(e){
  e.preventDefault();
  return run(async()=>{
   if(mode==="pin"){await signInDevice(pin);P("");navigate("/app",{replace:true});}
   else if(mode==="email"){
    const status=await onboarding("status");if(!status.login)throw Error("Sign-in is temporarily unavailable.");
    const {error}=await supabase.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{shouldCreateUser:false,emailRedirectTo:authRedirectUrl("/login")}});
    if(error)throw Error("Unable to request a code. Check your registered email and try later.");
    switchTo("verify");
   }else if(mode==="verify"){
    if(!isEmailOtp(code))throw Error("Enter the six-digit code in your email. Request a new code if needed.");
    const {data,error}=await supabase.auth.verifyOtp({email:email.trim().toLowerCase(),token:code,type:"email"});
    if(error||!data?.session||!data.user?.email_confirmed_at)throw Error("Email code could not be confirmed.");
    switchTo("enroll");
   }else if(mode==="password"){
    const result=await login(email.trim().toLowerCase(),password);
    if(result.error||!result.data?.session)throw Error(result.error?.message||"Sign-in could not be confirmed.");
    switchTo("enroll");
   }else if(mode==="enroll"){
    if(!/^\d{6}$/.test(pin)||pin!==confirm)throw Error("Enter the same six-digit PIN twice.");
    await enrollDevice(pin);switchTo("active");navigate("/app",{replace:true});
   }
  });
 }
 const titles={
 pin:["Welcome back","Enter your six-digit PIN to sign in on this trusted device.",Fingerprint],
 email:["Sign in securely","New device? Verify your registered email to set up PIN access.",Mail],
 verify:["Check your inbox","Enter the six-digit code from your latest email.",Mail],
 password:["Existing account login","Use your previous password if you registered before PIN sign-in.",LockKeyhole],
 enroll:["Enable PIN sign-in","Set a six-digit PIN or enter your existing Security PIN twice to trust this device.",Fingerprint],
 active:["You’re signed in","Your account session is already active on this device.",ShieldCheck]
 };
 const [title,description,icon]=titles[mode];
 return <AuthFlow title={title} description={description} icon={icon} back={mode==="verify"||mode==="password"?()=>switchTo("email"):undefined} footer={<><Link to="/register" className="text-emerald-300">Create account</Link><span className="mx-3">·</span><Link to="/partner-login">Admin / staff access</Link><span className="mx-3">·</span><Link to="/legal/privacy">Privacy</Link></>}>
 <form className="space-y-5" onSubmit={submit}><Notice error>{error}</Notice><Notice>{notice}</Notice>
 {mode==="pin"&&<><CodeField label="6-digit login PIN" value={pin} onChange={P} pin/><Primary busy={busy} disabled={pin.length!==6}>Sign in</Primary><button type="button" className={secondary+" w-full"} onClick={()=>run(async()=>{await forgetDevice();switchTo("email");})} disabled={busy}>Use another account / device</button><button type="button" className="w-full text-center text-sm font-medium text-emerald-300" onClick={()=>switchTo("email")}>Forgot PIN? Verify email</button></>}
 {(mode==="email"||mode==="password")&&<label className="block text-sm font-semibold text-slate-300">Registered email<input type="email" value={email} onChange={e=>E(e.target.value)} autoComplete="email" className={inputClass+" mt-2"} required placeholder="name@example.com"/></label>}
 {mode==="email"&&<><Primary busy={busy}>Send sign-in code</Primary><button type="button" className={secondary+" w-full"} disabled={busy} onClick={()=>switchTo("password")}>Use existing password</button><button type="button" className={secondary+" w-full"} disabled={busy} onClick={()=>run(async()=>{const {error}=await loginWithGoogle();if(error)throw error;})}>Continue with Google (existing account)</button></>}
 {mode==="password"&&<><label className="block text-sm font-semibold text-slate-300">Password<input type="password" value={password} onChange={e=>W(e.target.value)} autoComplete="current-password" className={inputClass+" mt-2"} required/></label><Primary busy={busy}>Sign in</Primary><Link to="/forgot-password" className="block text-center text-sm text-emerald-300">Forgot your password?</Link></>}
 {mode==="verify"&&<><p className="break-all rounded-xl bg-emerald-400/[.06] p-3 text-sm text-emerald-300">{email}</p><CodeField label="6-digit email code" value={code} onChange={C} length={EMAIL_OTP_LENGTH}/><Primary busy={busy} disabled={!isEmailOtp(code)}>Verify account</Primary><button type="button" className={secondary+" w-full"} onClick={()=>run(async()=>{const {error}=await supabase.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{shouldCreateUser:false,emailRedirectTo:authRedirectUrl("/login")}});if(error)throw Error("Could not resend yet. Try later.");C("");Info("New six-digit code requested.");})} disabled={busy}>Resend email</button></>}
 {mode==="enroll"&&<><CodeField name="pin" label="6-digit PIN" value={pin} onChange={P} pin/><CodeField name="confirm-pin" label="Confirm PIN" value={confirm} onChange={F} pin/><Primary busy={busy} disabled={pin.length!==6||confirm.length!==6}>Enable PIN sign-in</Primary><button type="button" className={secondary+" w-full"} onClick={()=>navigate("/app",{replace:true})}>Continue without device PIN</button><Link to="/app/security" className="block text-center text-sm text-emerald-300">Forgot existing Security PIN? Manage it securely</Link></>}
 {mode==="active"&&<><Primary type="button" onClick={()=>navigate("/app",{replace:true})}>Open dashboard</Primary><Link to="/app/security" className={secondary}>Manage security</Link></>}
 </form></AuthFlow>;
}

