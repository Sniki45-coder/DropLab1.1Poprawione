/** DROP LAB v5.26.5 — deterministic financial semantics and Reality Check gate.
 * Financial statement types are not interchangeable. This module never asks AI
 * to recalculate money, and never treats an unsupported claim as a confirmed fact.
 */
const number=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const close=(a,b)=>Math.abs(a-b)<=Math.max(1,Math.abs(a)*.0005,Math.abs(b)*.0005);
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const values=(obj)=>Object.values(obj||{}).filter(x=>x&&typeof x==='object');
export function auditFinanceSemantics(finance){
 const plan=finance?.plan||finance||{};const issues=[];
 for(const [name,sc] of Object.entries(plan.scenarios||{})){
  const monthly=sc?.monthly||[];
  if(!Array.isArray(monthly)||monthly.length!==12){issues.push({code:'FINANCE_12_MONTHS',path:name});continue;}
  const startup=(plan.base?.startup||[]).reduce((s,x)=>s+Number(Array.isArray(x)?x[1]:x?.amount||0),0);
  let opening=-startup;
  for(const [index,m] of monthly.entries()){
   const path=`${name}.monthly.${index}`;
   const required=['revenue','variable','fixed','operating','cashVariable','cashFlow','cumulative'];
   if(required.some(k=>number(m?.[k])===null)){issues.push({code:'FINANCE_FIELD_MISSING',path});continue;}
   if(!close(m.operating,m.revenue-m.variable-m.fixed))issues.push({code:'FINANCE_OPERATING_NOT_REVENUE_MINUS_COSTS',path});
   if(!close(m.cashFlow,m.revenue-m.cashVariable-m.fixed))issues.push({code:'FINANCE_CASHFLOW_ARITHMETIC',path});
   if(!close(m.cumulative,opening+m.cashFlow))issues.push({code:'FINANCE_CUMULATIVE_CASH',path});
   if(number(m.units)!==null&&m.units===0&&m.revenue>0)issues.push({code:'FINANCE_REVENUE_WITHOUT_SALES',path});
   if((Number(plan.base?.monthsBeforeFirstSale)||0)>=index+1 && (m.units!==0||m.revenue!==0))issues.push({code:'FINANCE_PRELAUNCH_REVENUE',path});
   if(Array.isArray(m.streams)&&m.streams.length){
    const sums={units:0,revenue:0,variable:0};
    for(const l of m.streams)for(const k of Object.keys(sums))sums[k]+=Number(l[k]||0);
    for(const [k,v] of Object.entries(sums))if(!close(v,m[k]))issues.push({code:'FINANCE_STREAM_MIX_MISMATCH',path:path+'.'+k});
   }
   opening=m.cumulative;
  }
  if(number(sc.cashFlow)!==null&&!close(sc.cashFlow,monthly.reduce((s,m)=>s+Number(m.cashFlow||0),0)))issues.push({code:'FINANCE_ANNUAL_CASHFLOW',path:name});
  if(number(sc.cumulative)!==null&&!close(sc.cumulative,monthly[11].cumulative))issues.push({code:'FINANCE_END_CASH',path:name});
 }
 return issues;
}
function extractMoney(s){
 const cleaned=s.replace(/\u00a0/g,' ');const found=[];
 const pattern=/(?:\b(?:USD|GBP|PLN|EUR|zł)\s*|[$£€]\s*)?(-?\d{1,3}(?:[ ,.]\d{3})+(?:[,.]\d{1,2})?|-?\d{1,9}(?:[,.]\d{1,2})?)\s*(?:USD|GBP|PLN|EUR|zł)?/gi;
 for(const m of cleaned.matchAll(pattern)){
  if(!/(?:[$£€]|\b(?:USD|GBP|PLN|EUR|zł)\b)/i.test(m[0]))continue;
  const raw=m[1].replace(/\s/g,'');
  let numberString=raw;
  const lastComma=raw.lastIndexOf(','),lastDot=raw.lastIndexOf('.');
  if(lastComma!==-1&&lastDot!==-1)numberString=lastComma>lastDot?raw.replace(/\./g,'').replace(',','.'):raw.replace(/,/g,'');
  else if(/[,\.]/.test(raw)){
   const delim=lastComma>-1?',':'.',parts=raw.split(delim);
   numberString=parts.length===2&&parts[1].length<=2?raw.replace(',','.'):raw.replace(new RegExp('\\'+delim,'g'),'');
  }
  const amount=Number(numberString);if(Number.isFinite(amount))found.push(amount);
 }
 return found;
}
/** Only block demonstrably mislabelled 12-month amounts, not forecasts with
 * unknown costs or qualitative judgments. The judge may still require corrections.
 */
export function auditRealityFinancialClaims(report,finance){
 if(!report)return [];
 const scenarios=finance?.scenarios||finance?.plan?.scenarios||{};
 if(!values(scenarios).length)return [{code:'REALITY_NO_FINANCE_BASELINE',path:'reality'}];
 const metrics={revenue:[],operating:[],cashFlow:[],cumulative:[]};
 for(const sc of values(scenarios))for(const k of Object.keys(metrics))if(number(sc[k])!==null)metrics[k].push(sc[k]);
 const entries=[{path:'headline',s:report.headline},{path:'summary',s:report.summary},...(report.findings||[]).flatMap((f,i)=>[{path:`findings.${i}.issue`,s:f.issue},{path:`findings.${i}.evidence`,s:f.evidence}])];
 const issues=[];
 for(const {path,s} of entries){
  for(const sentence of String(s||'').split(/[\n;.!?]+/)){
   const t=norm(sentence);
   if(!/(?:12\s*month|annual|yearly|first year|per year|roczn|w ciagu roku|pierwsz.*rok|za rok)/.test(t))continue;
   const category=/(?:przychod|revenue|turnover|sales income)/.test(t)?'revenue':/(?:zysk|wynik operacyj|operating (?:profit|result)|net profit)/.test(t)?'operating':/(?:przeplyw.*gotow|cash flow)/.test(t)?'cashFlow':/(?:saldo.*gotow|stan.*gotow|closing cash|end.*cash|cash balance)/.test(t)?'cumulative':null;
   if(!category)continue;
   // Sentences mentioning multiple financial types are comparisons, not standalone claims.
   const hits=Object.keys(metrics).filter(k=>k!==category&&({revenue:/przychod|revenue|turnover/,operating:/zysk|wynik operacyj|operating profit|operating result/,cashFlow:/cash flow|przeplyw.*gotow/,cumulative:/cash balance|saldo.*gotow|closing cash/})[k].test(t));
   if(hits.length)continue;
   for(const amount of extractMoney(sentence)){
    const matching=Object.keys(metrics).filter(k=>metrics[k].some(v=>close(v,amount)));
    if(matching.length&&!matching.includes(category))issues.push({code:'REALITY_MISLABELLED_FINANCIAL_METRIC',path,expected:category,actual:matching.join(','),amount});
   }
  }
 }
 return issues;
}
export function enforceRealityFinance(report,context){
 const issues=auditRealityFinancialClaims(report,context?.finance);
 if(issues.length)throw Error('Reality Check finance validation: '+issues[0].code+' at '+issues[0].path);
 return report;
}
