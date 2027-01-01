import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const review=read("src/components/DocumentKycReview.jsx");
const admin=read("src/pages/admin/AdminKycPage.jsx");

test("normal review queue shows actionable collection state, not operational metrics",()=>{
  for(const label of ["Latest successful scheduled run","Retained evidence capacity","Last retention sweep","Collection readiness","Manual review does not validate"]) assert(!review.includes(label),label);
  assert.match(review,/New submissions/);
  assert.match(review,/Pause submissions/);
  assert.match(review,/Enable submissions/);
  assert.match(review,/Existing requests can still be reviewed/);
  assert.match(review,/Filter document requests/);
});

test("UI reduction preserves fail-closed readiness and capacity checks",()=>{
  const declaration=review.match(/const canEnable=Boolean\([^\n]+\);/)[0];
  const canEnable=health=>runInNewContext(declaration+"\ncanEnable",{health});
  assert.equal(canEnable({can_enable:true,retained_cases:1,capacity:50}),true);
  for(const health of [null,{can_enable:false,retained_cases:1,capacity:50},{can_enable:true,retained_cases:50,capacity:50},{can_enable:true,retained_cases:51,capacity:50},{can_enable:true,retained_cases:1},{can_enable:true,retained_cases:"1",capacity:50}]) assert.equal(canEnable(health),false);
  assert.match(review,/supabase\.rpc\("spl_document_health"\)/);
  assert.match(review,/action==="enable"&&!canEnable/);
  assert.match(review,/!queue\.enabled&&!canEnable/);
});

test("manual approval, evidence and independent-review protections remain",()=>{
  assert.match(review,/if\(!access\.mfa\)return <AccessMfaGate/);
  assert.match(review,/if\(row\?\.own_request\)/);
  assert.match(review,/matchesSubmittedDocument\(row,name,tail\)/);
  assert.match(review,/setTimeout\(close,10\*60\*1000\)/);
  assert.match(review,/document\.hidden/);
  assert.match(review,/not government PAN validation or biometric verification/);
  assert.match(review,/Do not download, screenshot or share/);
});

test("legacy reports remain reachable but collapsed by default",()=>{
  assert.match(admin,/<DocumentKycReview \/>\s*<details className=/);
  assert.doesNotMatch(admin,/<details[^>]*\sopen(?:[=\s>])/);
  assert.match(admin,/Legacy self-report requests/);
  assert.match(admin,/spl_kyc_admin_review/);
  assert.match(admin,/Mark report reviewed/);
});
