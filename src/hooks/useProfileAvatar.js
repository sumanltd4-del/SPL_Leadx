import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
const bucket="spl-profile-photos";
const eventName="spl-profile-photo-changed";
export const avatarPath=uid=>uid+"/avatar.jpg";
export async function encodeProfilePhoto(file){
  if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw new Error("Choose a JPG, PNG or WebP image up to 8 MB.");
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("This image could not be opened."));img.src=url;});
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40000000)throw new Error("Choose a smaller image.");
    const canvas=document.createElement("canvas");canvas.width=canvas.height=400;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Image processing is unavailable.");
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,400,400);
    const size=Math.min(img.naturalWidth,img.naturalHeight);
    ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,400,400);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.84));
    if(!blob||blob.size>262144)throw new Error("Choose a smaller image.");
    return blob;
  }finally{URL.revokeObjectURL(url);}
}
export function useProfileAvatar(uid){
  const [value,setValue]=useState(null),[revision,setRevision]=useState(0);
  useEffect(()=>{
    let live=true,objectUrl=null;
    setValue(null);
    if(!uid||!supabase)return;
    supabase.storage.from(bucket).download(avatarPath(uid)).then(({data,error})=>{
      if(live&&!error&&data?.size&&["image/jpeg","application/octet-stream",""].includes(data.type)){objectUrl=URL.createObjectURL(data);setValue({uid,url:objectUrl});}
    }).catch(()=>{});
    return()=>{live=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[uid,revision]);
  useEffect(()=>{
    const change=e=>{if(e.detail===uid)setRevision(x=>x+1);};
    window.addEventListener(eventName,change);
    return()=>window.removeEventListener(eventName,change);
  },[uid]);
  return value?.uid===uid?value.url:null;
}
export function notifyProfilePhoto(uid){window.dispatchEvent(new CustomEvent(eventName,{detail:uid}));}
export async function saveProfilePhoto(uid,file){
  const blob=await encodeProfilePhoto(file);
  const {data,error}=await supabase.auth.getUser();if(error||data?.user?.id!==uid)throw new Error("Your account changed. Sign in again.");
  const result=await supabase.storage.from(bucket).upload(avatarPath(uid),blob,{contentType:"image/jpeg",cacheControl:"0",upsert:true});
  if(result.error)throw new Error("Photo upload could not be confirmed. Please retry.");
  notifyProfilePhoto(uid);
}
export async function removeProfilePhoto(uid){
  const {data,error}=await supabase.auth.getUser();if(error||data?.user?.id!==uid)throw new Error("Your account changed. Sign in again.");
  const result=await supabase.storage.from(bucket).remove([avatarPath(uid)]);
  if(result.error)throw new Error("Photo removal could not be confirmed.");
  notifyProfilePhoto(uid);
}
