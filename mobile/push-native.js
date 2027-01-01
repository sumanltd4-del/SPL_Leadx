import { App } from "@capacitor/app";
import { PushNotifications } from "@capacitor/push-notifications";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { validPushId } from "./push-rules.mjs";

export const nativePushAvailable = Capacitor.isNativePlatform() && import.meta.env.VITE_SPL_PUSH_CONFIGURED === "true";
const SPLSecure=registerPlugin("SPLSecure");
const KEY = "spl.push.installation.v1";
let account = null;
let prepared = null;
let pendingTap = false;
let registrations = Promise.resolve();
function device() {
  let id = localStorage.getItem(KEY);
  if (!validPushId(id)) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
function prefsKey(uid) { return "spl.push.offers.v1:" + uid; }
function optOffers(uid) { return localStorage.getItem(prefsKey(uid)) === "yes"; }
function report(state) { account?.status(state); }
async function revoke(api, uid) {
  if (!nativePushAvailable) return;
  // Revoke the binding while the session still exists. Old addresses are never reused by another account.
  if (uid && api) {
    try { await api.rpc("spl_push_disable_device", {p_device_id:device()}); } catch {}
  }
  try { await PushNotifications.unregister(); } catch {}
  try { await PushNotifications.removeAllDeliveredNotifications(); } catch {}
}
export async function disableNativePush(api, uid) {
  if (!nativePushAvailable) return;
  account = null;
  await revoke(api, uid);
}
async function applyToken(token) {
  const target = account;
  if (!target || !nativePushAvailable || typeof token !== "string" || token.length < 24 || token.length > 4096) return;
  // Serialize token rotation/preferences updates; do not use a stale user after logout.
  registrations = registrations.catch(()=>{}).then(async()=>{
    if (account !== target) return;
    try {
      const {data:{user}, error:authError} = await target.api.auth.getUser();
      if (account !== target || authError || user?.id !== target.uid) return;
      const { data,error } = await target.api.rpc("spl_push_register_device", {p_device_id:device(), p_token:token, p_offers:optOffers(target.uid)});
      if (account === target) target.status(error ? "error" : data?.delivery_enabled === true ? "enabled" : "registered");
    } catch { if(account===target) report("error"); }
  });
  await registrations;
}
async function prepare() {
  if (!nativePushAvailable) return;
  if (!prepared) prepared = (async()=>{
    await PushNotifications.createChannel({ id:"spl_activity_v1",name:"Account activity",description:"Lead decisions, rewards and withdrawal updates",importance:4,visibility:0,vibration:true,lights:true,lightColor:"#16C7A3"});
    await PushNotifications.createChannel({ id:"spl_offers_v1",name:"Offers and events",description:"Optional campaign announcements and events",importance:3,visibility:0,vibration:false});
    await PushNotifications.addListener("registration", token=>{void applyToken(token.value)});
    await PushNotifications.addListener("registrationError", ()=>report("error"));
    await PushNotifications.addListener("pushNotificationReceived", ()=>account?.inbox(false));
    await PushNotifications.addListener("pushNotificationActionPerformed", event=>{
      if (!validPushId(event.notification?.data?.notification_id)) return;
      if (account) account.inbox(true); else pendingTap=true;
    });
    await App.addListener("appStateChange", ({isActive})=>{if(isActive && account) void syncPermission();});
  })().catch(e=>{prepared=null;throw e});
  return prepared;
}
async function syncPermission() {
  if (!nativePushAvailable || !account) return;
  const snapshot=account;
  try {
    await prepare();
    const state = await PushNotifications.checkPermissions();
    if (account !== snapshot) return;
    const {enabled}=await SPLSecure.notificationsEnabled();
    if (account !== snapshot) return;
    if (state.receive === "granted" && enabled) {
      report("connecting"); await PushNotifications.register();
    } else {
      report(state.receive==="denied" || (state.receive==="granted"&&!enabled)?"denied":"prompt");
      try { await snapshot.api.rpc("spl_push_disable_device",{p_device_id:device()}); } catch {}
    }
  } catch { if(account===snapshot) report("error"); }
}
export function connectNativePush({api,uid,status,inbox}) {
  if (!nativePushAvailable) { status("unavailable"); return ()=>{}; }
  const current = {api,uid,status,inbox};
  account=current;
  if(pendingTap){pendingTap=false;inbox(true);}
  void syncPermission();
  return ()=>{if(account===current) account=null;};
}
export async function enableNativePush() {
  if (!nativePushAvailable || !account) return false;
  const snapshot=account;
  try {
    await prepare();
    let state=await PushNotifications.checkPermissions();
    if (state.receive!=="granted") state=await PushNotifications.requestPermissions();
    if (account!==snapshot) return false;
    if (state.receive!=="granted") {report("denied");return false;}
    await syncPermission();return true;
  } catch {report("error");return false;}
}
export const getNativeOffers = uid => nativePushAvailable && uid ? optOffers(uid) : false;
export async function setNativeOffers(value) {
  if(!account || !nativePushAvailable) return false;
  const snapshot=account;
  try {
    const {error}=await snapshot.api.rpc("spl_push_set_offers",{p_device_id:device(),p_offers:value});
    if(error || snapshot!==account) {report("error");return false;}
    localStorage.setItem(prefsKey(snapshot.uid),value?"yes":"no");
    await syncPermission();return true;
  } catch {report("error");return false;}
}
