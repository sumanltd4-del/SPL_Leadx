import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, ArrowUpRight, AlertCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";

export const panel = "min-w-0 rounded-2xl border border-sky-200/10 bg-[#0c1728] p-4 sm:p-6 shadow-lg shadow-black/10";
export const muted = "text-sm text-slate-400";
export const money = value => Number(value).toLocaleString("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:2});
export const number = value => Number(value).toLocaleString("en-IN");
export const monthLabel = value => new Date(value+"T00:00:00Z").toLocaleDateString("en-IN",{month:"short",year:"numeric",timeZone:"UTC"});
export const button = "inline-flex items-center justify-center gap-2 rounded-xl border border-sky-300/20 bg-sky-300/10 px-4 py-2.5 text-sm font-semibold text-sky-100 hover:bg-sky-300/20 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-sky-300";
export function useInsight(rpc, userId) {
  const [seq,setSeq] = useState(0);
  const [state,setState] = useState({key:null,data:null,error:null});
  const key = userId ? userId+":"+seq : null;
  useEffect(()=>{
    if(!key) return;
    const controller = new AbortController();
    if(!supabase){setState({key,data:null,error:"Database connection unavailable."});return;}
    (async()=>{
      try {
        const {data,error}=await supabase.rpc(rpc).abortSignal(controller.signal);
        if(error || !data || typeof data!=="object" || Array.isArray(data)) throw Error("Report unavailable");
        if(!controller.signal.aborted) setState({key,data,error:null});
      }catch{
        if(!controller.signal.aborted) setState({key,data:null,error:"Unable to load this report. Check your session and try again."});
      }
    })();
    return ()=>controller.abort();
  },[key,rpc]);
  return {data:state.key===key ? state.data : null,error:state.key===key ? state.error : null,loading:state.key!==key||!key,refresh:()=>setSeq(n=>n+1)};
}
export function Header({title,subtitle,icon:Icon,refresh,loading}) {
 return <header className="flex flex-wrap items-start justify-between gap-4">
  <div className="min-w-0"><div className="mb-3 inline-flex rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-3 text-emerald-300"><Icon size={23}/></div><h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{subtitle}</p></div>
  <button className={button} onClick={refresh} disabled={loading}><RefreshCw size={16} className={loading?"animate-spin":""}/> Refresh</button>
 </header>;
}
export function ReportState({loading,error,refresh}) {
 if(loading) return <div role="status" className={panel+" animate-pulse text-slate-300"}>Loading your secure report…</div>;
 if(error) return <div role="alert" className={panel+" flex flex-wrap items-center gap-3 text-amber-200"}><AlertCircle size={20}/><span className="flex-1">{error}</span><button onClick={refresh} className={button}>Try again</button></div>;
 return null;
}
export function Metric({label,value,detail,icon:Icon}) {
 return <section className={panel}><div className="flex items-center gap-2 text-sm font-medium text-slate-300"><Icon size={17} className="shrink-0 text-emerald-300"/>{label}</div><p className="mt-3 break-words text-2xl font-bold tabular-nums text-white sm:text-3xl">{value}</p>{detail&&<p className="mt-2 text-xs leading-relaxed text-slate-400">{detail}</p>}</section>;
}
export function Action({to,children}) {
 return <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-300 hover:text-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-300">{children}<ArrowUpRight size={15}/></Link>;
}
