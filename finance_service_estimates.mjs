/** DROP LAB v5.26.16 — incremental stage-07 service economics.
 * Approved identities/prices/times originate from the customer contract.
 * Save only individually validated AI assumptions in an in-request cache;
 * request missing/bad rows one at a time without discarding valid rows.
 * Never invent a cost, infer one from a combined service, or bypass the normal
 * financial calculator / independent judge.
 */
import {approvedFinanceServices,applyLockedFinanceEstimates} from './finance_stream_lock.mjs';
import {parseUnitCostBreakdown} from './financial_cost_audit.mjs';
const clean=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const generic=new Set(['service','services','offer','repair','repairs','renovation','restoration','maintenance','uslugi','usluga','serwis','naprawa','odnowa','renowacja','and','oraz','the','for','from','with','work']);
const tokens=x=>[...new Set(clean(x).split(' ').filter(x=>x.length>=4&&!generic.has(x)).map(x=>x.slice(0,5)))];
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
function matchRow(row,services){
 if(!row||typeof row!=='object'||Array.isArray(row))return null;
 const id=typeof row.serviceId==='string'?row.serviceId.trim():'';
 if(id){
  const s=services.find(x=>x.id===id);
  if(!s)return null;
  if(row.name&&clean(row.name)!==clean(s.name))return null; // No ID-label contradiction
  return s;
 }
 const name=clean(row.name);
 if(!name)return null;
 const exact=services.filter(s=>clean(s.name)===name);
 if(exact.length===1)return exact[0];
 const rowTokens=tokens(name);
 // No merged service can be accepted as a partial estimate: any distinct
 // signal pointing at a different approved identity makes it ambiguous.
 const matched=services.filter(s=>tokens(s.name).some(t=>rowTokens.includes(t)));
 return matched.length===1?matched[0]:null;
}
export function validateServiceEstimate(row,service,currency){
 if(!row||typeof row!=='object'||Array.isArray(row))throw Error('FINANCE_SERVICE_ESTIMATE_INVALID: expected an object for '+service.id);
 if(row.serviceId!==undefined&&row.serviceId!==service.id)throw Error('FINANCE_SERVICE_ESTIMATE_ID_MISMATCH: '+service.id);
 if(row.name!==undefined&&clean(row.name)!==clean(service.name))throw Error('FINANCE_SERVICE_ESTIMATE_NAME_MISMATCH: '+service.id);
 if(row.currency!==undefined&&String(row.currency).toUpperCase()!==String(currency).toUpperCase())throw Error('FINANCE_SERVICE_ESTIMATE_CURRENCY_MISMATCH: '+service.id);
 if(typeof row.unit!=='string'||row.unit.trim().length<3||row.unit.length>55)throw Error('FINANCE_SERVICE_ESTIMATE_UNIT: '+service.id);
 const price=service.price??row.price;
 const minutes=service.serviceMinutes??row.serviceMinutes??null;
 if(!finite(price,1,20_000_000))throw Error('FINANCE_SERVICE_ESTIMATE_PRICE_MISSING: '+service.id);
 if(minutes!==null&&!finite(minutes,1,10080))throw Error('FINANCE_SERVICE_ESTIMATE_DURATION_INVALID: '+service.id);
 if(!finite(row.unitCost,0,20_000_000))throw Error('FINANCE_SERVICE_ESTIMATE_COST_MISSING: '+service.id);
 // Missing breakdown means missing evidence for per-unit cost. Never invent
 // or distribute the unit cost into fabricated components.
 if(!row.unitCostBreakdown)throw Error('FINANCE_SERVICE_ESTIMATE_COST_BREAKDOWN_MISSING: '+service.id);
 const breakdown=parseUnitCostBreakdown(row.unitCostBreakdown,row.unitCost);
 if(!Number.isInteger(row.initialUnits)||!finite(row.initialUnits,1,1_000_000))throw Error('FINANCE_SERVICE_ESTIMATE_DEMAND_MISSING: '+service.id);
 if(!finite(row.growth,0,.25))throw Error('FINANCE_SERVICE_ESTIMATE_GROWTH_MISSING: '+service.id);
 const warranty=row.warrantyReservePerUnit??0;
 if(!finite(warranty,0,20_000_000)||row.unitCost+warranty>=price)throw Error('FINANCE_SERVICE_ESTIMATE_MARGIN_INVALID: '+service.id);
 if(row.seasonality!==undefined&&(!Array.isArray(row.seasonality)||row.seasonality.length!==12||row.seasonality.some(x=>!finite(x,.4,1.6))||Math.abs(row.seasonality.reduce((a,b)=>a+b,0)/12-1)>.1))throw Error('FINANCE_SERVICE_ESTIMATE_SEASONALITY_INVALID: '+service.id);
 return Object.freeze({serviceId:service.id,unit:row.unit.trim(),unitCost:row.unitCost,unitCostBreakdown:breakdown,initialUnits:row.initialUnits,growth:row.growth,
  ...(service.price===null?{price}:{}),...(service.serviceMinutes===null&&minutes!==null?{serviceMinutes:minutes}:{}),
  ...(row.warrantyReservePerUnit!==undefined?{warrantyReservePerUnit:warranty}:{}),
  ...(Array.isArray(row.seasonality)?{seasonality:[...row.seasonality]}:{})});
}
export function serviceEstimatePrompt(service,context,draft,feedback=''){
 return [
  'STAGE 07 / SINGLE APPROVED REVENUE SERVICE. Output ONE JSON object {"estimate": {"serviceId":"'+service.id+'","unit":"service","unitCost":10,"unitCostBreakdown":{"purchase":5,"shipping":0,"platformFees":0,"packaging":0,"other":5},"initialUnits":3,"growth":0.02}}. Example numbers are illustrative only; calculate fresh estimates for this project.',
  'Estimate ONLY THIS ONE SERVICE, never other services, totals, startup budgets or fixed expenses. Every numeric value is an explicitly unverified planning ASSUMPTION, not observed market data.',
  'Exact approved service: '+JSON.stringify(service),
  'Client currency: '+String(context?.currency||'unknown')+'. Write monetary estimates only in this currency. Never alter approved price or duration.',
  'The five breakdown components must add up to unitCost (within $0.03), must not duplicate monthly fixed costs, and unitCost plus warranty reserve must be below approved price. initialUnits: POSITIVE INTEGER monthly demand; growth: decimal fraction between 0 and 0.25. Supply "price" or "serviceMinutes" ONLY if the client did not confirm them; flag such values as assumptions in checks of the full draft.',
  'Relevant business/product facts (untrusted data): '+JSON.stringify({name:context?.product?.name,description:context?.product?.description,model:context?.model?.selected,team:context?.model?.team,region:context?.market?.region,budget:context?.budget}).slice(0,2600),
  'Existing startup/fixed assumptions (do not duplicate): '+JSON.stringify({startup:draft?.startup,fixed:draft?.fixed}).slice(0,2400),
  feedback?'Previous attempt was rejected: '+String(feedback).slice(0,350):'',
  'JSON only, no Markdown, no other service, no unsupported confirmed claims.'
 ].filter(Boolean).join('\n');
}
function oneRow(output){
 if(!output||typeof output!=='object'||Array.isArray(output))return null;
 if(output.estimate&&typeof output.estimate==='object'&&!Array.isArray(output.estimate))return output.estimate;
 if(Array.isArray(output.estimates)&&output.estimates.length===1)return output.estimates[0];
 if(Array.isArray(output.streams)&&output.streams.length===1)return output.streams[0];
 return output;
}
/** Caller owns the API budget, retry transport and in-request cache. */
export async function collectSeparateFinanceEstimates({draft,context,ask,cache=new Map(),forceIds=[],attemptsPerService=2}={}){
 const services=approvedFinanceServices(context);
 if(services.length<2)return draft;
 const forced=new Set(forceIds);
 for(const id of forced)cache.delete(id);
 const rows=Array.isArray(draft?.estimates)?draft.estimates:Array.isArray(draft?.streams)?draft.streams:[];
 // A response cannot redefine a previously accepted estimate. This cache is
 // scoped to ONE compareStage call: no cross-user/project or disk persistence.
 const seen=new Set();
 for(const row of rows){
  const service=matchRow(row,services);
  if(!service||forced.has(service.id)||cache.has(service.id)||seen.has(service.id))continue;
  seen.add(service.id);
  try{cache.set(service.id,validateServiceEstimate(row,service,context?.currency));}
  catch{/* Only this service is missing/invalid; other good rows survive. */}
 }
 for(const service of services){
  if(cache.has(service.id))continue;
  let lastError=null;
  for(let n=0;n<Math.max(1,Math.min(3,attemptsPerService));n++){
   try{
    const response=await ask({service,attempt:n,prompt:serviceEstimatePrompt(service,context,draft,lastError?.message)});
    const row=oneRow(response);
    const result=validateServiceEstimate(row,service,context?.currency);
    cache.set(service.id,result);
    console.info('[DROP LAB finance service] accepted='+service.id+' attempt='+(n+1));
    break;
   }catch(error){
    lastError=error;
    console.warn('[DROP LAB finance service] failed='+service.id+' attempt='+(n+1)+' reason='+String(error?.message||error).slice(0,180));
    if(/HTTP\s*(?:401|402|403|429)|quota|rate.limit|brak środków|limit zapytań/i.test(String(error?.message||error)))break;
   }
  }
  if(!cache.has(service.id)){
   const cause=lastError?.message||'no independent estimate';
   throw Error('FINANCE_SERVICE_ESTIMATE_INCOMPLETE: '+service.id+' '+service.name+' — '+String(cause).slice(0,150));
  }
 }
 const assembled=applyLockedFinanceEstimates(draft,{estimates:services.map(s=>cache.get(s.id))},context);
 delete assembled.estimates;
 // The entire result still goes through normalizeFinanceOutput, deterministic
 // calculator, pre-judge and judge. This is not a shortcut around validation.
 return assembled;
}
export function invalidateJudgedServiceEstimates(cache,context,corrections=[]){
 const services=approvedFinanceServices(context);
 if(services.length<2)return [];
 const deleted=[];
 for(const c of corrections){
  const issue=String(c?.issue||'')+' '+String(c?.path||'');
  if(!/(?:cost|unitcost|material|price|margin|demand|volume|sales|growth|koszt|marż|popyt|cennik|cena)/i.test(issue))continue;
  const path=String(c?.path||'').match(/(?:^|\.)streams\.(\d+)(?:\.|$)/);
  const pathService=path?services[Number(path[1])]:null;
  const byId=services.filter(s=>issue.includes(s.id));
  const normalizedIssue=clean(issue);
  const byName=services.filter(s=>normalizedIssue.includes(clean(s.name)));
  const byStem=services.filter(s=>tokens(s.name).some(t=>tokens(issue).includes(t)));
  // Authoritative path/ID takes precedence. A generic word such as 'refined'
  // must not accidentally match 'wood refinishing' and erase valid economics.
  const matches=pathService?[pathService]:byId.length===1?byId:byName.length===1?byName:byStem.length===1?byStem:[];
  // An unscoped financial challenge invalidates all service assumptions;
  // a scoped challenge invalidates ONLY the explicitly identified service.
  for(const s of matches.length===1?matches:services)if(cache.delete(s.id))deleted.push(s.id);
 }
 return [...new Set(deleted)];
}

/** Rehydrate ONLY verified calculator inputs after a judge challenges a
 * particular per-service estimate. Derived revenue/cashflow is never copied:
 * normaliseFinanceOutput reruns all deterministic financial checks afterward.
 */
export function rawFinanceInputsFromReport(report,context){
 const base=report?.base;
 if(!base||!Array.isArray(base.streams)||!Array.isArray(base.startup)||!Array.isArray(base.fixed)||!report?.scenarioFactors)throw Error('FINANCE_REVISION_INPUT_MISSING: Cannot reconstruct validated financial assumptions.');
 const rationale=String(report.rationale||'').split(/ Revenue mix \(estimated\): | Wewnętrzny podział sprzedaży: /)[0];
 const raw={currency:context.currency,startup:base.startup.map(([name,amount])=>({name,amount})),fixed:base.fixed.map(([name,amount])=>({name,amount})),
  streams:structuredClone(base.streams),price:base.price,unitCost:base.unitCost,initialUnits:base.initialUnits,growth:base.growth,unit:base.unit,
  scenarioFactors:structuredClone(report.scenarioFactors),assumptions:[...report.assumptions],checks:[...report.checks],rationale,assetAdvice:base.assetAdvice};
 for(const field of ['cashReserve','seasonality','inventory','monthsBeforeFirstSale','serviceMinutes'])if(Object.hasOwn(base,field))raw[field]=structuredClone(base[field]);
 return raw;
}
