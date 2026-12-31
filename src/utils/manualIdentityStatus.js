export function manualIdentityStatus(data,uid){
 const empty={status:"unavailable",nameVerified:false,name:"",panMask:"",steps:0};
 if(!uid||data?.user_id!==uid)return empty;
 const c=data.case;
 const status=["approved","pending","rejected","withdrawn","expired"].includes(c?.status)?c.status:data.ready?"required":"unavailable";
 return {status,nameVerified:status==="approved"&&c.name_current===true,name:status==="approved"&&c.name_current===true?c.name||"":"",panMask:c?.pan_mask||"",reviewedAt:c?.reviewed_at||null,steps:status==="approved"?2:0};
}
export function manualReviewLabel(status){return ({approved:"KYC verified · manual review",pending:"Awaiting review",rejected:"Correction required",withdrawn:"KYC required",expired:"KYC required",required:"KYC required",unavailable:"KYC status unavailable"})[status]||"KYC status unavailable";}
