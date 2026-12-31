import {Navigate,Link} from "react-router-dom";
import {Handshake,ShieldCheck,ArrowRight} from "lucide-react";
import {useAuth} from "../context/AuthContext";
import {AuthFlow,secondary} from "../components/AuthFlow";
import {getDevice} from "../services/onboardingService";
export default function LandingPage(){
 const {user,loading}=useAuth();
 if(loading)return <div role="status" className="grid min-h-[100dvh] place-items-center bg-[#040c15] text-emerald-300">Opening SPL LEADX…</div>;
 if(user)return <Navigate to="/app" replace/>;
 if(getDevice())return <Navigate to="/login" replace/>;
 return <AuthFlow title="Welcome to SPL LEADX" description="Your digital partner account. Discover campaigns, manage rewards and track your progress securely." icon={Handshake} footer={<><Link to="/legal/terms">Terms</Link><span className="mx-3">·</span><Link to="/legal/privacy">Privacy</Link><span className="mx-3">·</span><Link to="/partner-login">Staff access</Link></>}>
 <div className="mb-8 flex items-center gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/[.04] p-4"><ShieldCheck className="shrink-0 text-emerald-300"/><p className="text-sm leading-5 text-slate-300">Verified mobile and email. Secure PIN access on your trusted device.</p></div>
 <Link to="/register" className="flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 font-bold text-[#031a1a] shadow-[0_12px_35px_-14px_#00dca5]">Create account <ArrowRight size={19}/></Link>
 <Link to="/login" className={secondary+" mt-3"}>Sign in to existing account</Link></AuthFlow>;
}
