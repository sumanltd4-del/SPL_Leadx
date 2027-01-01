import {buildMessage,providerOutcome} from "./templates.mjs";
const origin=Deno.env.get("SUPABASE_URL")||"";
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
const b64=(input:Uint8Array)=>btoa(String.fromCharCode(...input)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const enc=new TextEncoder();
async function rpc(name:string,data:unknown) {
  const res=await fetch(origin+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error("Database operation failed");
  return await res.json();
}
async function getFcmAccess() {
  const raw=Deno.env.get("SPL_FCM_SERVICE_ACCOUNT");
  if(!raw)throw Error("Delivery credentials unavailable");
  const sa=JSON.parse(raw);
  if(sa.type!=="service_account"||!/^[-a-z0-9]{6,63}$/.test(sa.project_id)||typeof sa.client_email!=="string"||!sa.client_email.endsWith(".iam.gserviceaccount.com")||typeof sa.private_key!=="string")throw Error("Invalid delivery configuration");
  const clean=sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
  const pkey=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(clean),c=>c.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const now=Math.floor(Date.now()/1000);
  const tokenEndpoint="https://oauth2.googleapis.com/token";
  const payload=b64(enc.encode(JSON.stringify({alg:"RS256",typ:"JWT"})))+"."+b64(enc.encode(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:tokenEndpoint,iat:now,exp:now+1800})));
  const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",pkey,enc.encode(payload));
  const assertion=payload+"."+b64(new Uint8Array(sig));
  const response=await fetch(tokenEndpoint,{method:"POST",body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion}),signal:AbortSignal.timeout(12000),redirect:"error"});
  const result=await response.json().catch(()=>null);
  if(!response.ok||typeof result?.access_token!=="string")throw Error("Delivery authorization failed");
  return {token:result.access_token,project:sa.project_id};
}
Deno.serve(async(req)=>{
  if(req.method!=="POST")return reply(405,{ok:false});
  const secret=req.headers.get("x-spl-dispatch")||"";
  if(!/^[a-f0-9]{64}$/.test(secret)||!origin||!key)return reply(401,{ok:false});
  try{
    if(await rpc("spl_push_worker_authorize",{p_secret:secret})!==true)return reply(403,{ok:false});
    // Never claim jobs if Firebase is unconfigured or OAuth fails.
    const auth=await getFcmAccess();
    const jobs=await rpc("spl_push_worker_claim",{p_limit:25});
    let sent=0;
    // Small sequential batches of 5 limit quota consumption and isolate individual failures.
    for(let i=0;i<jobs.length;i+=5)await Promise.all(jobs.slice(i,i+5).map(async(row:Record<string,any>)=>{
      let outcome="retry";
      try{
        const res=await fetch("https://fcm.googleapis.com/v1/projects/"+auth.project+"/messages:send",{method:"POST",headers:{Authorization:"Bearer "+auth.token,"Content-Type":"application/json"},body:JSON.stringify(buildMessage(row)),signal:AbortSignal.timeout(12000),redirect:"error"});
        outcome=providerOutcome(res.status,await res.json().catch(()=>null));
      }catch{/* retry without logging tokens, private content, or provider response */}
      await rpc("spl_push_worker_finish",{p_job:row.job_id,p_attempt:row.attempt,p_outcome:outcome,p_token:row.token});
      if(outcome==="sent")sent++;
    }));
    return reply(200,{ok:true,processed:jobs.length,sent});
  }catch{return reply(503,{ok:false,code:"delivery_unavailable"});}
});
