// Resend sandbox integration. No arbitrary recipients or campaign content accepted.
// Only a real, active SPL administrator may check status or send the owner test.
const SITE="https://splleadx.vercel.app";
const SENDER="SPL LEADX <onboarding@resend.dev>";
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const KEY=/^re_[A-Za-z0-9_-]{15,}$/;
const cors={"Access-Control-Allow-Origin":SITE,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-supabase-api-version","Vary":"Origin","Cache-Control":"no-store"};
function json(value,status=200){return new Response(JSON.stringify(value),{status,headers:{...cors,"Content-Type":"application/json;charset=utf-8"}});}
function maskedEmail(value){const at=value.lastIndexOf("@");return value.slice(0,1)+"***"+value.slice(at);}
export function testEmail(){
 return {subject:"SPL LEADX | Email integration test",text:"SPL LEADX — email integration test.\nYour Resend sandbox is connected to the platform. This test email is not a live lead, wallet or account-security notification. No account action is required.\nVisit https://splleadx.vercel.app",html:
 '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#edf0f5;color:#172235;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf0f5"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#fff;border-radius:16px;overflow:hidden"><tr><td style="background:#09162b;padding:30px 28px;border-top:5px solid #d9ad49"><p style="margin:0;color:#f2c96a;font-size:13px;letter-spacing:2px;font-weight:bold">SPL LEADX</p><p style="margin:10px 0 0;color:#e3eaf4;font-size:14px">Partner Platform · Notification Center</p></td></tr><tr><td style="padding:32px 28px"><p style="color:#886327;font-size:12px;font-weight:bold;letter-spacing:1px;margin:0 0 12px">INTEGRATION TEST</p><h1 style="font-size:28px;line-height:1.25;margin:0 0 14px;color:#09162b">Your email connection is ready to test.</h1><p style="font-size:16px;line-height:1.65;margin:0 0 20px;color:#47566a">This is a test message from the SPL LEADX notification system using Resend. It confirms the sending request reached the email provider; it is not a real lead, payout or security notification.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;border:1px solid #e1e6ee;border-radius:12px"><tr><td style="padding:18px"><p style="margin:0 0 6px;font-size:13px;color:#64748b">Environment</p><strong style="font-size:15px;color:#172235">Sandbox · Owner test only</strong></td></tr></table><p style="font-size:14px;color:#47566a;line-height:1.6;margin:20px 0">No account action is required. Live user email delivery remains disabled until a verified sending domain is connected.</p><a href="https://splleadx.vercel.app" style="display:inline-block;background:#d9ad49;color:#09162b;border-radius:9px;padding:14px 20px;font-size:14px;font-weight:bold;text-decoration:none">Open SPL LEADX</a></td></tr><tr><td style="padding:20px 28px;background:#f4f6f9;border-top:1px solid #e1e6ee;font-size:12px;line-height:1.6;color:#64748b">SPL LEADX · Earn. Connect. Grow.<br>Automated integration test. Please do not reply.</td></tr></table></td></tr></table></body></html>'};
}
export function makeHandler({env,fetcher=fetch,now=()=>new Date()}){
  return async (req)=>{
    const origin=req.headers.get("origin");
    if(origin && origin!==SITE) return json({error:"Origin not allowed"},403);
    if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
    if(req.method!=="POST")return json({error:"Method not allowed"},405);
    const bearer=req.headers.get("authorization")||"";
    if(!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(bearer))return json({error:"Authentication required"},401);
    const url=env("SUPABASE_URL"),anon=env("SUPABASE_ANON_KEY");
    if(!url||!anon)return json({error:"Authentication service unavailable"},503);
    const headers={"authorization":bearer,"apikey":anon,"content-type":"application/json"};
    try{
      const auth=await fetcher(url+"/auth/v1/user",{headers,signal:AbortSignal.timeout(8000)});
      if(!auth.ok)return json({error:"Invalid or expired user session"},401);
      const user=await auth.json();
      if(!user?.id)return json({error:"Invalid user session"},401);
      const check=async(name)=>{
        const response=await fetcher(url+"/rest/v1/rpc/"+name,{method:"POST",headers,body:"{}",signal:AbortSignal.timeout(8000)});
        return response.ok && await response.json()===true;
      };
      if(!await check("is_spl_admin")||!await check("is_account_active"))return json({error:"Active administrator access required"},403);
    }catch{return json({error:"Unable to verify administrator access"},503);}
    let body;
    try{
      const raw=await req.text();
      if(raw.length>256)return json({error:"Invalid request"},400);
      body=JSON.parse(raw);
    }catch{return json({error:"Invalid request"},400);}
    if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).some(k=>k!=="action")||!["status","send_test"].includes(body.action))return json({error:"Unsupported action"},400);
    const key=env("SPL_RESEND_API_KEY")||"",recipient=(env("SPL_RESEND_TEST_RECIPIENT")||"").trim();
    const configured=KEY.test(key)&&EMAIL.test(recipient)&&recipient.length<=254;
    const status={provider:"resend",mode:"sandbox",configured,liveSending:false,sender:"onboarding@resend.dev",recipient:configured?maskedEmail(recipient):null};
    if(body.action==="status")return json(status);
    if(!configured)return json({...status,error:"Resend sandbox secrets are not configured"},503);
    try{
      // One stable send per UTC date across admin sessions; retrying cannot send
      // duplicates during Resend's documented idempotency window.
      const date=now().toISOString().slice(0,10);
      const email=testEmail();
      const response=await fetcher("https://api.resend.com/emails",{
        method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"spl-leadx-integration-test/"+date},
        body:JSON.stringify({from:SENDER,to:[recipient],...email}),signal:AbortSignal.timeout(15000)
      });
      if(!response.ok)return json({...status,error:"Resend did not accept the test email. Check provider logs and sender restrictions.",providerStatus:response.status},502);
      const result=await response.json();
      if(typeof result?.id!=="string"||!/^[a-zA-Z0-9-]{1,100}$/.test(result.id))return json({...status,error:"Unconfirmed provider response. Check Resend before retrying."},502);
      return json({...status,accepted:true,delivery:"provider_accepted",emailId:result.id});
    }catch{return json({...status,error:"Unable to confirm delivery request. Retry today using the same daily idempotency key."},502);}
  };
}
