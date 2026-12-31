import {useStaffAccess} from "../../hooks/useStaffAccess";
import AccessMfaGate from "../../components/AccessMfaGate";
import AccessSessionGate from "../../components/AccessSessionGate";
export const panel="rounded-2xl border border-sky-300/15 bg-[#0b1c2c] p-4 sm:p-5";
export const field="w-full rounded-xl border border-white/15 bg-[#061320] px-3 py-2.5 text-sm text-white focus:border-cyan-300 focus:outline-none";
export const button="rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40";
export const secondary="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-slate-100 disabled:opacity-40";
export function ExperienceAccess({Page}){
 const {access,error,refresh}=useStaffAccess({monitor:true});
 if(!access)return <div className={panel}>{error?"Access check failed.":"Checking access…"} <button className={secondary} onClick={refresh}>Refresh</button></div>;
 if(access.role!=="super_admin")return <div className={panel}>Only the super admin can use this workspace.</div>;
 if(access.session_valid===false||access.session_ok===false)return <AccessSessionGate admin/>;
 if(!access.mfa)return <AccessMfaGate onVerified={refresh}/>;
 return <Page key={access.user_id} uid={access.user_id}/>;
}
export const fmtDate=value=>value?new Date(value).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"}):"—";
