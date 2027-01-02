const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const templates=Object.freeze({
  lead:["Lead update","Your lead status has changed. Open SPL LEADX to view details."],
  withdrawal:["Withdrawal update","Your withdrawal has a new status. Open SPL LEADX for details."],
  wallet:["Wallet update","Your wallet activity has changed. Open SPL LEADX to review."],
  offer:["New opportunity","An offer or event is available. Open SPL LEADX to explore."],
  account:["Account update","There is an update for your account. Open SPL LEADX to review."],
  general:["SPL LEADX update","Open SPL LEADX to view your latest notification."]
});
export function buildMessage(row){
  if(!UUID.test(row.notification_id)||typeof row.token!=="string"||row.token.length<24||row.token.length>4096) throw Error("Invalid job");
  const kind=Object.hasOwn(templates,row.kind)?row.kind:"general";
  const [title,body]=templates[kind];
  const optional=kind==="offer";
  return {message:{
    token:row.token,notification:{title,body},
    data:{notification_id:row.notification_id},
    android:{
      priority:optional?"NORMAL":"HIGH",ttl:"3600s",
      notification:{channel_id:optional?"spl_offers_v1":"spl_activity_v1",icon:"ic_spl_notification",color:"#16C7A3",tag:row.notification_id,visibility:"PRIVATE"}
    }
  }};
}
export function providerOutcome(status,body){
  if(status>=200&&status<300&&typeof body?.name==="string")return "sent";
  if(body?.error?.details?.some(x=>x?.errorCode==="UNREGISTERED"))return "invalid";
  if(status===429||status===401||status===403||status>=500||status===0)return "retry";
  return "failed";
}
