import test from "node:test";
import assert from "node:assert/strict";
import {buildMessage,providerOutcome} from "../supabase/functions/spl-push-dispatch/templates.mjs";
import {validPushId,pushInboxPath} from "../mobile/push-rules.mjs";
const id="12345678-1234-1234-1234-123456789abc";
const base={notification_id:id,token:"test_not_a_real_fcm_address_123456789",title:"Private PAN",message:"1234567890",user_id:"private name",action_url:"https://evil.invalid"};
test("push payload is privacy-safe and carries only validated notification id",()=>{
 const p=buildMessage({...base,kind:"withdrawal"}).message;
 assert.equal(p.android.notification.visibility,"PRIVATE");
 assert.equal(p.android.notification.channel_id,"spl_activity_v1");
 assert.equal(p.android.priority,"HIGH");
 assert.deepEqual(p.data,{notification_id:id});
 assert.ok(!JSON.stringify(p).includes("Private PAN"));
 assert.ok(!JSON.stringify(p).includes("evil.invalid"));
 assert.ok(!JSON.stringify(p).includes("private name"));
});
test("offers use optional channel and normal priority",()=>{
 const p=buildMessage({...base,kind:"offer"}).message;
 assert.equal(p.android.notification.channel_id,"spl_offers_v1");
 assert.equal(p.android.priority,"NORMAL");
});
test("only valid notification IDs route to owned inbox",()=>{
 assert.equal(pushInboxPath(id),"/app/notifications");
 assert.equal(pushInboxPath("https://evil.invalid"),null);
 assert.equal(validPushId("../admin"),false);
 assert.throws(()=>buildMessage({...base,notification_id:"bad"}));
});
test("provider results distinguish retry and unregistered token",()=>{
 assert.equal(providerOutcome(200,{name:"projects/test/messages/demo"}),"sent");
 assert.equal(providerOutcome(404,{error:{details:[{errorCode:"UNREGISTERED"}]}}),"invalid");
 assert.equal(providerOutcome(429,{}),"retry");
 assert.equal(providerOutcome(503,{}),"retry");
 assert.equal(providerOutcome(400,{}),"failed");
});
