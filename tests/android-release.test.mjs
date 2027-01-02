import test from "node:test";
import assert from "node:assert/strict";
import { verifyAndroidRelease, ANDROID_RELEASE } from "../src/lib/androidRelease.mjs";
test("release manifest uses exact immutable artifact", () => {
  assert.equal(ANDROID_RELEASE.filename, "SPL-LEADX-Native-v1.0.2.apk");
  assert.equal(ANDROID_RELEASE.bytes, 22839717);
  assert.match(ANDROID_RELEASE.sha256, /^[a-f0-9]{64}$/);
});
test("accepts exact bytes and rejects damaged or substituted bytes", async () => {
  const release = { bytes: 3, sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" };
  assert.equal(await verifyAndroidRelease(new Blob(["abc"]), release), true);
  assert.equal(await verifyAndroidRelease(new Blob(["abd"]), release), false);
  assert.equal(await verifyAndroidRelease(new Blob(["ab"]), release), false);
  assert.equal(await verifyAndroidRelease(null, release), false);
});
