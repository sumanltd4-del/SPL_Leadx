import test from "node:test";
import assert from "node:assert/strict";
import { parseNativeCallback, pendingAuthIsValid, NATIVE_AUTH_CALLBACK, NATIVE_RESET_CALLBACK } from "./native-auth-rules.mjs";
const code = "abc1234567890-def";
test("exact OAuth and recovery routes only", () => {
  assert.deepEqual(parseNativeCallback(NATIVE_AUTH_CALLBACK+"?code="+code), {route:"/login", code});
  assert.deepEqual(parseNativeCallback(NATIVE_RESET_CALLBACK+"?code="+code), {route:"/reset-password", code});
  for(const url of ["https://splleadx.vercel.app/callback", "app.splleadx.android.nativepreview://evil/callback", "app.splleadx.android.nativepreview://auth/callback-extra",
      NATIVE_AUTH_CALLBACK+"#access_token=abc", NATIVE_AUTH_CALLBACK+"?access_token=abc",
      NATIVE_AUTH_CALLBACK+"?code="+code+"&code="+code, NATIVE_AUTH_CALLBACK+"?code=bad!"]) assert.equal(parseNativeCallback(url),null);
});
test("unsolicited, mismatched and expired auth callbacks denied", () => {
  assert.equal(pendingAuthIsValid(null,"/login",1000),false);
  assert.equal(pendingAuthIsValid({route:"/reset-password",started:0},"/login",1000),false);
  assert.equal(pendingAuthIsValid({route:"/login",started:0},"/login",900001),false);
  assert.equal(pendingAuthIsValid({route:"/login",started:1000},"/login",100),false);
  assert.equal(pendingAuthIsValid({route:"/login",started:0},"/login",1000),true);
});
