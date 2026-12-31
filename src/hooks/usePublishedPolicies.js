import {useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
export function usePublishedPolicies(slug=null,revision=null){
 const key=slug+"|"+revision;
 const [state,setState]=useState({key:null,data:[],loading:true,error:false});
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  let live=true;setState({key,data:[],loading:true,error:false});
  if(revision!==null&&(!Number.isSafeInteger(revision)||revision<1)){setState({key,data:[],loading:false,error:false});return;}
  supabase.rpc("spl_public_policies",{p_slug:slug,p_revision:revision}).then(({data,error})=>{
   if(live)setState({key,data:Array.isArray(data)&&!error?data:[],loading:false,error:!!error||!Array.isArray(data)});
  }).catch(()=>{if(live)setState({key,data:[],loading:false,error:true});});
  return()=>{live=false;};
 },[slug,revision,retry,key]);
 return {...(state.key===key?state:{data:[],loading:true,error:false}),refresh:()=>setRetry(n=>n+1)};
}
