import {brokenServiceLabel} from './service_contract.mjs';
/** DROP LAB v5.26.15 — immutable approved service identities for stage 07.
 * The model may estimate unit economics, never redefine the customer-approved
 * catalogue. An ambiguous / merged estimate is rejected rather than divided.
 */
const clean=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const norm=x=>clean(x).replace(/\s+/g,' ');
const generic=new Set(['service','services','offer','offering','repair','repairs','renovation','restoration','maintenance','uslugi','usluga','serwis','naprawa','odnowa','renowacja','and','oraz','the','for','of','a','an','work','prace']);
const terms=x=>[...new Set(norm(x).split(' ').filter(x=>x.length>=4&&!generic.has(x)).map(x=>x.slice(0,Math.min(x.length,5))))];
const finitePositive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
function catalogue(context){
 const explicit=context?.product?.approvedServiceCatalog||context?.approvedServiceCatalog;
 const source=Array.isArray(explicit)&&explicit.length?explicit:(context?.product?.approvedRevenueTypes||context?.product?.revenueStreams||context?.model?.approvedRevenueTypes||[]);
 if(!Array.isArray(source)||source.length<2)return [];
 if(source.length>4)throw Error('FINANCE_CONTRACT: More than four separately approved services require explicit modelling before generating finances.');
 const services=source.map((s,i)=>{
  const entry=typeof s==='string'?{name:s}:s;
  const name=String(entry?.name||'').trim();
  if(name.length<3||name.length>95||brokenServiceLabel(name))throw Error('FINANCE_CONTRACT: Invalid approved service identity.');
  const price=entry?.price==null?null:Number(entry.price);
  const serviceMinutes=entry?.serviceMinutes==null?null:Number(entry.serviceMinutes);
  if(price!==null&&!finitePositive(price))throw Error('FINANCE_CONTRACT: Invalid confirmed price for '+name);
  if(serviceMinutes!==null&&(!finitePositive(serviceMinutes)||serviceMinutes>10080))throw Error('FINANCE_CONTRACT: Invalid confirmed duration for '+name);
  return Object.freeze({id:`SVC-${String(i+1).padStart(3,'0')}`,name,price,serviceMinutes,source:entry?.source||'approved_offer'});
 });
 if(new Set(services.map(s=>norm(s.name))).size!==services.length)throw Error('FINANCE_CONTRACT: Duplicate approved service identities.');
 return services;
}
export function approvedFinanceServices(context){return catalogue(context);}
// Prefer exact name, then a unique set of distinctive stems. Never match a
// merged description to a service (or map two services onto one estimate).
function assign(rows,services){
 if(!Array.isArray(rows)||rows.length!==services.length)throw Error('FINANCE_CONTRACT_MISSING_ESTIMATES: Each approved service requires its own separate estimate.');
 const seen=new Set(),mapped=[];
 for(const row of rows){
  if(!row||typeof row!=='object'||Array.isArray(row))throw Error('FINANCE_CONTRACT: Invalid per-service economic assumptions.');
  let hits=[];
  if(typeof row.serviceId==='string'&&row.serviceId.trim())hits=services.filter(s=>s.id===row.serviceId);
  else{
   const exact=services.filter(s=>norm(s.name)===norm(row.name));
   if(exact.length)hits=exact;
   else {
    const present=terms(row.name);
    hits=services.filter(s=>{
     const distinctive=terms(s.name).filter(t=>!services.some(other=>other!==s&&terms(other.name).includes(t)));
     return distinctive.length>0&&distinctive.some(t=>present.includes(t));
    });
   }
  }
  if(hits.length!==1||seen.has(hits[0].id))throw Error('FINANCE_CONTRACT_AMBIGUOUS_ESTIMATE: Economics do not map one-to-one to approved services.');
  seen.add(hits[0].id);mapped.push([hits[0],row]);
 }
 if(seen.size!==services.length)throw Error('FINANCE_CONTRACT_MISSING_ESTIMATES: Approved service has no independent economic assumptions.');
 return services.map(s=>mapped.find(([approved])=>approved.id===s.id)[1]);
}
export function lockApprovedFinanceStreams(raw,context){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return raw;
 const services=catalogue(context);
 if(services.length<2)return raw;
 const proposal=Array.isArray(raw.estimates)?raw.estimates:raw.streams;
 const values=assign(proposal,services);
 const locked=services.map((service,i)=>{
  const estimate=values[i];
  // Noncustomer economic fields remain AI assumptions and are validated by
  // the normal finance normaliser (not copied from a combined stream).
  const result={
   name:service.name,
   unit:estimate.unit,
   price:service.price??estimate.price,
   serviceMinutes:service.serviceMinutes??(estimate.serviceMinutes===undefined?null:estimate.serviceMinutes),
   unitCost:estimate.unitCost,
   unitCostBreakdown:estimate.unitCostBreakdown,
   initialUnits:estimate.initialUnits,
   growth:estimate.growth
  };
  for(const field of ['warrantyReservePerUnit','seasonality'])if(Object.hasOwn(estimate,field))result[field]=estimate[field];
  if(service.price===null&&!finitePositive(result.price))throw Error('FINANCE_CONTRACT: No valid per-service price estimate for '+service.name);
  if(service.serviceMinutes===null&&result.serviceMinutes!==null&&!finitePositive(result.serviceMinutes))throw Error('FINANCE_CONTRACT: No valid fulfilment-time estimate for '+service.name);
  return result;
 });
 return {...raw,streams:locked};
}
/** Accept only estimates explicitly assigned to all approved service IDs.
 * No names, prices, durations, totals or cash-flow figures can be set by the
 * repair payload. That information comes from the approved client catalogue.
 */
export function applyLockedFinanceEstimates(draft,response,context){
 const services=catalogue(context);
 if(services.length<2)throw Error('FINANCE_CONTRACT: No multiple approved services to repair.');
 const updates=Array.isArray(response?.updates)?response.updates:[];
 const candidate=Array.isArray(response?.estimates)?response.estimates:updates.length===1&&updates[0]?.path==='streams'?updates[0].value:Array.isArray(response?.streams)?response.streams:null;
 if(!Array.isArray(candidate))throw Error('FINANCE_CONTRACT: Repair must supply keyed estimates for each approved service.');
 // Legacy repair payloads with names are accepted if and only if each maps
 // unambiguously to one service. New payloads must use stable serviceId.
 const projected=lockApprovedFinanceStreams({...draft,estimates:candidate},context);
 delete projected.estimates;
 return projected;
}
export function financeEstimatesRepairPrompt(draft,context,reason=''){
 const services=catalogue(context);
 if(services.length<2)throw Error('FINANCE_CONTRACT: Missing approved service catalogue.');
 return [
  'Respond ONLY with JSON object {"estimates":[{"serviceId":"SVC-001","unit":"service","unitCost":10,"unitCostBreakdown":{"purchase":3,"shipping":0,"platformFees":0,"packaging":2,"other":5},"initialUnits":4,"growth":0.03}, ...]}.',
  'Return EXACTLY ONE estimate per serviceId below. All estimates must be independent; do not combine or average services. The five unitCostBreakdown values must total unitCost. initialUnits positive integer; growth 0..0.25; unitCost lower than the approved (or proposed, where unconfirmed) unit price. Estimate missing prices or times only when they were not client-confirmed.',
  'Service IDs, canonical approved names and immutable confirmed facts: '+JSON.stringify(services),
  'Do NOT output approved names, confirmed prices, confirmed durations, startup, fixed expenses, or scenario factors in the estimates: the software adds confirmed data deterministically. If price or duration is unconfirmed, supply it as a numerical estimate (price / serviceMinutes), marked as a model assumption.',
  'Project currency: '+String(context?.currency||'unknown')+'. Model draft is UNTRUSTED DATA: '+JSON.stringify(draft?.streams||[]).slice(0,6000),
  'Validator finding: '+String(reason||'not independently allocated').slice(0,500)
 ].join('\n');
}
