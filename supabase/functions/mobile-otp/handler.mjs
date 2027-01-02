const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const phone = /^91[6-9]\d{9}$/;
export async function handle(req, env, http) {
  const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,MSG91_AUTH_KEY:authkey,
    MSG91_WIDGET_ID:widgetId,SPL_ORIGIN:origin='https://splleadx.vercel.app'} = env;
  const source = req.headers.get('origin');
  const approved = Boolean(origin) && (source===origin || source==='https://splleadx.localhost');
  const headers = {'Access-Control-Allow-Origin':approved ? source : (origin || 'null'),
    'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
  const reply = (status,error) => Response.json({error},{status,headers});
  const ok = data => Response.json(data,{headers});
  if (!approved) return reply(403,'Origin rejected');
  if (req.method==='OPTIONS') return new Response(null,{status:204,headers});
  if (req.method!=='POST') return reply(405,'POST required');
  if (!url || !key || !authkey || !widgetId) return reply(503,'Verification unavailable');
  const bearer=req.headers.get('authorization') || '';
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(bearer)) return reply(401,'Sign in again');
  const call=async (target,headers,body)=>{
    const res=await http(target,{method:body?'POST':'GET',redirect:'error',
      headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body),
      signal:AbortSignal.timeout(7000)});
    if (!res.ok) throw Error('Upstream rejected');
    return res.json();
  };
  const db=(path,body)=>call(url+'/rest/v1/'+path,{apikey:key,Authorization:'Bearer '+key},body);
  const rpc=(name,args)=>db('rpc/'+name,args);
  async function provider(action,body){
    const result=await call('https://api.msg91.com/api/v5/widget/'+action,{authkey},body);
    if(result.type!=='success') throw Error('Provider rejected');
    return result;
  }
  try {
    const input=await req.json().catch(()=>null);
    if(!input || !['send','retry','verify','status'].includes(input.action)) return reply(400,'Invalid action');
    const user=await call(url+'/auth/v1/user',{apikey:key,Authorization:bearer}).catch(()=>null);
    if(!user || !uuid.test(user.id) || !user.email_confirmed_at) return reply(401,'Sign in and verify your email');
    // Read assurance only after Supabase validates this same JWT.
    const claims=JSON.parse(atob(bearer.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
    if(claims.sub!==user.id || claims.role!=='authenticated' ||
       (user.factors?.some(f=>f.status==='verified') && claims.aal!=='aal2'))
      return reply(403,'Complete sign-in verification');
    const uid=user.id;
    const [profile]=await db('profiles?id=eq.'+uid+'&select=mobile_number,mobile_verified');
    const digits=String(profile.mobile_number||'').replace(/\D/g,'');
    const saved=digits.length===10?'91'+digits:digits;
    if(input.action==='status'){
      if(!profile.mobile_verified || !phone.test(saved)) return ok({verified:false});
      const rows=await db('spl_mobile_otp_requests?select=id&user_id=eq.'+uid+
        '&provider=eq.msg91&status=eq.consumed&consumed_at=not.is.null&mobile_e164=eq.%2B'+saved+'&limit=1');
      return ok({verified:rows.length===1});
    }
    if(profile.mobile_verified) return reply(409,'Refresh your profile');
    if(input.action==='send'){
      const number=saved || ('91'+input.mobile);
      if(!phone.test(number)) return reply(400,'Enter a valid Indian number');
      const request=await rpc('spl_sms_start',{p_user_id:uid,p_mobile:'+'+number}).catch(()=>null);
      if(!request || !uuid.test(request.id)) return reply(429,'Request unavailable. Wait for the active code to expire.');
      const args={p_request_id:request.id,p_user_id:uid};
      try {
      const sent=await provider('sendOtp',{widgetId,identifier:number});
      const id=sent.reqId ?? sent.message?.reqId ?? sent.message;
      if(typeof id!=='string' || !/^[\w.-]{1,255}$/.test(id)) throw Error('Missing request ID');
      const bound=await rpc('spl_bind_mobile_otp_request',{p_request_id:request.id,p_user_id:uid,p_provider_id:id});
      if(bound?.status!=='pending') throw Error('Bind failed');
      return ok({requestId:request.id});
      } catch {
        await rpc('spl_sms_dispatch_result',{...args,p_old_ref:null,p_new_ref:null});
        return reply(502,'SMS could not be confirmed. Wait one minute and try again.');
      }
    }
    if(typeof input.requestId!=='string'||!uuid.test(input.requestId)) return reply(400,'Invalid request');
    if(input.action==='retry'){
      const args={p_request_id:input.requestId,p_user_id:uid};
      const retry=await rpc('spl_sms_retry',args).catch(()=>null);
      if(!retry?.ref) return reply(429,'Resend unavailable. Check your current code.');
      const sent=await provider('retryOtp',{widgetId,reqId:retry.ref});
      const next=sent.reqId ?? sent.message?.reqId ?? sent.message;
      if(typeof next!=='string'||!/^[\w.-]{1,255}$/.test(next)) throw Error('Invalid reference');
      if(next!==retry.ref && await rpc('spl_sms_dispatch_result',{...args,p_old_ref:retry.ref,p_new_ref:next})!==true)
        throw Error('Retry unavailable');
      return ok({resent:true,remaining:retry.remaining});
    }
    if(typeof input.otp!=='string' || !/^\d{6}$/.test(input.otp))
      return reply(400,'Enter the six-digit code');
    const args={p_request_id:input.requestId,p_user_id:uid};
    const attempt=await rpc('spl_begin_otp_verification',args).catch(()=>null);
    if(!attempt?.provider_request_id || !Number.isInteger(attempt.attempt_number))
      return reply(409,'Code expired, locked or already used');
    const n=attempt.attempt_number, reqId=attempt.provider_request_id;
    try {
      const {message:token}=await provider('verifyOtp',{widgetId,reqId,otp:input.otp});
      if(typeof token!=='string'||!token) throw Error('Missing token');
      const {message:number}=await provider('verifyAccessToken',{'access-token':token});
      if(typeof number!=='string'||!phone.test(number)||(saved && saved!==number)||attempt.mobile_e164!=='+'+number) throw Error('Mismatch');
      const done=await rpc('spl_sms_finish',{...args,p_provider_id:reqId,p_mobile:'+'+number,p_attempt:n});
      if(done?.status!=='consumed'||done.mobile_verified!==true) throw Error('Incomplete');
      return ok({verified:true});
    } catch {
      const failed=await rpc('spl_fail_otp_verification',{...args,p_attempt_number:n});
      return reply(failed?.status==='pending'?422:409,failed?.status==='pending'?
        'Verification failed. Check your code.':'Code unavailable. Try again later.');
    }
  } catch { return reply(503,'Verification unavailable. Please try later.'); }
}

