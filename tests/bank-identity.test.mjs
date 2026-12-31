import test from "node:test";
import assert from "node:assert/strict";
import {readBankContext, nameMatches, bankNameLabel} from "../src/utils/bankIdentity.js";
const own={user_id:"member-a",name:"Current PAN Name",source:"manual_document",pending_change:false,approved_bank_matches:true};
test("current name is account-bound and stale signup metadata never used",()=>{
 const value=readBankContext({...own,user_metadata:{full_name:"Old Name"}}, "member-a");
 assert.equal(value.name,"Current PAN Name");assert.equal(value.approvedBankMatches,true);
 assert.equal(readBankContext(own,"member-b"),null);
 assert.equal(readBankContext(null,"member-a"),null);
 assert.equal(readBankContext({...own,pending_change:null},"member-a"),null);
});
test("normalization admits only matching names, does not hide differences",()=>{
 assert.ok(nameMatches("  Current  PAN name ",own.name));
 assert.ok(!nameMatches("Old Name",own.name));assert.ok(!nameMatches("",""));
});
test("identity conflict fails closed and registered name isn't called KYC verified",()=>{
 assert.equal(readBankContext({...own,source:"identity_conflict"},"member-a").name,"");
 assert.equal(readBankContext({...own,source:"unavailable"},"member-a").name,"");
 assert.match(bankNameLabel("registered_profile"),/KYC not confirmed/);
 assert.match(bankNameLabel("manual_document"),/manually approved/);
});
