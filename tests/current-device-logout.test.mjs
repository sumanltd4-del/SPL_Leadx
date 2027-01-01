import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const auth=read("src/context/AuthContext.jsx");
const security=read("src/pages/SecuritySessionsPrivacyPage.jsx");

test("normal sign-out revokes only the current browser session",async()=>{
  const code=auth.slice(auth.indexOf("  const logout = useCallback"),auth.indexOf("  const refreshSession = useCallback"));
  let scopes=[], cleared=0;
  const logout=runInNewContext(code+"\nlogout",{
    useCallback:fn=>fn,checkConfiguration:()=>({configured:true}),
    supabase:{auth:{signOut:async opts=>{scopes.push(opts.scope);return {error:null};}}},
    clearLocalAuth:()=>{cleared++}
  });
  assert.equal((await logout()).error,null);
  assert.deepEqual(scopes,["local"]);
  assert.equal(cleared,1);
});
test("current-device logout failure stays on the current page",async()=>{
 const code=security.slice(security.indexOf("  async function handleLogoutCurrentDevice"),security.indexOf("  async function handleLogoutOtherDevices"));
 let navigated=false, error="";
 const logout=runInNewContext(code+"\nhandleLogoutCurrentDevice",{
  activeUserId:"synthetic",setErrorMsg:v=>{error=v;},setStatusMsg:()=>{},setBusy:()=>{},
  logSecurityEvent:async()=>{},logout:async()=>({error:new Error("Synthetic failure")}),navigate:()=>{navigated=true;}
 });
 await logout();
 assert.equal(error,"Synthetic failure");assert.equal(navigated,false);
});
test("explicit other-device and all-device security actions retain their scopes",()=>{
 assert.match(security,/signOut\(\{ scope: "others" \}\)/);
 assert.match(security,/signOut\(\{ scope: "global" \}\)/);
});
