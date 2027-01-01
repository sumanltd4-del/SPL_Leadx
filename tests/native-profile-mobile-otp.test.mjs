import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../supabase/functions/mobile-otp/handler.mjs';
const web='https://splleadx.vercel.app', native='https://splleadx.localhost', url='https://test.invalid';
const env={SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:'synthetic',MSG91_AUTH_KEY:'synthetic',MSG91_WIDGET_ID:'synthetic'};
test('profile verification preflight permits only dedicated native and existing website origins',async()=>{
 let called=0;const fetch=async()=>{called++;throw Error('unexpected')};
 for(const origin of [web,native]){
  const res=await handle(new Request(url,{method:'OPTIONS',headers:{origin}}),env,fetch);
  assert.equal(res.status,204);assert.equal(res.headers.get('access-control-allow-origin'),origin);
  const unauthorized=await handle(new Request(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({action:'status'})}),env,fetch);
  assert.equal(unauthorized.status,401);
 }
 for(const origin of ['https://localhost','http://splleadx.localhost','https://splleadx.localhost.invalid','null']){
  const res=await handle(new Request(url,{method:'OPTIONS',headers:{origin}}),env,fetch);
  assert.equal(res.status,403);assert.notEqual(res.headers.get('access-control-allow-origin'),origin);
 }
 assert.equal(called,0);
});
