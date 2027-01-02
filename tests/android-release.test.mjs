import test from "node:test";
import assert from "node:assert/strict";
import { verifyAndroidRelease, ANDROID_RELEASE } from "../src/lib/androidRelease.mjs";
test("release manifest uses exact immutable artifact", () => {
  assert.equal(ANDROID_RELEASE.filename, "SPL-LEADX-Native-v1.0.3.apk");
  assert.equal(ANDROID_RELEASE.bytes, 22356389);
  assert.equal(ANDROID_RELEASE.version, "1.0.3");
  assert.equal(ANDROID_RELEASE.sha256, "47885742cacc16f91c5c52209fc99e33ba55a4753153a427f6889b964db9d1de");
});
test("accepts exact bytes and rejects damaged or substituted bytes", async () => {
  const release = { bytes: 3, sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" };
  assert.equal(await verifyAndroidRelease(new Blob(["abc"]), release), true);
  assert.equal(await verifyAndroidRelease(new Blob(["abd"]), release), false);
  assert.equal(await verifyAndroidRelease(new Blob(["ab"]), release), false);
  assert.equal(await verifyAndroidRelease(null, release), false);
});

