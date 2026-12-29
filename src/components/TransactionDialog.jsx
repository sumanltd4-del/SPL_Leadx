import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { Check, Clock, Copy, Download, RefreshCw, X, ArrowRight, RotateCcw, AlertCircle, ReceiptText } from "lucide-react";
import { supabase } from "../lib/supabase";
import { ist, receipt, receiptText } from "../lib/walletReceipt.mjs";

const colors={green:"#54e6b4",blue:"#70cbff",rose:"#fda4af",amber:"#fbd073",neutral:"#b6c5d9"};
function Dial({model}) {
  const color=colors[model.tone];
  const Icon=({green:Check,blue:RotateCcw,rose:AlertCircle,amber:Clock,neutral:ReceiptText})[model.tone];
  const n=Math.max(2,model.steps.length+(model.pending ? 1 : 0));
  const segment=100/n;
  return (
    <div className="relative mx-auto my-2 grid h-48 w-48 place-items-center" style={{color}}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-0 h-full w-full">
        <circle cx="100" cy="100" r="81" fill="currentColor" fillOpacity=".045" />
        <circle cx="100" cy="100" r="74" fill="none" stroke="currentColor" opacity=".25" strokeDasharray="1 6.75" strokeWidth="4"/>
        {Array.from({length:n},(_,i)=>(
          <g key={i} transform={"rotate("+(-90+i*360/n)+" 100 100)"}>
            <circle cx="100" cy="100" r="87" fill="none" pathLength="100"
              stroke="currentColor" opacity={model.pending && i===n-1 ? .14 : .9}
              strokeWidth="5" strokeLinecap="round" strokeDasharray={(segment-3)+" 100"} strokeDashoffset="-1.5" />
            <circle cx="187" cy="100" r="4" fill="currentColor" />
          </g>
        ))}
      </svg>
      <div className="flex flex-col items-center gap-1 text-center">
        <Icon aria-hidden="true" size={21} className={model.pending ? "motion-safe:animate-pulse" : ""}/>
        <span className="text-[10px] font-bold uppercase tracking-widest">{model.caption}</span>
        <strong className={"font-black tracking-tight text-white tabular-nums "+(model.time.length>11 ? "text-sm" : "text-xl")}>{model.time}</strong>
      </div>
    </div>
  );
}

function Record({tx,received,onRelated}) {
  const navigate=useNavigate();
  const [pdf,setPdf]=useState(null);
  const [pdfError,setPdfError]=useState(false);
  useEffect(()=>{
    let active=true;
    setPdf(null); setPdfError(false);
    import("../lib/walletPDF.mjs").then(async ({receiptPDF,savePDF})=>{
      const bytes=await receiptPDF(tx);
      if(active) setPdf({tx,file:new File([bytes],"SPL-Leadx-receipt-"+tx.id+".pdf",{type:"application/pdf"}),savePDF});
    }).catch(()=>{if(active)setPdfError(true);});
    return ()=>{active=false;};
  },[tx]);
  const ready=pdf?.tx===tx;
  const [elapsed,setElapsed]=useState(0);
  const [notice,setNotice]=useState("");
  const model=receipt(tx,elapsed);
  useEffect(()=>{
    setElapsed(0);
    if (!model.pending) return;
    const handle=setInterval(()=>setElapsed(performance.now()-received),1000);
    return ()=>clearInterval(handle);
  },[received,model.pending]);
  useEffect(()=>{
    if(!notice) return;
    const handle=setTimeout(()=>setNotice(""),2600);
    return ()=>clearTimeout(handle);
  },[notice]);
  async function copy(value){
    try { await navigator.clipboard.writeText(value); setNotice("Copied"); }
    catch { setNotice("Select the value to copy it manually."); }
  }
  async function share(){
    if(!ready) return;
    try {
      if(navigator.share && navigator.canShare?.({files:[pdf.file]})){
        await navigator.share({title:"SPL Leadx receipt",files:[pdf.file]});
      } else {
        await copy(receiptText(tx,receipt(tx)));
      }
    } catch (err) {
      if(err.name!=="AbortError") setNotice("Sharing unavailable. Download the PDF instead.");
    }
  }
  function download(){
    const url=URL.createObjectURL(new Blob([receiptText(tx,receipt(tx))],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a");
    a.href=url;
    a.download="SPL-Leadx-"+tx.id+".txt";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  const color=colors[model.tone];
  return (
    <>
      <div className="px-4 pb-5 text-center" style={{background:"radial-gradient(ellipse at 50% 30%, "+color+"16, transparent 70%)"}}>
        <Dial model={model}/>
        <p className="text-sm font-semibold text-slate-300">{model.name}</p>
        <h3 className="my-1 break-words text-3xl font-black tracking-tight tabular-nums">{model.amount}</h3>
        <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold" style={{color,borderColor:color+"44",background:color+"12"}}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" />{model.state}
        </span>
        {model.pending && <p className="mt-2 text-xs text-slate-400">Status refreshes every 30 seconds.</p>}
        {model.time==="Unavailable" && <p className="mt-2 text-xs text-slate-400">Timing records are incomplete.</p>}
      </div>
      <div className="space-y-5 px-5 pb-6">
        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4">
          <h3 className="mb-4 text-sm font-bold">Transaction timeline</h3>
          <ol>
            {model.steps.map(({title,value},i)=>(
              <li key={title} className="relative flex gap-3 pb-4 last:pb-0">
                {i<model.steps.length-1 && <span aria-hidden="true" className="absolute bottom-0 left-[9px] top-4 w-px bg-white/15" />}
                <span className="relative grid h-5 w-5 shrink-0 place-items-center rounded-full" style={{background:"#102635",color}}><Check size={13} /></span>
                <div><p className="text-sm font-semibold">{title}</p><time className="text-xs text-slate-400" dateTime={value}>{ist(value)}</time></div>
              </li>
            ))}
          </ol>
        </section>
        {tx.description && <p className="break-words text-sm text-slate-300">{tx.description}</p>}
        <dl className="divide-y divide-white/10">
          {model.fields.map(([label,value])=>(
            <div key={label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 text-xs">
              <dt className="text-slate-400">{label}</dt>
              <dd className="flex min-w-0 items-center gap-2">
                <span className="select-text break-all font-medium">{value}</span>
                {(/ID$|reference$/.test(label)) && <button type="button" aria-label={"Copy "+label} onClick={()=>copy(value)} className="shrink-0 rounded-lg bg-white/5 p-2.5 text-sky-300"><Copy size={15}/></button>}
              </dd>
            </div>
          ))}
        </dl>
        {tx.source?.related_id && <button type="button" onClick={()=>onRelated(tx.source.related_id)} className="flex w-full items-center justify-between rounded-xl border border-sky-400/20 bg-sky-400/5 p-3 text-sm font-bold text-sky-200">
          {tx.category==="withdrawal" ? "View refund" : "View original withdrawal"}<ArrowRight size={16}/>
        </button>}
        {["failed","rejected"].includes(tx.source?.state || tx.status) &&
          <button type="button" className="flex w-full items-center justify-between rounded-xl border border-amber-300/25 p-3 text-sm font-bold text-amber-200"
            onClick={()=>navigate("/app/support",{state:{disputeId:tx.id}})}>Dispute transaction <ArrowRight size={16}/></button>}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={!ready} onClick={()=>pdf.savePDF(pdf.file)} className="flex items-center justify-center gap-1 rounded-xl bg-emerald-300 px-2 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-50">
              <Download size={15}/> {pdfError?"Unavailable":ready?"Get PDF":"Preparing…"}
            </button>
            <button type="button" disabled={!ready} onClick={share} className="rounded-xl border border-white/15 px-2 py-3 text-sm font-bold disabled:opacity-50">
              {ready && navigator.share && navigator.canShare?.({files:[pdf.file]}) ? "Share PDF" : "Copy receipt"}
            </button>
          </div>
          <p className="text-xs leading-5 text-slate-400">Receipts contain private payment references. Share only with trusted recipients.</p>
          <button type="button" onClick={download} className="w-full py-2 text-sm font-semibold text-sky-200">Save wallet record (.txt)</button>
        </div>
        <p className="text-center text-xs text-slate-400">Updated {ist(tx.as_of)}</p>
      </div>
      {notice && <p role="status" className="sticky bottom-4 mx-auto w-fit rounded-xl bg-slate-700 px-4 py-2 text-xs shadow-xl">{notice}</p>}
    </>
  );
}

export default function TransactionDialog({id,onClose,onRelated}) {
  const ref=useRef(null);
  const [revision,reload]=useState(0);
  const [data,setData]=useState(null);
  const [error,setError]=useState(false);
  const [busy,setBusy]=useState(true);
  useEffect(()=>{
    const dialog=ref.current;
    const overflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    dialog.showModal();
    return ()=>{dialog.close(); document.body.style.overflow=overflow;};
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    let timer;
    async function read(){
      setBusy(true);
      try {
        const {data:tx,error}=await supabase.rpc("spl_wallet_transaction_detail",{p_id:id}).abortSignal(controller.signal);
        if(controller.signal.aborted) return;
        if(error || tx?.id!==id) throw Error();
        setData({tx,received:performance.now()});
        setError(false);
        if(receipt(tx).pending) timer=setTimeout(read,30000);
      } catch {
        if(!controller.signal.aborted){ setData(null); setError(true); }
      } finally { if(!controller.signal.aborted) setBusy(false); }
    }
    read();
    return ()=>{controller.abort();clearTimeout(timer);};
  },[id,revision]);
  return createPortal(
    <dialog ref={ref} aria-labelledby="wallet-record-title" onCancel={e=>{e.preventDefault();onClose();}}
      onClick={e=>{if(e.target===ref.current) onClose();}}
      className="fixed inset-0 m-auto mb-0 max-h-[94dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[28px] border border-white/10 bg-[#081424] p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:mb-auto sm:rounded-[28px]">
      <div className="pb-[env(safe-area-inset-bottom)]">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-1 border-b border-white/10 bg-[#081424]/95 px-4 py-3 backdrop-blur-lg">
          <h2 id="wallet-record-title" className="text-base font-extrabold">Transaction details</h2>
          <div className="flex">
            <button type="button" aria-label="Refresh transaction" disabled={busy} onClick={()=>reload(x=>x+1)} className="rounded-xl p-3 text-sky-200"><RefreshCw size={17} className={busy?"animate-spin":""}/></button>
            <button type="button" aria-label="Close transaction" onClick={onClose} className="rounded-xl bg-white/5 p-3"><X size={18}/></button>
          </div>
        </header>
        {data ? <Record {...data} onRelated={onRelated}/> : error && !busy ?
          <div role="alert" className="p-10 text-center text-sm">Transaction unavailable.<button type="button" className="mx-auto mt-3 block rounded-xl bg-white/10 px-4 py-3" onClick={()=>reload(x=>x+1)}>Try again</button></div>
          : <p role="status" className="p-12 text-center text-slate-300">Loading timeline…</p>}
      </div>
    </dialog>,document.body
  );
}
