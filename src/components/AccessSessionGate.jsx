import {useState} from "react";
import {useNavigate} from "react-router-dom";
import {LockKeyhole} from "lucide-react";
import {useAuth} from "../context/AuthContext";
export default function AccessSessionGate({admin=false}){
  const {logout}=useAuth();const navigate=useNavigate();
  const [busy,setBusy]=useState(false);const [error,setError]=useState(false);
  async function signInAgain(){
    if(busy)return;setBusy(true);setError(false);
    try{await logout();navigate(admin?"/partner-login":"/login",{replace:true});}
    catch{setError(true);setBusy(false);}
  }
  return <section className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-amber-300/20 bg-[#102033] p-6">
    <div className="flex items-center gap-3"><LockKeyhole size={25} className="text-amber-200"/><h2 className="text-xl font-extrabold">Confirm a fresh sign-in</h2></div>
    <p className="text-sm leading-6 text-slate-300">Your role is assigned, but this browser session is no longer recognized as an active database session. Sign out and sign back in before setting up two-step verification or managing access.</p>
    <button type="button" className="rounded-xl bg-sky-300 px-5 py-3 text-sm font-bold text-[#061323] disabled:opacity-40" disabled={busy} onClick={signInAgain}>{busy?"Signing out…":"Sign out and sign in again"}</button>
    {error&&<p role="alert" className="text-sm text-rose-200">Sign-out could not be confirmed. Please use the dashboard sign-out control.</p>}
  </section>;
}
