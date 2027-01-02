// The release is immutable; update the object, policy and this manifest together.
export const ANDROID_RELEASE = Object.freeze({
  bucket: "spl-app-releases",
  filename: "SPL-LEADX-Native-v1.0.3.apk",
  version: "1.0.3",
  bytes: 22356389,
  sha256: "47885742cacc16f91c5c52209fc99e33ba55a4753153a427f6889b964db9d1de",
});

export async function verifyAndroidRelease(blob, release = ANDROID_RELEASE) {
  if (!blob || blob.size !== release.bytes) return false;
  if (!globalThis.crypto?.subtle) throw new Error("Secure download verification is unavailable");
  const hash = await globalThis.crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex === release.sha256;
}

