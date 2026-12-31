// Only suggested text; a human must confirm the printed details.
export const PAN_FORMAT = /^[A-Z]{3}P[A-Z][0-9]{4}[A-Z]$/;
const EMPTY = () => ({name:"",pan:"",dob:""});
const clean = value => String(value || "").normalize("NFKC").replace(/\r/g,"").replace(/[’‘]/g,"'").replace(/[–—]/g,"-");
const letterFix = {"0":"O","1":"I","2":"Z","5":"S","6":"G","8":"B"};
const digitFix = {O:"0",Q:"0",I:"1",L:"1",Z:"2",S:"5",G:"6",B:"8"};
const unique = values => [...new Set(values.filter(Boolean))];
function one(values){const u=unique(values);return u.length===1?u[0]:"";}
function normalizePan(token){
  const s=token.toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(s.length!==10||s[3]!=="P")return "";
  const n=[...s].map((c,i)=>i<5||i===9?(letterFix[c]||c):(digitFix[c]||c)).join("");
  return PAN_FORMAT.test(n)?n:"";
}
function findPan(lines){
  // Match individual PAN position-by-position, including OCR-inserted spaces.
  const exact=/(?:^|[^A-Z0-9])((?:[A-Z][ .-]*){3}P[ .-]*[A-Z][ .-]*(?:[0-9][ .-]*){4}[A-Z])(?=$|[^A-Z0-9])/g;
  const tolerant=/(?:^|[^A-Z0-9])((?:[A-Z012568][ .-]*){3}P[ .-]*[A-Z012568][ .-]*(?:[0-9OQILZSGB][ .-]*){4}[A-Z012568])(?=$|[^A-Z0-9])/g;
  const collect=(line,re)=>[...line.toUpperCase().matchAll(re)].map(m=>normalizePan(m[1])).filter(Boolean);
  const labelled=lines.filter(l=>/\b(?:PAN\b|PERMANENT\s+ACCOUNT\s+NUMBER)/i.test(l));
  const exactLabel=unique(labelled.flatMap(l=>collect(l,exact)));
  if(exactLabel.length)return one(exactLabel);
  const exactAll=unique(lines.flatMap(l=>collect(l,exact)));
  if(exactAll.length)return one(exactAll);
  const correctedLabel=unique(labelled.flatMap(l=>collect(l,tolerant)));
  if(correctedLabel.length)return one(correctedLabel);
  return one(lines.flatMap(l=>collect(l,tolerant)));
}
export function validDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const d=new Date(value+"T00:00:00Z");
  return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===value&&d.getUTCFullYear()>=1900&&d<=new Date();
}
export function isAdult(value,now=new Date()){
  if(!validDate(value))return false;
  const birthday=new Date(value+"T00:00:00Z");
  const cutoff=new Date(Date.UTC(now.getFullYear()-18,now.getMonth(),now.getDate()));
  return birthday<=cutoff;
}
function dateCandidates(line){
  return [...line.matchAll(/(?:^|[^\d])(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})(?=$|[^\d])/g)].map(m=>m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0")).filter(validDate);
}
const dobLabel=/\b(?:date\s+of\s+birth|d\.?\s*o\.?\s*b\.?)\b/i;
function findDob(lines){
  const preferred=[];
  lines.forEach((l,i)=>{if(dobLabel.test(l)){preferred.push(...dateCandidates(l));if(lines[i+1])preferred.push(...dateCandidates(lines[i+1]));}});
  return preferred.length?one(preferred):one(lines.flatMap(dateCandidates));
}
const nonName=/\b(?:income\s+tax|government|govt|india|permanent|account|father|signature|date\s+of\s+birth|department|name|pan\s+card|male|female|synthetic|sample\s+card|not\s+a\s+pan|dob|number)\b/i;
const nameLine = s => {
  const v=String(s||"").trim().replace(/^[\s:.-]+|[\s:.-]+$/g,"").replace(/\s+/g," ");
  return v.length>=3&&v.length<=120&&/^[A-Za-z][A-Za-z .'-]*$/.test(v)&&!nonName.test(v)?v.toUpperCase():"";
};
function findName(lines,pan,dob){
  const explicit=[];
  for(let i=0;i<lines.length;i++){
    const l=lines[i];
    if(/\bfather(?:'s|s)?\s*name\b/i.test(l))continue;
    // Label on its own line, or name printed inline.
    const inline=l.match(/^\s*name\s*(?:[:.-]\s*|\s+)(.+)$/i);
    if(inline){const n=nameLine(inline[1]);if(n)explicit.push(n);}
    if(/^\s*name\s*[:.-]?\s*$/i.test(l)){
      for(let j=i+1;j<Math.min(lines.length,i+3);j++){const n=nameLine(lines[j]);if(n){explicit.push(n);break;}if(/father|date\s+of\s+birth|\bdob\b/i.test(lines[j]))break;}
    }
  }
  if(explicit.length)return one(explicit);
  const father=lines.findIndex(l=>/\bfather(?:'s|s)?\s*name\b/i.test(l));
  if(father>0){const n=nameLine(lines[father-1]);if(n)return n;}
  // Older PAN cards often have two unlabeled name rows followed by DOB.
  // Do not guess a name from a single ambiguous line.
  if(pan&&dob){
    const di=lines.findIndex(l=>dateCandidates(l).includes(dob));
    if(di>1){
      const a=nameLine(lines[di-2]),b=nameLine(lines[di-1]);
      if(a&&b&&a!==b)return a;
    }
  }
  return "";
}
export function parsePanText(value){
  const lines=clean(value).split("\n").map(s=>s.trim()).filter(Boolean);
  if(!lines.length)return EMPTY();
  const pan=findPan(lines),dob=findDob(lines);
  return {name:findName(lines,pan,dob),pan,dob};
}
export function mergePanSuggestions(a,b){
  return Object.fromEntries(["name","pan","dob"].map(k=>[k,a[k]&&b[k]&&a[k]!==b[k]?"":a[k]||b[k]||""]));
}
