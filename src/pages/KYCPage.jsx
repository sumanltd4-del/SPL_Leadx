import {ArrowLeft, ChevronRight, LockKeyhole, ShieldCheck, LoaderCircle} from "lucide-react";
import {Link} from "react-router-dom";
import {useAuth} from "../context/AuthContext";
import DocumentKycWizard from "../components/DocumentKycWizard";

export default function KYCPage(){
  const {user,session,loading}=useAuth();
  const activeUser=user||session?.user;
  if(loading)return <div role="status" className="grid min-h-[60vh] place-items-center text-emerald-300"><LoaderCircle size={32} className="animate-spin"/><span className="sr-only">Checking your session</span></div>;
  if(!activeUser?.id)return <section className="rounded-3xl border border-white/10 bg-[#091727] p-6 text-center text-slate-100"><LockKeyhole size={28} className="mx-auto text-amber-300"/><h1 className="mt-4 text-xl font-bold">Sign in required</h1><Link className="mt-4 inline-flex rounded-xl bg-emerald-300 px-6 py-3 font-bold text-slate-950" to="/login">Sign in</Link></section>;
  return <main className="mx-auto w-full max-w-2xl space-y-5 pb-24 text-slate-100">
    <header className="flex items-center gap-3">
      <Link to="/app/profile" aria-label="Back to profile" className="grid size-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"><ArrowLeft size={20}/></Link>
      <div><h1 className="text-2xl font-extrabold tracking-tight">KYC Verification</h1><p className="mt-1 text-xs text-slate-400">Secure manual identity review</p></div>
    </header>
    <DocumentKycWizard key={activeUser.id} userId={activeUser.id}/>
    <Link to="/app/legal" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#091624] p-4"><ShieldCheck size={23} className="shrink-0 text-emerald-300"/><div className="min-w-0"><p className="text-sm font-bold">Privacy &amp; identity</p><p className="mt-1 text-xs text-slate-400">Review how your documents are protected.</p></div><ChevronRight size={18} className="ml-auto shrink-0 text-slate-400"/></Link>
  </main>;
}
