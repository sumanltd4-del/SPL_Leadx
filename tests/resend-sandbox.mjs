import assert from "node:assert/strict";
import {makeHandler,testEmail} from "../supabase/functions/spl-resend-sandbox/handler.mjs";
import {readFileSync} from "node:fs";
const recipient="owner@example.test", key="re_synthetic_key_for_test_only_12345";
const origin="https://splleadx.vercel.app", bearer="Bearer aaa.bbb.ccc";
const config={SUPABASE_URL:"https://fixture.supabase.test",SUPABASE_ANON_KEY:"fixture-anon-key",SPL_RESEND_API_KEY:key,SPL_RESEND_TEST_RECIPIENT:recipient};
function fixture(overrides={}){
 const calls=[], replies={auth:true,admin:true,active:true,provider:true,...overrides};
 const fetcher=async(url,opts)=>{
  calls.push({url,opts});
  if(url.endsWith("/auth/v1/user"))return Response.json(replies.auth?{id:"fake-admin"}:{error:"invalid"},{status:replies.auth?200:401});
  if(url.endsWith("/rpc/is_spl_admin"))return Response.json(replies.admin);
  if(url.endsWith("/rpc/is_account_active"))return Response.json(replies.active);
  if(url==="https://api.resend.com/emails"){
   if(!replies.provider)return Response.json({message:key},{status:422});
   return Response.json(replies.invalidProvider?{}:{id:"test-provider-id"});
  }
  throw new Error("Unexpected network call");
 };
 const send=makeHandler({fetcher,env:(n)=>({...config,...replies.env})[n],now:()=>new Date("2026-12-30T12:00:00Z")});
 const req=(body,headers={},method="POST")=>send(new Request(origin+"/fixture",{method,headers:{origin,authorization:bearer,...headers},...(method==="POST"?{body:JSON.stringify(body)}:{})}));
 return {req,calls};
}
let f=fixture();let r=await f.req({action:"status"});assert.equal(r.status,200);let j=await r.json();assert.equal(j.configured,true);assert.equal(j.liveSending,false);assert.equal(j.recipient,"o***@example.test");assert.equal(f.calls.length,3);assert.doesNotMatch(JSON.stringify(j),new RegExp(key));
for(const overrides of [{auth:false},{admin:false},{active:false}]){
 f=fixture(overrides);r=await f.req({action:"send_test"});assert.ok([401,403].includes(r.status));assert.ok(!f.calls.some(c=>c.url.includes("api.resend.com")));
}
f=fixture();r=await f.req({action:"send_test"},{authorization:""});assert.equal(r.status,401);assert.equal(f.calls.length,0);
r=await f.req({action:"send_test"},{origin:"https://attacker.example"});assert.equal(r.status,403);assert.equal(f.calls.length,0);
r=await f.req({},{},"OPTIONS");assert.equal(r.status,204);assert.equal(f.calls.length,0);
r=await f.req({action:"send_test",to:"attacker@example.com"});assert.equal(r.status,400);assert.ok(!f.calls.some(c=>c.url.includes("api.resend.com")));
f=fixture({env:{SPL_RESEND_API_KEY:""}});r=await f.req({action:"send_test"});assert.equal(r.status,503);assert.ok(!f.calls.some(c=>c.url.includes("api.resend.com")));
f=fixture();r=await f.req({action:"send_test"});j=await r.json();assert.equal(r.status,200);assert.equal(j.accepted,true);assert.equal(j.delivery,"provider_accepted");assert.equal(j.emailId,"test-provider-id");assert.doesNotMatch(JSON.stringify(j),new RegExp(key));let p=f.calls.at(-1);assert.equal(p.url,"https://api.resend.com/emails");assert.equal(p.opts.headers.Authorization,"Bearer "+key);assert.equal(p.opts.headers["Idempotency-Key"],"spl-leadx-integration-test/2026-12-30");
assert.deepEqual(JSON.parse(p.opts.body).to,[recipient]);assert.match(JSON.parse(p.opts.body).from,/onboarding@resend.dev/);assert.match(JSON.parse(p.opts.body).html,/Sandbox/);
await f.req({action:"send_test"});assert.equal(f.calls.at(-1).opts.headers["Idempotency-Key"],p.opts.headers["Idempotency-Key"]);
for(const overrides of [{provider:false},{invalidProvider:true}]){
 f=fixture(overrides);r=await f.req({action:"send_test"});assert.equal(r.status,502);assert.doesNotMatch(await r.text(),new RegExp(key));
}
assert.match(testEmail().html,/https:\/\/splleadx.vercel.app/);
const card=readFileSync(new URL("../src/components/admin/ResendIntegrationCard.jsx",import.meta.url),"utf8");
assert.match(card,/functions.invoke\("spl-resend-sandbox"/);assert.doesNotMatch(card,/SPL_RESEND_API_KEY|api\.resend\.com|onboarding@resend\.dev/);assert.match(card,/emailId/);assert.match(card,/liveSending!==false/);
console.log("Resend sandbox regression passed: admin-only, fail-closed auth and CORS, exact allowed request, secret handling, fixed recipient and sender, no live sending, retry idempotency, provider errors and UI contract. No external sends.");
