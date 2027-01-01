import {supabase} from "../lib/supabase";
import {FunctionRegion} from "@supabase/supabase-js";
const DEVICE_KEY="spl_leadx_trusted_device_v2";
const LEGACY_PREFIX="spl_leadx_pin_hash_v1:";
export const newSecret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
export const getDevice=()=>{try{const value=localStorage.getItem(DEVICE_KEY);return /^[a-f0-9]{64}$/.test(value||"")?value:null;}catch{return null;}};
export function clearLegacyPinCache(){try{for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key?.startsWith(LEGACY_PREFIX))localStorage.removeItem(key);}}catch{}}
const messages={
 consent_required:"Accept the published terms, privacy policy and age requirement.", policy_changed:"Policies have changed. Reload and review the latest versions.", invalid:"Invalid or expired code. Check your details and try again.", phone_unavailable:"This mobile is already registered or the SMS limit has been reached. Sign in or try again later.", expired:"Your verification expired. Start again.", locked:"Too many attempts. Wait 15 minutes before trying again.", paused:"New registrations are temporarily paused.", maintenance:"SPL LEADX is under maintenance. Try again later.", sms_unavailable:"SMS delivery could not be confirmed. Wait one minute before trying again.", email_unavailable:"Email registration could not be confirmed. Check your inbox or use account recovery.", account_unavailable:"This account cannot use this method. Sign in with your existing method or contact support.", incorrect_pin:"Incorrect PIN. Check your PIN and try again.", weak_pin:"Choose a less predictable six-digit PIN.", reauth:"Verify your account again before setting up PIN sign-in.", device_expired:"This trusted device has expired. Verify your email to sign in.", device_limit:"Trusted-device limit reached. Contact support or use email sign-in.", unavailable:"Secure verification is temporarily unavailable. Please try again."
};
export async function onboarding(action,fields={}){
 if(!supabase)throw new Error(messages.unavailable);
 const {data,error}=await supabase.functions.invoke("spl-onboarding",{body:{action,...fields},region:FunctionRegion.ApSouth1});
 let payload=data;
 if(error){try{payload=await error.context.json();}catch{}}
 if(error||!payload?.ok){const problem=new Error(messages[payload?.code]||messages.unavailable);problem.code=payload?.code;throw problem;}
 return payload;
}
export async function enrollDevice(pin){
 const oldSecret=getDevice();const secret=newSecret();
 // Do not enroll a device if the browser cannot retain its high-entropy credential.
 try{localStorage.setItem(DEVICE_KEY,secret);if(localStorage.getItem(DEVICE_KEY)!==secret)throw Error();}catch{throw new Error("Allow site storage to enable trusted-device PIN sign-in.");}
 try{await onboarding("enroll_pin",{secret,pin,old_secret:oldSecret});}catch(e){try{if(localStorage.getItem(DEVICE_KEY)===secret){if(oldSecret)localStorage.setItem(DEVICE_KEY,oldSecret);else localStorage.removeItem(DEVICE_KEY);}}catch{}throw e;}
 clearLegacyPinCache();
}
export async function signInDevice(pin){
 const secret=getDevice();if(!secret)throw new Error("Verify your account first.");
 const result=await onboarding("pin_login",{secret,pin});
 const {data,error}=await supabase.auth.setSession({access_token:result.access_token,refresh_token:result.refresh_token});
 if(error||!data?.session)throw new Error("Sign-in could not be confirmed.");
 return data;
}
export async function forgetDevice(){
 const secret=getDevice();
 if(secret)await onboarding("forget",{secret});
 try{localStorage.removeItem(DEVICE_KEY);}catch{}
}

export async function revokeTrustedDevices(keepCurrent=false){
 const secret=keepCurrent?getDevice():null;
 const hash=secret?Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret))),b=>b.toString(16).padStart(2,"0")).join(""):null;
 const {data,error}=await supabase.rpc("spl_revoke_trusted_devices",{p_keep_hash:hash});
 if(error||data!==true)throw Error("Could not revoke remembered login devices. Try again.");
 if(!keepCurrent){try{localStorage.removeItem(DEVICE_KEY);}catch{}}
}
