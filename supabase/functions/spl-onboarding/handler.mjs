const secretPattern = /^[a-f0-9]{64}$/;
const pinPattern = /^\d{6}$/;
const numberPattern = /^[6-9]\d{9}$/;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,"0")).join("");
const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))), b => b.toString(16).padStart(2,"0")).join("");
export async function handle(req, env, http) {
 const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,SUPABASE_ANON_KEY:anon,MSG91_AUTH_KEY:authkey,MSG91_WIDGET_ID:widgetId,SPL_ORIGIN:origin="https://splleadx.vercel.app"}=env;
 // Capacitor serves bundled assets on a dedicated HTTPS loopback origin.
 // Origin is not authentication; existing ticket, PIN, OTP and JWT checks remain mandatory.
 const source=req.headers.get("origin");
 const approved=source===origin||source==="https://splleadx.localhost";
 const headers={"Access-Control-Allow-Origin":approved?source:origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-region","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","Vary":"Origin"};
 const reply=(status,data)=>Response.json(data,{status,headers});
 const fail=(code,status=400)=>reply(status,{ok:false,code});
 if(!approved)return fail("origin",403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return fail("method",405);
 if(!url||!key||!anon)return fail("unavailable",503);
 const service={apikey:key,Authorization:"Bearer "+key};
 const publicAuth={apikey:anon,Authorization:"Bearer "+anon};
 async function call(target,h,body) {
  const response=await http(target,{method:body===undefined?"GET":"POST",headers:{...h,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(9000)});
  if(!response.ok)throw Error("upstream");
  return response.json();
 }
 const rpc=(action,data={})=>call(url+"/rest/v1/rpc/spl_onboarding_backend",service,{p_action:action,p_data:data});
 const provider=async(action,body)=>{
  let response;
  try{
   response=await http("https://api.msg91.com/api/v5/widget/"+action,{method:"POST",headers:{authkey,"Content-Type":"application/json"},body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(9000)});
  }catch{console.warn("spl-onboarding provider",action,"network_or_timeout");throw Error("provider");}
  const r=await response.json().catch(()=>null);
  if(!response.ok||r?.type!=="success"){
   // Allowlisted operational categories only: no phone, OTP, tokens, auth keys or raw response.
   const message=typeof r?.message==="string"?r.message.toLowerCase():"";
   const category=/captcha/.test(message)?"captcha_required":/auth|api.?key|unauthori|credential/.test(message)?"authentication":/widget/.test(message)?"widget_configuration":/credit|balance|wallet|fund|insufficient|quota/.test(message)?"credits_or_quota":/template|dlt|sender|route/.test(message)?"sms_template_or_route":/mobile|identifier|number/.test(message)?"identifier_rejected":/limit|thrott|too many/.test(message)?"provider_rate_limit":/otp|code/.test(message)?"otp_rejected":"provider_rejected";
   console.warn("spl-onboarding provider",action,response.status,category,/^[a-z]{2}-[a-z]+-[0-9]$/.test(env.SB_REGION||"")?env.SB_REGION:"unknown_region");
   throw Error("provider");
  }
  return r;
 };
 const outcome=r=>reply(200,r?.ok?r:{ok:false,code:r?.code||"unavailable"});
 try {
  const raw=await req.text();
  if(raw.length>4096)return fail("invalid");
  const input=JSON.parse(raw);
  if(!input||typeof input!=="object")return fail("invalid");
  if(input.action==="status"){
   const status=await rpc("status");
   return outcome({...status,sms:!!(authkey&&widgetId)});
  }
  if(typeof input.secret!=="string"||!secretPattern.test(input.secret))return fail("invalid");
  const h=await hash(input.secret);
  if(input.action==="forget")return outcome(await rpc("forget",{hash:h}));
  if(input.action==="send_phone"){
   if(!authkey||!widgetId)return fail("sms_unavailable",503);
   if(typeof input.mobile!=="string"||!numberPattern.test(input.mobile))return fail("invalid");
   const started=await rpc("phone_start",{hash:h,mobile:input.mobile});
   if(!started.ok)return outcome(started);
   try {
    const sent=await provider("sendOtp",{widgetId,identifier:"91"+input.mobile});
    const ref=sent.reqId??sent.message?.reqId??sent.message;
    if(typeof ref!=="string"||!/^[-\w.]{1,255}$/.test(ref)){console.warn("spl-onboarding provider sendOtp invalid_reference");throw Error("reference");}
    return outcome(await rpc("phone_sent",{hash:h,provider_ref:ref}));
   }catch{await rpc("phone_sent",{hash:h,provider_ref:null}).catch(()=>{});return fail("sms_unavailable",503);}
  }
  if(input.action==="verify_phone"){
   if(!authkey||!widgetId||typeof input.otp!=="string"||!pinPattern.test(input.otp))return fail("invalid");
   const attempt=await rpc("phone_attempt",{hash:h});
   if(!attempt.ok)return outcome(attempt);
   let verified=false;
   try {
    const {message:token}=await provider("verifyOtp",{widgetId,reqId:attempt.provider_ref,otp:input.otp});
    if(typeof token!=="string"||!token)throw Error("token");
    const {message:number}=await provider("verifyAccessToken",{"access-token":token});
    verified=typeof number==="string"&&number==="91"+attempt.mobile;
   }catch{}
   return outcome(await rpc("phone_result",{hash:h,verified}));
  }
  if(input.action==="send_email"){
   if(typeof input.email!=="string"||typeof input.name!=="string")return fail("invalid");
   const email=input.email.trim().toLowerCase();
   const reserved=await rpc("reserve",{hash:h,email,name:input.name,referral:typeof input.referral==="string"?input.referral:"",terms_revision:input.terms_revision,privacy_revision:input.privacy_revision,terms_accepted:input.terms_accepted===true,privacy_accepted:input.privacy_accepted===true,adult_confirmed:input.adult_confirmed===true});
   if(!reserved.ok)return outcome(reserved);
   try {
    const created=await call(url+"/auth/v1/signup?redirect_to="+encodeURIComponent(origin+"/login"),publicAuth,{email,password:random()+"!Aa9",data:{spl_onboarding_secret:input.secret}});
    const user=created.user??created;
    const claimed=await rpc("claimed",{hash:h});
    // The email OTP must be independently confirmed by Auth, not a signup response.
    if(!claimed.ok||claimed.user_id!==user.id||created.access_token||user.email_confirmed_at)return fail("email_unavailable",503);
    return reply(200,{ok:true});
   } catch{return fail("email_unavailable",503);}
  }
  if(input.action==="enroll_pin"){
   if(typeof input.pin!=="string"||!pinPattern.test(input.pin))return fail("invalid");
   const bearer=req.headers.get("authorization")||"";
   if(!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(bearer))return fail("reauth",401);
   const user=await call(url+"/auth/v1/user",{apikey:anon,Authorization:bearer}).catch(()=>null);
   if(!user?.email_confirmed_at||!uuid.test(user.id))return fail("reauth",401);
   const claims=JSON.parse(atob(bearer.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
   if(claims.role!=="authenticated"||claims.sub!==user.id||!uuid.test(claims.session_id))return fail("reauth",401);
   return outcome(await rpc("enroll",{hash:h,pin:input.pin,user_id:user.id,session_id:claims.session_id,old_hash:typeof input.old_secret==="string"&&secretPattern.test(input.old_secret)?await hash(input.old_secret):null}));
  }
  if(input.action==="pin_login"){
   if(typeof input.pin!=="string"||!pinPattern.test(input.pin))return fail("invalid");
   const verified=await rpc("pin_login",{hash:h,pin:input.pin});
   if(!verified.ok)return outcome(verified);
   if(!uuid.test(verified.user_id)||typeof verified.email!=="string")return fail("unavailable",503);
   const generated=await call(url+"/auth/v1/admin/generate_link",service,{type:"magiclink",email:verified.email});
   const token=generated.hashed_token??generated.properties?.hashed_token;
   const id=generated.id??generated.user?.id;
   if(id!==verified.user_id||typeof token!=="string"||!token)return fail("unavailable",503);
   const signed=await call(url+"/auth/v1/verify",publicAuth,{type:"magiclink",token_hash:token});
   if(signed.user?.id!==verified.user_id||typeof signed.access_token!=="string"||typeof signed.refresh_token!=="string")return fail("unavailable",503);
   return reply(200,{ok:true,access_token:signed.access_token,refresh_token:signed.refresh_token});
  }
  return fail("invalid");
 }catch{return fail("unavailable",503);}
}

