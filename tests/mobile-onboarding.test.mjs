import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../supabase/functions/spl-onboarding/handler.mjs';
const origin='https://splleadx.vercel.app', url='https://test.invalid', env={SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:'service-test',SUPABASE_ANON_KEY:'anon-test',MSG91_AUTH_KEY:'msg-test',MSG91_WIDGET_ID:'widget-test',SPL_ORIGIN:origin};
const secret='a'.repeat(64), uid='d86f240d-2f3a-42b8-8df5-c3ae68be67f1';
const req=(body,headers={})=>new Request(url+'/functions/v1/spl-onboarding',{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)});
const json=x=>Response.json(x);
test('non-approved origin and malformed secret cannot use service credentials',async()=>{
 let called=0;const fetch=async()=>{called++;throw Error('unexpected')};
 assert.equal((await handle(req({action:'pin_login',secret,pin:'591837'},{origin:'https://other.invalid'}),env,fetch)).status,403);
 assert.equal((await handle(req({action:'pin_login',secret:'short',pin:'591837'}),env,fetch)).status,400);
 assert.equal(called,0);
});
test('only web and dedicated native origins get preflight support; native PIN still needs server validation',async()=>{
 const native='https://splleadx.localhost';
 let called=0;
 const fetch=async(target,options)=>{called++;assert.match(target,/rpc/);assert.equal(JSON.parse(options.body).p_action,'pin_login');return json({ok:false,code:'incorrect_pin'});};
 for(const source of [origin,native]){
  const response=await handle(new Request(url,{method:'OPTIONS',headers:{origin:source}}),env,fetch);
  assert.equal(response.status,204);assert.equal(response.headers.get('access-control-allow-origin'),source);
 }
 for(const source of ['https://localhost','https://splleadx.localhost.evil.invalid','http://splleadx.localhost','null']){
  const response=await handle(new Request(url,{method:'OPTIONS',headers:{origin:source}}),env,fetch);
  assert.equal(response.status,403);assert.notEqual(response.headers.get('access-control-allow-origin'),source);
 }
 assert.equal(called,0);
 const denied=await handle(req({action:'pin_login',secret,pin:'591837'},{origin:native}),env,fetch);
 assert.equal((await denied.json()).code,'incorrect_pin');assert.equal(called,1);
});
test('SMS sending first reserves a rate-limited ticket and never returns provider ref',async()=>{
 const actions=[];
 const fetch=async(target,options)=>{
  const body=JSON.parse(options.body);
  if(target.includes('/rpc/')){actions.push(body.p_action);assert.equal(options.headers.Authorization,'Bearer service-test');return json({ok:true});}
  assert.match(target,/sendOtp$/);assert.equal(body.identifier,'916990000001');assert.equal(options.headers.authkey,'msg-test');actions.push('provider_send');return json({type:'success',reqId:'request-1'});
 };
 const result=await (await handle(req({action:'send_phone',secret,mobile:'6990000001'}),env,fetch)).json();
 assert.deepEqual(result,{ok:true});assert.deepEqual(actions,['phone_start','provider_send','phone_sent']);
});
test('rate limit is checked before sending SMS',async()=>{
 const fetch=async(target)=>{assert.match(target,/rpc/);return json({ok:false,code:'phone_unavailable'});};
 assert.deepEqual(await (await handle(req({action:'send_phone',secret,mobile:'6990000001'}),env,fetch)).json(),{ok:false,code:'phone_unavailable'});
});
test('provider token for a different phone is rejected, successful provider proof is accepted',async()=>{
 for(const [number,valid] of [['916990000002',false],['916990000001',true]]){
  const calls=[];const fetch=async(target,options)=>{
   const b=JSON.parse(options.body);
   if(b.p_action==='phone_attempt')return json({ok:true,mobile:'6990000001',provider_ref:'req'});
   if(b.p_action==='phone_result'){calls.push(b.p_data.verified);return json({ok:b.p_data.verified,code:b.p_data.verified?undefined:'invalid'});}
   if(target.endsWith('verifyOtp'))return json({type:'success',message:'provider-token'});
   assert.match(target,/verifyAccessToken$/);return json({type:'success',message:number});
  };
  const data=await (await handle(req({action:'verify_phone',secret,otp:'341892'}),env,fetch)).json();
  assert.equal(data.ok,valid);assert.deepEqual(calls,[valid]);
 }
});
test('email signup requires claimed phone proof and does not return signup credentials',async()=>{
 const fetch=async(target,options)=>{
  const b=JSON.parse(options.body);
  if(b.p_action==='reserve'){assert.equal(b.p_data.adult_confirmed,true);assert.equal(b.p_data.terms_revision,1);return json({ok:true,id:'reserved'});}
  if(b.p_action==='claimed')return json({ok:true,user_id:uid});
  assert.match(target,/\/auth\/v1\/signup/);assert.equal(b.data.spl_onboarding_secret,secret);assert.notEqual(b.password,secret);return json({id:uid,email_confirmed_at:null});
 };
 const result=await (await handle(req({action:'send_email',secret,email:'test@example.invalid',name:'Synthetic User',adult_confirmed:true,terms_revision:1,privacy_revision:1,terms_accepted:true,privacy_accepted:true}),env,fetch)).json();
 assert.deepEqual(result,{ok:true});
});
test('PIN login creates Auth session only after trusted device and PIN RPC, no token on mismatched identity',async()=>{
 for(const mismatch of [true,false]){
  const seen=[];const fetch=async(target,options)=>{
   const b=JSON.parse(options.body);
   if(b.p_action==='pin_login'){seen.push('pin');return json({ok:true,user_id:uid,email:'test@example.invalid'});}
   if(target.endsWith('generate_link')){seen.push('link');return json({id:mismatch?'00000000-0000-0000-0000-000000000000':uid,hashed_token:'test-hash'});}
   assert.match(target,/\/verify$/);seen.push('verify');assert.equal(b.token_hash,'test-hash');return json({user:{id:uid},access_token:'access-test',refresh_token:'refresh-test'});
  };
  const result=await (await handle(req({action:'pin_login',secret,pin:'591837'}),env,fetch)).json();
  assert.equal(result.ok,!mismatch);assert.deepEqual(seen,mismatch?['pin','link']:['pin','link','verify']);
 }
});
test('a wrong PIN or unauthenticated enrollment never enters auth session creation',async()=>{
 const calls=[];const fetch=async(target,options)=>{calls.push(target);assert.match(target,/rpc/);return json({ok:false,code:'incorrect_pin'});};
 assert.equal((await (await handle(req({action:'pin_login',secret,pin:'591838'}),env,fetch)).json()).code,'incorrect_pin');
 assert.equal((await handle(req({action:'enroll_pin',secret,pin:'591837'}),env,fetch)).status,401);
 assert.equal(calls.length,1);
});

