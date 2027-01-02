import { cp, mkdir, readFile, writeFile, copyFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.dirname(fileURLToPath(import.meta.url));
const android = path.join(root, "android");
await access(path.join(android, "app", "src", "main", "assets", "public", "index.html"));
await cp(path.join(root, "android-overlay"), android, { recursive: true, force: true });
const drawable = path.join(android, "app", "src", "main", "res", "drawable-nodpi");
await mkdir(drawable, { recursive: true });
await copyFile(path.join(root, "..", "public", "icons", "spl-leadx-icon-512.png"), path.join(drawable, "spl_leadx_icon.png"));
const gradle = path.join(android, "app", "build.gradle");
let config = await readFile(gradle, "utf8");
const code = Math.max(5, Number(process.env.GITHUB_RUN_NUMBER || 5));
if (!Number.isSafeInteger(code) || code < 1) throw new Error("Invalid version code.");
config = config.replace(/versionCode\s+\d+/, "versionCode " + code).replace(/versionName\s+"[^"]+"/, 'versionName "1.0.3-native-preview"');
if (!config.includes('versionName "1.0.3-native-preview"')) throw new Error("Version patch failed.");
await writeFile(gradle, config);
if(process.env.VITE_SPL_PUSH_CONFIGURED === "true") {
  const source = path.join(root,"firebase-config.json");
  const firebase = JSON.parse(await readFile(source,"utf8"));
  if (firebase.project_info?.project_id !== "spl-leadx-f3383" || String(firebase.project_info?.project_number) !== "900453891998" || !firebase.client?.some(c => c.client_info?.android_client_info?.package_name === "app.splleadx.android.nativepreview" && c.client_info?.mobilesdk_app_id === "1:900453891998:android:e5c8f48bc224b18e7f608f")) throw new Error("Firebase project or registered Android client mismatch.");
  await copyFile(source,path.join(android,"app","google-services.json"));
}
console.log("Native overlay, app branding, HTTPS-only manifest and version applied.");

