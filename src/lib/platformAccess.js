// Compatibility with the currently deployed backend. A missing RPC means staged
// database enforcement has not been installed; any other failure is surfaced.
export async function readPlatformAccess(client) {
  if(!client) throw new Error("Platform access service unavailable.");
  const {data,error}=await client.rpc("platform_access_flags");
  if(error){
    if(["PGRST202","42883"].includes(error.code)) return {enforced:false};
    throw new Error("Unable to verify platform access. Please retry.");
  }
  if(typeof data?.maintenance_mode!=="boolean" || typeof data?.registration_enabled!=="boolean")throw new Error("Invalid platform access response.");
  return {enforced:true,maintenanceMode:data.maintenance_mode,registrationEnabled:data.registration_enabled,message:typeof data.maintenance_message==="string"?data.maintenance_message:"Platform maintenance is in progress."};
}
export function platformAccessMessage(flags, action) {
  if(!flags?.enforced)return "";
  if(flags.maintenanceMode)return flags.message?.trim()||"Platform maintenance is in progress. Please try again later.";
  if(action==="register" && !flags.registrationEnabled)return "New registrations are temporarily paused.";
  return "";
}
