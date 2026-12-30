// Shared lead status semantics and owner-scoped pagination. No PII export.
export const LEAD_STATES = Object.freeze({ pending: "Pending", in_progress: "Under review", approved: "Approved", rejected: "Rejected" });
export function leadLabel(status) { return LEAD_STATES[status] || "Unknown"; }
export function isLeadOpen(status) { return status === "pending" || status === "in_progress"; }
export function leadAmount(value) {
  if (value == null || (typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}
export function formatLeadAmount(value) {
  const amount = leadAmount(value);
  return amount === null ? "Unavailable" : new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(amount);
}
export function leadDate(value, dateOnly = false) {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return "Unavailable";
  return date.toLocaleString("en-IN", { dateStyle:"medium", ...(dateOnly ? {} : { timeStyle:"short" }),timeZone:"Asia/Kolkata" }) + (dateOnly ? "" : " IST");
}
export function istDay(value) {
  if (!value) return "";
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return "";
  // IST calendar day, independent of browser timezone.
  return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
}
export function leadElapsed(from,to) {
  if (!from || !to) return "Unavailable";
  const ms = Date.parse(to)-Date.parse(from);
  if (!Number.isFinite(ms) || ms < 0) return "Unavailable";
  const minutes = Math.floor(ms/60000), days=Math.floor(minutes/1440), hours=Math.floor(minutes%1440/60);
  return days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes%60}m` : minutes ? `${minutes}m` : "< 1 min";
}
export function buildLeadTimeline(lead, history = []) {
  const events = (Array.isArray(history) ? history : []).filter(e=>e && LEAD_STATES[e.new_status] && Number.isFinite(Date.parse(e.created_at))).map(e=>({id:e.id,status:e.new_status,at:e.created_at}));
  if (lead?.created_at && !events.some(e=>e.status==="pending")) events.push({id:"submission",status:"pending",at:lead.created_at});
  // An older lead may lack history; do not invent intermediate review stages.
  if (lead?.reviewed_at && lead.status !== "pending" && LEAD_STATES[lead.status] && !events.some(e=>e.status===lead.status)) events.push({id:"current-review",status:lead.status,at:lead.reviewed_at});
  return events.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
}
export function verifiedLeadCredit(rows) {
  if (!Array.isArray(rows) || rows.length !== 1) return null;
  const row=rows[0];
  const amount=leadAmount(row?.amount);
  return amount!==null && row?.status==="completed" && row?.transaction_type==="credit" && row?.category==="task_reward" ? {amount,at:row.created_at,id:row.id}:null;
}
export async function readLeadPages(fetchPage, signal, pageSize=200, maxPages=100) {
  const all=[]; const ids=new Set();
  for(let page=0;page<maxPages;page++){
    if(signal?.aborted) throw new Error("Request cancelled");
    const result=await fetchPage(page*pageSize,(page+1)*pageSize-1);
    if(result?.error) throw result.error;
    if(!Array.isArray(result?.data)) throw new Error("Invalid lead response");
    for(const row of result.data){
      if(!row?.id || ids.has(row.id)) throw new Error("Lead list changed during refresh. Please retry.");
      ids.add(row.id);all.push(row);
    }
    if(result.data.length<pageSize)return all;
  }
  throw new Error("Lead list exceeds the safe refresh limit. Please contact support.");
}

export async function readLeadCampaignLabels(client,signal) {
  try{
    const result=await client.rpc("my_lead_campaign_labels").abortSignal(signal);
    if(result.error || !Array.isArray(result.data))return new Map();
    return new Map(result.data.filter(r=>r?.campaign_id).map(r=>[r.campaign_id,{title:r.title,provider:r.provider}]));
  }catch{return new Map();}
}
