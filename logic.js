
const MEN=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const MAR=[['يناير'],['فبراير'],['مارس'],['أبريل','ابريل'],['مايو'],['يونيو'],['يوليو'],['أغسطس','اغسطس'],['سبتمبر'],['أكتوبر','اكتوبر'],['نوفمبر'],['ديسمبر']];
export function parseNum(v){
  if(v===null||v===undefined||v==='')return 0;
  if(typeof v==='number')return isFinite(v)?v:NaN;
  let s=String(v).trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').replace(/٬/g,',').replace(/[\s\u00a0]/g,'').replace(/[A-Za-z]{3}$|ر\.?س\.?$/,'');
  let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}
  if(/-$/.test(s)){neg=true;s=s.slice(0,-1)}
  const c=s.lastIndexOf(','),d=s.lastIndexOf('.');
  if(c>-1&&d>-1){s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'')}
  else if(c>-1){s=/,\d{1,2}$/.test(s)&&s.split(',').length===2?s.replace(',','.'):s.replace(/,/g,'')}
  if(!/^[-+]?\d*\.?\d+$/.test(s))return NaN;
  const n=parseFloat(s);return neg?-n:n;
}
export function parseDate(v){
  if(v===''||v==null)return '';
  let d=v instanceof Date?v:(typeof v==='number'&&v>20000&&v<80000)?new Date(Math.round((v-25569)*864e5)):new Date(String(v).trim());
  if(isNaN(d))return null;
  return d.toISOString().slice(0,10);
}
export const RULES={account_code:/account.*(code|no|num)|^(code|no\.?|number)$|رقم.*حساب|كود|رمز/i,account_name:/account.*(name|title)|^(name|title)$|اسم.*حساب|اسم|اسم الحساب/i,debit:/debit|مدين/i,credit:/credit|دائن/i,balance:/balance|رصيد/i,transaction_date:/date|تاريخ/i,notes:/note|desc|ملاحظ|وصف|بيان/i};
export function autoDetect(h){const m={},used=new Set();
  for(const f of Object.keys(RULES)){const i=h.findIndex((x,k)=>!used.has(k)&&RULES[f].test(String(x)));if(i>-1){m[f]=i;used.add(i)}}
  return m}
export function guessMonth(name){
  const n=name.toLowerCase();let i=MEN.findIndex(x=>n.includes(x));if(i>-1)return i+1;
  i=MAR.findIndex(a=>a.some(x=>name.includes(x)));if(i>-1)return i+1;
  const m=n.replace(/20\d\d/g,'').match(/(?:^|\D)(0?[1-9]|1[0-2])(?:\D|$)/);return m?+m[1]:0}

export const FIELDS=['account_code','account_name','debit','credit','balance','transaction_date','notes'];
export const LIMITS={maxBytes:10*1024*1024,maxRows:50000,maxText:200};
export const CURRENCIES=['SAR','SDG','AED','EGP','KWD','USD'];
export const emailOk=e=>typeof e==='string'&&e.length<255&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const passwordOk=p=>typeof p==='string'&&p.length>=8&&p.length<=72&&/[A-Za-z\u0600-\u06FF]/.test(p)&&/\d/.test(p);
/** يمنع حقن الصيغ (CSV/Excel formula injection): أي نص يبدأ برمز صيغة يُسبق بعلامة ' */
export const csvSafe=v=>{if(typeof v==='number')return v;const s=String(v??'');return /^[=+\-@\t\r]/.test(s)?"'"+s:s};
export const toCsv=(head,rows)=>'\ufeff'+[head,...rows].map(r=>r.map(v=>`"${String(csvSafe(v)).replace(/"/g,'""')}"`).join(',')).join('\n');
export function checkFile(name,size){
  if(!/\.(xlsx|csv)$/i.test(name||''))return 'badType';
  if(size>LIMITS.maxBytes)return 'tooBig';return null}
/** matrix: مصفوفة صفوف من القارئ. يرجع {h:ترويسة, d:[{r,n}]} */
export function toTable(matrix){
  const hi=matrix.findIndex(r=>r.some(c=>String(c??'').trim()));
  if(hi<0||matrix.length<=hi+1)return{err:'noRows'};
  const d=matrix.slice(hi+1).map((r,i)=>({r,n:hi+i+2})).filter(x=>x.r.some(c=>String(c??'').trim()!==''));
  if(!d.length)return{err:'noRows'};if(d.length>LIMITS.maxRows)return{err:'tooMany'};
  return{h:matrix[hi].map(x=>String(x??'').trim()),d}}
export const indexMap=(headers,names)=>{const m={};for(const[k,n]of Object.entries(names)){const i=headers.indexOf(n);if(i<0)return{missing:n};m[k]=i}return{map:m}};
export function normalize(rows,map,{y,m}){
  const out=[],errors=[],g=(r,k)=>map[k]===undefined?undefined:r[map[k]],mm=String(m).padStart(2,'0'),cut=(s,n)=>String(s??'').trim().slice(0,n);
  for(const{r,n}of rows){
    const code=cut(g(r,'account_code'),50),name=cut(g(r,'account_name'),LIMITS.maxText);
    if(!code&&!name){errors.push({n,why:'noAcc'});continue}
    const d=parseNum(g(r,'debit')),c=parseNum(g(r,'credit')),b0=g(r,'balance'),b=b0==null||b0===''?d-c:parseNum(b0);
    if([d,c,b].some(Number.isNaN)){errors.push({n,why:'badNum'});continue}
    const dt=parseDate(g(r,'transaction_date'));if(dt===null){errors.push({n,why:'badDate'});continue}
    out.push({y,m,account_code:code,account_name:name||code,debit:d,credit:c,balance:b,transaction_date:dt||`${y}-${mm}-01`,notes:cut(g(r,'notes'),500)})}
  return{out,errors}}
