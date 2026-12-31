import {test} from "node:test";
import assert from "node:assert/strict";
import {manualIdentityStatus,manualReviewLabel} from "../src/utils/manualIdentityStatus.js";
const user_id="user-a";
test("approved manual document and current name, even if collection paused",()=>{
 const status=manualIdentityStatus({user_id,ready:false,case:{status:"approved",name_current:true,name:"Synthetic Name",pan_mask:"••••••123X"}},user_id);
 assert.equal(status.nameVerified,true);assert.equal(status.steps,2);assert.equal(status.status,"approved");assert.match(manualReviewLabel(status.status),/manual/);
});
test("approved stale name does not override existing name",()=>{
 const s=manualIdentityStatus({user_id,case:{status:"approved",name_current:false,name:"Old Name"}},user_id);
 assert.equal(s.nameVerified,false);assert.equal(s.name,"");assert.equal(s.steps,2);
});
test("pending, rejected, never imply verification",()=>{
 for(const v of ["pending","rejected","withdrawn","expired"])assert.equal(manualIdentityStatus({user_id,case:{status:v,name_current:true,name:"Test"}},user_id).nameVerified,false);
});
test("wrong account rejected and paused status distinct",()=>{
 assert.equal(manualIdentityStatus({user_id,case:{status:"approved",name_current:true}},"user-b").status,"unavailable");
 assert.equal(manualIdentityStatus({user_id,ready:true},user_id).status,"required");
 assert.equal(manualIdentityStatus({user_id,ready:false},user_id).status,"unavailable");
});
