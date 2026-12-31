import {useRef,useState} from "react";
import {Camera,Trash2,LoaderCircle,CheckCircle2} from "lucide-react";
import {saveProfilePhoto,removeProfilePhoto} from "../hooks/useProfileAvatar";
export default function ProfilePhotoControl({uid,hasPhoto}){
 const input=useRef(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(false);
 async function act(file,remove=false){
  if(busy||!uid||(!remove&&!file))return;
  setBusy(true);setMessage("");setError(false);
  try{if(remove)await removeProfilePhoto(uid);else await saveProfilePhoto(uid,file);setMessage(remove?"Profile photo removed.":"Profile photo updated.");}
  catch(e){setError(true);setMessage(e.message||"Photo could not be updated.");}
  finally{setBusy(false);if(input.current)input.current.value="";}
 }
 return <div className="mt-3 space-y-2"><div className="flex flex-wrap items-center justify-center gap-2">
 <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>act(e.target.files?.[0])}/>
 <button type="button" disabled={busy} onClick={()=>input.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-xs font-bold text-cyan-200 disabled:opacity-50">{busy?<LoaderCircle size={15} className="animate-spin"/>:<Camera size={15}/>} {hasPhoto?"Change photo":"Upload photo"}</button>
 {hasPhoto&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm("Remove your profile photo?"))act(null,true);}} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs text-slate-200"><Trash2 size={14}/>Remove</button>}
 </div><p className="text-center text-[11px] text-slate-400">Private display photo · not used as KYC evidence</p>{message&&<p role={error?"alert":"status"} className={"text-center text-xs "+(error?"text-rose-200":"text-emerald-200")}>{message}</p>}</div>;
}
