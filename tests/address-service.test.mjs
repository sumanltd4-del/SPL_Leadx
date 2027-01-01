import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../src/services/addressService.js", import.meta.url), "utf8");
const body = source.slice(source.indexOf("export async function fetchMyAddress"), source.indexOf("export function isValidIndianPin")).replace("export async function", "async function");
function setup(status, {reason = "incomplete", rpcError = false, noAddress = false} = {}) {
  let selected, filter, rpcCalls = 0;
  const record = {state_code:1,district_code:2,verification_status:status};
  const query = {
    select: value => { selected=value; return query; },
    eq: (col, val) => { filter=[col,val]; return query; },
    maybeSingle: async () => ({ data:noAddress?null:record, error:null }),
  };
  const client = {auth:{getUser:async()=>({data:{user:{id:"member-fixture"}}})},
    from: table=>{assert.equal(table,"spl_user_addresses");return query;},
    rpc: async name=>{assert.equal(name,"spl_my_address_reason");rpcCalls++; return {data:reason,error:rpcError?{}:null};}};
  const fetchMyAddress = runInNewContext(body+"\nfetchMyAddress", {getClient:()=>client,
    fetchIndiaStates:async()=>[{state_code:1,state_name:"Fixture State"}],
    fetchIndiaDistricts:async()=>[{district_code:2,district_name:"Fixture District"}]});
  return { fetchMyAddress, info:()=>({ selected,filter,rpcCalls }) };
}

test("member address uses only permitted columns and keeps verification state", async () => {
  const {fetchMyAddress,info}=setup("verified");
  const result=await fetchMyAddress();
  assert.equal(result.is_verified,true);
  assert.equal(result.address_locked,true);
  assert.equal(result.state_name,"Fixture State");
  assert.doesNotMatch(info().selected,/verification_note|verification_method|verified_by/);
  assert.deepEqual(info().filter,["user_id","member-fixture"]);
  assert.equal(info().rpcCalls,0);
});
test("correction reason stays allow-listed without blocking address access", async()=>{
  let fixture=setup("verification_required");
  let result=await fixture.fetchMyAddress();
  assert.equal(result.verification_note,"incomplete");
  assert.equal(result.address_locked,false);
  assert.equal(fixture.info().rpcCalls,1);
  for (const options of [{reason:"private note"},{rpcError:true}]) {
    fixture=setup("rejected",options); result=await fixture.fetchMyAddress();
    assert.equal(result.verification_note,null); assert.equal(result.address_locked,true);
  }
});
test("a member without an address can add one without reviewer RPC",async()=>{
  const {fetchMyAddress,info}=setup("pending",{noAddress:true});
  assert.equal(await fetchMyAddress(),null);assert.equal(info().rpcCalls,0);
});
