export const permissions = [
  {key:"campaigns.read",module:"campaigns",label:"Campaigns",detail:"Campaign catalog and status (read only)"},
  {key:"leads.read",module:"leads",label:"Leads",detail:"Lead references and status; no customer contact or PAN"},
  {key:"support.read",module:"support",label:"Support",detail:"Ticket category, priority and status; no private messages"},
  {key:"finance.read",module:"finance",label:"Finance",detail:"Withdrawal totals by status; no payout or bank access"},
  {key:"members.read",module:"members",label:"Members",detail:"Account-status totals; no member private details"},
  {key:"kyc.read",module:"kyc",label:"KYC queue",detail:"Member codes and self-check status; no document images"},
  {key:"kyc.review",label:"KYC self-report review",detail:"Acknowledge, review, request follow-up; not identity approval"},
];
export const templates=[
  {label:"Campaign Analyst",scopes:["campaigns.read"]},
  {label:"Lead Analyst",scopes:["leads.read"]},
  {label:"Support Operator",scopes:["support.read"]},
  {label:"Finance Analyst",scopes:["finance.read"]},
  {label:"Member Analyst",scopes:["members.read"]},
  {label:"KYC Reviewer",scopes:["kyc.read","kyc.review"]},
];
export const readablePermission=key=>permissions.find(p=>p.key===key)?.label||key;
export const formatTime=value=>value?new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(value))+" IST":"—";
