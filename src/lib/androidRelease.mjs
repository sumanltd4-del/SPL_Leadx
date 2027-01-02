// The release is immutable; update the object, policy and this manifest together.
export const ANDROID_RELEASE = Object.freeze({
  bucket: "spl-app-releases",
  filename: "SPL-LEADX-Native-v1.0.2.apk",
  version: "1.0.2",
  bytes: 22839717,
  sha256: "1ca500e4fb27405a13ffbad9b45465214bbcba27fc7f0231ad60deb9ef97c135",
});

export async function verifyAndroidRelease(blob, release = ANDROID_RELEASE) {
  if (!blob || blob.size !== release.bytes) return false;
  if (!globalThis.crypto?.subtle) throw new Error("Secure download verification is unavailable");
  const hash = await globalThis.crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex === release.sha256;
}
