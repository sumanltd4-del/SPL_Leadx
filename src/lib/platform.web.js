// Browser implementation: preserve the existing web workflow.
export const isNative = false;
export const authStorage = undefined;
export const authRedirectUrl = (path = "") => typeof window === "undefined" ? undefined : window.location.origin + path;
export const publicSiteOrigin = () => window.location.origin;
export const markNativeAuthPending = () => {};
export const openNativeOAuth = async () => { throw new Error("Native sign-in is unavailable in the browser."); };
export const initializeNativePlatform = async () => {};
export const saveNativeCard = async () => { throw new Error("Native file saving is unavailable."); };
export const shareNativeCard = async () => { throw new Error("Native file sharing is unavailable."); };
