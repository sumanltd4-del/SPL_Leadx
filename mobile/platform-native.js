import { Capacitor, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { toast } from "sonner";
import { parseNativeCallback, pendingAuthIsValid, NATIVE_AUTH_CALLBACK, NATIVE_RESET_CALLBACK } from "./native-auth-rules.mjs";

const PUBLIC_ORIGIN = "https://splleadx.vercel.app";
const SUPABASE_ORIGIN = "https://iquauabpgpacfzsajkdf.supabase.co";
const PENDING = "spl.native.pending-auth.v1";
const Secure = registerPlugin("SPLSecure");
const DEVICE_KEY = "spl_leadx_trusted_device_v2";
let trustedDevice = null;
let initialized = false;
let processing = false;
export const isNative = Capacitor.isNativePlatform();
export const publicSiteOrigin = () => PUBLIC_ORIGIN;
export const authRedirectUrl = (path = "") => path === "/app" ? NATIVE_AUTH_CALLBACK :
    path === "/reset-password" ? NATIVE_RESET_CALLBACK : PUBLIC_ORIGIN + path;
export const authStorage = isNative ? {
    async getItem(key) { const r = await Secure.getItem({ key }); return r.value ?? null; },
    async setItem(key, value) { await Secure.setItem({ key, value }); },
    async removeItem(key) { await Secure.removeItem({ key }); }
} : undefined;
export async function initializeTrustedDevice() {
    if (!isNative) return;
    try {
        const {value} = await Secure.getItem({key: DEVICE_KEY});
        trustedDevice = /^[a-f0-9]{64}$/.test(value || "") ? value : null;
    } catch { trustedDevice = null; }
}
export const readTrustedDevice = () => trustedDevice;
export async function writeTrustedDevice(value) {
    if (!/^[a-f0-9]{64}$/.test(value || "")) throw new Error("Invalid trusted device credential.");
    await Secure.setItem({key: DEVICE_KEY, value});
    trustedDevice = value;
}
export async function removeTrustedDevice() {
    await Secure.removeItem({key: DEVICE_KEY});
    trustedDevice = null;
}
export function markNativeAuthPending(route) {
    if (!isNative) return;
    if (!["/login","/reset-password"].includes(route)) throw new Error("Invalid sign-in destination.");
    localStorage.setItem(PENDING, JSON.stringify({ route, started: Date.now() }));
}
export async function openNativeOAuth(raw) {
    const u = new URL(raw);
    if (u.origin !== SUPABASE_ORIGIN || u.pathname !== "/auth/v1/authorize" ||
        u.searchParams.get("redirect_to") !== NATIVE_AUTH_CALLBACK ||
        u.searchParams.get("provider") !== "google") throw new Error("Unexpected authentication URL.");
    markNativeAuthPending("/login");
    await Browser.open({ url: u.href, toolbarColor: "#080B14" });
}
async function receiveAuthUrl(supabase, raw) {
    const callback = parseNativeCallback(raw);
    if (!callback || processing) return;
    let pending;
    try { pending = JSON.parse(localStorage.getItem(PENDING) || "null"); } catch { return; }
    if (!pendingAuthIsValid(pending, callback.route, Date.now())) return;
    processing = true;
    try {
        if (!callback.code) throw new Error("Sign-in was cancelled or failed.");
        const { data, error } = await supabase.auth.exchangeCodeForSession(callback.code);
        if (error || !data?.session) throw new Error("Secure sign-in could not be completed. Request a fresh sign-in.");
        localStorage.removeItem(PENDING);
        // Use an internal route only; never put the authentication code into WebView history.
        window.history.replaceState(null, "", callback.route);
        window.dispatchEvent(new PopStateEvent("popstate"));
    } catch {
        localStorage.removeItem(PENDING);
        toast.error("Secure sign-in could not be completed. Please try again.");
    } finally { processing = false; }
}
export async function initializeNativePlatform(supabase) {
    if (!isNative || initialized) return;
    initialized = true;
    if (supabase) {
        await App.addListener("appUrlOpen", ({ url }) => { void receiveAuthUrl(supabase, url); });
        const launch = await App.getLaunchUrl();
        if (launch?.url) void receiveAuthUrl(supabase, launch.url);
    }
    // Keep only the active local page inside the native bridge. External links open a secure browser.
    document.addEventListener("click", e => {
        if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey) return;
        const link = e.target?.closest?.("a[href]");
        if (!link || link.hasAttribute("download")) return;
        const u = new URL(link.href, window.location.href);
        if (u.origin === window.location.origin) {
            if (link.target === "_blank") { e.preventDefault(); window.location.assign(u.pathname + u.search + u.hash); }
            return;
        }
        if (u.protocol === "https:") {
            e.preventDefault();
            void Browser.open({ url: u.href, toolbarColor: "#080B14" }).catch(() => toast.error("Could not open the link."));
        }
    });
    // Only generated partner-card files use this cache; do not cache identity documents.
    void cleanupShareCache();
}
async function blobBase64(blob) {
    if (!(blob instanceof Blob) || blob.size > 10 * 1024 * 1024) throw new Error("File is too large.");
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read the file."));
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.readAsDataURL(blob);
    });
}
function validCardName(name) {
    return typeof name === "string" && /^[a-zA-Z0-9_.-]{1,100}\.(?:png|pdf)$/.test(name) && !name.startsWith(".");
}
export async function saveNativeCard(blob, filename) {
    if (!validCardName(filename)) throw new Error("Invalid card filename.");
    const result = await Secure.saveDocument({ filename, mimeType: blob.type, data: await blobBase64(blob) });
    return result.saved === true;
}
async function cleanupShareCache() {
    try {
        const {files} = await Filesystem.readdir({ path: "spl-shares", directory: Directory.Cache });
        for (const f of files) {
            if (f.type === "file" && f.mtime && Date.now() - f.mtime > 24*60*60*1000) {
                await Filesystem.deleteFile({ path: "spl-shares/" + f.name, directory: Directory.Cache }).catch(() => {});
            }
        }
    } catch { /* cache may not exist */ }
}
export async function shareNativeCard(blob, filename, text) {
    if (!validCardName(filename)) throw new Error("Invalid card filename.");
    const path = "spl-shares/" + Date.now() + "-" + filename;
    const { uri } = await Filesystem.writeFile({ path, directory: Directory.Cache, data: await blobBase64(blob), recursive: true });
    await Share.share({ title: "SPL LEADX Partner Card", text, files: [uri], dialogTitle: "Share partner card" });
}


export { nativePushAvailable, connectNativePush, enableNativePush, disableNativePush, getNativeOffers, setNativeOffers } from "./push-native.js";
