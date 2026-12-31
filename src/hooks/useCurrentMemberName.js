import {useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import {readBankContext} from "../utils/bankIdentity";
export function useCurrentMemberName(uid, routeKey) {
  const [value,setValue]=useState(null);
  useEffect(()=>{
    if (!uid || !supabase) {setValue(null);return;}
    let live=true, seq=0;
    async function refresh(){
      const n=++seq;
      try {
        const {data,error}=await supabase.rpc("spl_my_bank_context");
        if(live&&n===seq)setValue(error?null:readBankContext(data,uid));
      }catch{if(live&&n===seq)setValue(null);}
    }
    setValue(null);refresh();
    const visible=()=>{if(document.visibilityState==="visible")refresh();};
    window.addEventListener("focus",visible);document.addEventListener("visibilitychange",visible);
    const interval=setInterval(visible,45000);
    return()=>{live=false;clearInterval(interval);window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible);};
  },[uid,routeKey]);
  return value && value.userId===uid?value.name:"";
}
