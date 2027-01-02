// Browser implementation: preserve the existing web workflow.
export const isNative = false;
export const authStorage = undefined;
const DEVICE_KEY = "spl_leadx_trusted_device_v2";
export const initializeTrustedDevice = async () => {};
export const readTrustedDevice = () => localStorage.getItem(DEVICE_KEY);
export async function writeTrustedDevice(value) { localStorage.setItem(DEVICE_KEY,value); if(localStorage.getItem(DEVICE_KEY)!==value)throw new Error("Device storage is unavailable."); }
export async function removeTrustedDevice() { localStorage.removeItem(DEVICE_KEY); }
export const authRedirectUrl = (path = "") => typeof window === "undefined" ? undefined : window.location.origin + path;
export const publicSiteOrigin = () => window.location.origin;
export const markNativeAuthPending = () => {};
export const openNativeOAuth = async () => { throw new Error("Native sign-in is unavailable in the browser."); };
export const initializeNativePlatform = async () => {};
export const saveNativeCard = async () => { throw new Error("Native file saving is unavailable."); };
export const shareNativeCard = async () => { throw new Error("Native file sharing is unavailable."); };


export const nativePushAvailable = false;
export const connectNativePush = ({status}) => { status("unavailable"); return ()=>{}; };
export const enableNativePush = async () => false;
export const disableNativePush = async () => {};
export const getNativeOffers = () => false;
export const setNativeOffers = async () => {};
