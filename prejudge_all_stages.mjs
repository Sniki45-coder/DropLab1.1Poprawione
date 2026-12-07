/** DROP LAB v5.26.13 — universal deterministic pre-judge gate.
 * Runs before independent review, after AI corrections, and on every stage.
 * It NEVER changes prices, service types, client facts or schedules. Problems
 * must be repaired by the producing model and the complete output rechecked.
 */
import {enforceStageIntegrity} from './integrity_engine.mjs';
import {auditMarketingPrejudge,marketingReadiness} from './marketing_prejudge.mjs';

export const STAGES=Object.freeze(['idea','market','model','product','brand','marketing','finance','launch','reality','optimization','guide']);
const clean=value=>String(value??'').trim();
const fold=value=>clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const ignored=new Set(['review','metadata','sources','references','url','createdAt','generatedAt','sourceExcerpts','audit']);
const stoppingWords=new Set(['services','service','uslugi','usluga','uslug','oferta','oraz','and','with','the','for','including','work','prace','other']);
function tokens(value){return [...new Set(fold(value).split(/[^a-z0-9]+/g).filter(w=>w.length>=3&&!stoppingWords.has(w)).map(w=>w.length>=5?w.slice(0,5):w))];}
export function approvedServiceTypes(context){
 // The customer/approved offer is the source of truth. Never infer streams from
 // an AI marketing suggestion, and do not hardcode any example industries.
 for(const source of [context?.product?.approvedServiceCatalog,context?.product?.approvedRevenueTypes,context?.product?.revenueStreams,context?.model?.approvedRevenueTypes]){
  if(!Array.isArray(source))continue;
  const values=source.map(s=>clean(typeof s==='string'?s:s?.name)).filter(Boolean);
  if(values.length>=2&&values.length<=4)return [...new Set(values)];
 }
 return [];
}
function streamRows(report){return report?.base?.streams||report?.streams||null;}
/** Distinct approved offers need distinct items, prices, costs and per-stream
 * fulfilment times. An undetermined serviceMinutes is allowed only as null;
 * the existing capacity engine then declines to certify hourly throughput.
 */
export function auditDistinctServices(report,context){
 const approved=approvedServiceTypes(context);if(approved.length<2)return [];
 const rows=streamRows(report);
 if(!Array.isArray(rows)||rows.length!==approved.length)return [{code:'SERVICE_STREAM_COUNT',path:report?.base?'base.streams':'streams',issue:`Preserve all ${approved.length} separately approved revenue services: ${approved.join(' | ')}. Never combine these into one price, time or unit of sale.`}];
 const expected=approved.map((name,i)=>({name,i,terms:tokens(name)}));
 const available=rows.map((row,i)=>({name:clean(row?.name),i,terms:tokens(row?.name)}));
 const scored=expected.map(x=>available.map(y=>{
  if(fold(x.name)===fold(y.name))return 100;
  const common=x.terms.filter(t=>y.terms.includes(t)).length;
  const uniqueTerms=x.terms.filter(t=>!expected.some(other=>other!==x&&other.terms.includes(t)));
  // One distinctive 4–6 character stem may be enough, but only when it is
  // unambiguous in the full catalogue. The merged-row and one-to-one checks
  // below remain mandatory.
  return uniqueTerms.length&&uniqueTerms.some(t=>y.terms.includes(t))?common:-1;
 }));
 // A row naming TWO approved services is itself merged, even if another row
 // happens to satisfy the one-to-one name count. This closes a padding bypass.
 for(const row of available){
  const identified=expected.filter(x=>scored[x.i][row.i]>0);
  if(identified.length>1)return [{code:'SERVICE_STREAM_MERGED_ROW',path:`${report?.base?'base.':''}streams.${row.i}.name`,issue:`A single sales line contains several approved service identities: ${identified.map(x=>x.name).join(' | ')}. Split into independent transactions, prices, variable costs and durations.`}];
 }
 const assigned=new Set(),matched=[];
 for(const x of expected){
  const choices=available.filter(y=>!assigned.has(y.i)&&scored[x.i][y.i]>0).sort((a,b)=>scored[x.i][b.i]-scored[x.i][a.i]);
  if(!choices.length)return[{code:'SERVICE_IDENTITY_MERGE',path:report?.base?'base.streams':'streams',issue:`An approved revenue service is missing or merged: ${x.name}. Keep separate named streams with separate price, unit cost, volume and fulfilment time; do not replace with a generic transaction or a different service.`}];
  assigned.add(choices[0].i);matched.push(choices[0]);
 }
 if(matched.length!==approved.length)return[{code:'SERVICE_STREAM_MAPPING',path:'streams',issue:'Approved services do not map one-to-one to revenue streams.'}];
 const issues=[];
 const confirmed=context?.product?.approvedServiceCatalog||context?.approvedServiceCatalog||[];
 for(const [index,approvedOffer] of approved.entries()){
  const fact=confirmed.find(s=>fold(s?.name)===fold(approvedOffer));
  if(!fact)continue;
  const match=matched[index];if(!match)continue;
  const actual=rows[match.i];const path=`${report?.base?'base.':''}streams.${match.i}`;
  if(Number.isFinite(fact.price)&&fact.price>0&&Number(actual.price)!==fact.price)
   issues.push({code:'SERVICE_CONFIRMED_PRICE_CHANGED',path:path+'.price',issue:`The customer confirmed ${approvedOffer} at ${fact.price} ${context?.currency||'project currency'}. Preserve this exact unit price; do not average it with other offers.`});
  if(Number.isFinite(fact.serviceMinutes)&&fact.serviceMinutes>0&&Number(actual.serviceMinutes)!==fact.serviceMinutes)
   issues.push({code:'SERVICE_CONFIRMED_TIME_CHANGED',path:path+'.serviceMinutes',issue:`The customer confirmed ${approvedOffer} at ${fact.serviceMinutes} minutes per unit. Preserve this separately for capacity calculation.`});
 }
 for(const row of matched){
  const x=rows[row.i],path=`${report?.base?'base.':''}streams.${row.i}`;
  if(!Number.isFinite(Number(x.price))||Number(x.price)<=0||!Number.isFinite(Number(x.unitCost))||Number(x.unitCost)<0)issues.push({code:'SERVICE_PRICE_COST_MISSING',path,issue:'Separate services require distinct price and variable cost assumptions, not a single combined sales price.'});
  if(!Object.hasOwn(x,'serviceMinutes'))issues.push({code:'SERVICE_FULFILMENT_TIME_MISSING',path:path+'.serviceMinutes',issue:'Each revenue stream needs its own estimated fulfilment minutes, or explicit null when not yet known. Never infer a common duration.'});
 }
 return issues;
}
function stringLeaves(value,root='',depth=0,found=[]){
 if(found.length>300||depth>7)return found;
 if(typeof value==='string'){found.push({path:root,text:value});return found;}
 if(Array.isArray(value)){value.forEach((v,i)=>stringLeaves(v,root?`${root}.${i}`:String(i),depth+1,found));return found;}
 if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))if(!ignored.has(k))stringLeaves(v,root?`${root}.${k}`:k,depth+1,found);
 return found;
}
const falseActive=/\b(?:we(?:'re| are)\s+(?:already\s+|currently\s+|now\s+)?open\b|we\s+(?:currently\s+|already\s+)?(?:provide|deliver)\s+(?:our\s+)?(?:services|repairs)\s+(?:today|now)\b|currently\s+(?:accepting|taking)\s+(?:bookings|reservations|paid orders)\b|firma\s+ju[zż]\s+dzia[lł]a\b|jeste[sś]my\s+(?:ju[zż]\s+)?otwarci\b)/i;
const explicitlyFuture=/\b(?:if confirmed|if verified|only after|once opened|once launched|after opening|planned|planning|we plan to|do not claim|should not say|not open yet|not yet open|po otwarciu|po potwierdzeniu|dopiero planujemy|nie jeste[sś]my otwarci)\b/i;
export function auditStagePrejudge(stage,report,context){
 if(!STAGES.includes(stage))throw Error('Unknown pre-judge stage '+stage);
 if(!report||typeof report!=='object')return[{code:'PREJUDGE_EMPTY',path:'report',issue:'Generator returned no structured output.'}];
 const issues=[];
 try{enforceStageIntegrity(stage,report,context);}catch(e){issues.push({code:'DETERMINISTIC_STAGE_GUARD',path:'report',issue:clean(e?.message||e).slice(0,400)});}
 if(stage==='marketing')issues.push(...auditMarketingPrejudge(report,context).findings.map(x=>({...x,issue:x.issue})));
 if(stage==='finance')issues.push(...auditDistinctServices(report,context));
 // Apply the same operational-truth rule outside marketing as well. Unlike
 // prelaunch instructions, absolute first-person claims require confirmation.
 if(!['marketing','finance','idea'].includes(stage)&&!marketingReadiness(context).operatingConfirmed){
  for(const field of stringLeaves(report))if(falseActive.test(field.text)&&!explicitlyFuture.test(field.text)){
   issues.push({code:'UNCONFIRMED_BUSINESS_OPERATING',path:field.path,issue:'Do not present the proposed business as already open or serving customers. Rewrite as a future or conditional plan until the customer confirms the business is active.'});
   if(issues.length>=16)break;
  }
 }
 if(stage==='idea'&&Array.isArray(report.questions)){
  if(!report.questions.length&&report.done!==true)issues.push({code:'IDEA_QUESTIONS_EMPTY',path:'questions',issue:'Provide validated discovery questions.'});
 }
 return issues.slice(0,32);
}
export function assertStagePrejudgeClear(stage,report,context){
 const issues=auditStagePrejudge(stage,report,context);
 if(issues.length)throw Error(`Pre-Judge ${stage}: ${issues[0].code} at ${issues[0].path}: ${issues[0].issue}`);
 return {stage,checked:true,findings:0};
}
export function stagePrejudgeDirective(stage,context){
 const approved=approvedServiceTypes(context);
 const catalog=context?.product?.approvedServiceCatalog||[];
 return `PRE-JUDGE CONTRACT (all stages): preserve customer-confirmed facts; do not claim the company operates before it has opened. Validate every generated section before review. ${approved.length>1?`APPROVED DISTINCT REVENUE TYPES: ${JSON.stringify(approved)}. Never combine services with different prices, costs, durations, demand or fulfilment requirements into one averaged sales item. In finance give separate streams using the EXACT approved service name for every streams[].name; shared capacity must be calculated from their actual mix. CONFIRMED PER-SERVICE PRICE/TIME (null means unknown, never invent): ${JSON.stringify(catalog)}. Never change any confirmed price or duration. Other stages must retain these distinctions when relevant.`:''} Fix any deterministic pre-judge findings internally before independent review. Do not invent missing times or customer resources. Stage=${stage}.`;
}
