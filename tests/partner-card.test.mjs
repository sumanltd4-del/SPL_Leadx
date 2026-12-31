import {test} from "node:test";
import assert from "node:assert/strict";
import {safePanMask,parseCardId,formatCardId,safeCard,verifiedCardResponse,renderPartnerCard,formatMemberDate} from "../src/utils/partnerCard.js";
const id="2fcaaabe-168a-4a14-b439-f0e2147c116e";
const card={id,name:"Synthetic Partner",issued_at:"2026-12-31T08:00:00Z",joined_at:"2024-03-01T10:00:00Z",dob:"1990-01-01",pan:"ABCDF1234X",email:"private@example.invalid",mobile:"SECRET MOBILE",address:"SECRET ADDRESS"};
const checks={email:true,mobile:true,identity:true,address:true,active:true};
test("only an already-masked PAN ending is rendered, never a full or malformed value",()=>{
 assert.equal(safePanMask("••••••123X"),"••••••123X");assert.equal(safePanMask("******123X"),"••••••123X");
 for(const s of ["ABCDF1234X","123X","••••••1234","••••••123x","••••••123X extra",null])assert.equal(safePanMask(s),"");
});
test("stable references round-trip, private metadata is discarded",()=>{
 assert.equal(parseCardId(formatCardId(id)),id);assert.equal(parseCardId("SPL-123"),null);
 assert.deepEqual(safeCard(card),{id,name:card.name,issued_at:card.issued_at,joined_at:card.joined_at});
 assert.equal(safeCard({...card,name:"a"}),null);
});
test("own account and all five server checks required",()=>{
 assert.throws(()=>verifiedCardResponse({user_id:"other",eligible:true,checks,card},"member"));
 assert.equal(verifiedCardResponse({user_id:"member",eligible:false,checks,card},"member").card,null);
 assert.equal(verifiedCardResponse({user_id:"member",eligible:true,checks:{...checks,mobile:false},card},"member").card,null);
 assert.deepEqual(verifiedCardResponse({user_id:"member",eligible:true,checks,card},"member").card,safeCard(card));
});
test("artwork contains membership fields only and same result used for exports",()=>{
 const texts=[]; const grad={addColorStop(){}};
 const ctx=new Proxy({measureText:s=>({width:s.length*28}),fillText:s=>texts.push(s),createLinearGradient:()=>grad,createRadialGradient:()=>grad},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const canvas={getContext:()=>ctx};
 renderPartnerCard(canvas,card);
 assert.equal(canvas.width,1260);assert.equal(canvas.height,800);
 assert.deepEqual(texts,["SPL LEADX","VERIFIED",card.name,"JOINED DATE",formatMemberDate(card.joined_at)]);
 assert.ok(!texts.includes(formatCardId(id)));assert.ok(!texts.includes(formatMemberDate(card.issued_at)));
 for(const forbidden of [card.dob,card.pan,card.email,card.mobile,card.address])assert.ok(!texts.some(t=>t.includes(forbidden)));
});
