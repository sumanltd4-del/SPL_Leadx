import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("failed OTP resend retains the previous proof and respects cooldown", async () => {
  const source = read("src/pages/RegisterPage.jsx");
  const body = source.slice(source.indexOf(" const sendPhone="), source.indexOf(" const resendEmail="));
  let now = 100000, reject = true, cleared = 0, moved = 0, sent = [];
  const secret = {current:"prior-proof"}, lastSent = {current:0};
  const sendPhone = runInNewContext(body + "\nsendPhone", {
    run: fn=>fn(), mobile:"6990000001", newSecret:()=>"new-proof", secret, lastSent,
    Date:{now:()=>now}, PO:()=>{cleared++}, go:s=>{moved=s},
    onboarding:async(action,payload)=>{
      sent.push({action,payload});
      if(reject) throw new Error("Rate limited");
    }
  });
  await assert.rejects(sendPhone(), /Rate limited/);
  assert.equal(secret.current, "prior-proof");
  assert.equal(cleared, 0);
  assert.equal(moved, 0);
  now+=2000;
  await assert.rejects(sendPhone(), /wait one minute/);
  assert.equal(sent.length, 1);
  now+=60000;reject=false;
  await sendPhone();
  assert.equal(secret.current,"new-proof");
  assert.equal(moved,2);
  assert.equal(cleared,1);
});

test("registration availability has an explicit safe retry after a fetch failure", () => {
  const source = read("src/pages/RegisterPage.jsx");
  assert.match(source, /StatusLoading\(false\)/);
  assert.match(source, /\[statusRetry\]/);
  assert.match(source, /StatusRetry\(n=>n\+1\)/);
  assert.match(source, /disabled=\{!status\?\.registration\|\|!status\?\.sms\}/);
});

test("legacy campaign and admin identity URLs reach the canonical layouts", () => {
  const app = read("src/App.jsx"), user = read("src/layouts/UserLayout.jsx"), admin=read("src/layouts/AdminLayout.jsx");
  assert.match(user, /path="campaigns" element=\{<Navigate to="\/app\/tasks" replace/);
  assert.match(read("src/lib/constants.js"), /campaigns: "\/app\/tasks"/);
  assert.doesNotMatch(app, /path="\/admin\/personal-info-requests"/);
  assert.match(admin, /path="personal-info-requests"[\s\S]{0,180}to="\/admin\/identity-requests"/);
});

test("worker bypasses private routes and unknown same-origin resources", async () => {
  const callbacks={}, puts=[], removes=[], adds=[];
  const cache={addAll:async a=>adds.push(...a),match:async()=>null,put:async (r)=>puts.push(r.url)};
  const headers=new Headers({"content-type":"application/javascript"});
  const response={ok:true,type:"basic",headers,clone:()=>({})};
  const fetch = async () => response;
  runInNewContext(read("public/sw.js"), {
    URL, Response, fetch,
    self: {location:{origin:"https://splleadx.vercel.app"},addEventListener:(e,fn)=>callbacks[e]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},
    caches:{open:async()=>cache,keys:async()=>["spl-leadx-static-v1","spl-leadx-static-v2","unrelated-cache"],delete:async n=>removes.push(n)}
  });
  let init;
  callbacks.install({waitUntil:p=>init=p});await init;
  assert(!adds.includes("/"));
  callbacks.activate({waitUntil:p=>init=p});await init;
  assert.deepEqual(removes,["spl-leadx-static-v1"]);
  const req=(path,opts={})=>{
    let result;
    callbacks.fetch({request:{method:"GET",url:"https://splleadx.vercel.app"+path,mode:"cors",destination:"",...opts},respondWith:v=>result=v});
    return result;
  };
  for(const path of ["/app","/app/wallet","/admin","/admin/kyc","/staff","/login","/register","/partner-login","/api","/unknown-resource","/favicon.svg?token=hidden"]){
    assert.equal(req(path),undefined,path);
  }
  assert.equal(req("/app",{mode:"navigate"}),undefined);
  await req("/assets/app-abc123.js",{destination:"script"});
  assert.deepEqual(puts,["https://splleadx.vercel.app/assets/app-abc123.js"]);
  await req("/legal",{mode:"navigate"});
  assert.equal(puts.length,1);
  headers.set("content-type","text/html");
  await req("/assets/unknown.js",{destination:"script"});
  assert.equal(puts.length,1);
  headers.set("content-type","application/javascript");headers.set("cache-control","private, no-store");
  await req("/assets/private.js",{destination:"script"});
  assert.equal(puts.length,1);
});
