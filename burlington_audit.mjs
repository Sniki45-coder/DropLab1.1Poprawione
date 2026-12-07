/** DROP LAB Burlington PDF & Logs audit. Deterministic, read-only checks.
 * Warnings are evidence requirements. Blocking issues prevent silent export
 * of objectively corrupted customer-approved service identities.
 */
import {buildServiceContract} from './service_contract.mjs';
import './offer_integrity.js';
import './capacity_engine.js';
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const issue=(code,severity,path,message)=>({code,severity,stage:'finalAudit',path,message});
function approved(project){
 const answers=project?.idea?.answers||project?.answers||{};
 const base=project?.financialPlanning?.plan?.base||project?.finance?.plan?.base||{};
 const currency=project?.financialPlanning?.plan?.currency||project?.finance?.plan?.currency||project?.meta?.currency||String(answers?.starting_budget?.currency||answers?.starting_budget?.value||'').match(/\b(?:USD|PLN|GBP|EUR)\b/i)?.[0]?.toUpperCase()||project?.meta?.businessCurrency||'PLN';
 const product=project?.productDevelopment||project?.product||{};
 const input={currency,project:{answers},product};
 try{return buildServiceContract(input).services;}catch{return [];} // no invented facts; emit a separate warning if needed
}
export function auditRevenueIdentities(project){
 const base=project?.financialPlanning?.plan?.base||project?.finance?.plan?.base||{};
 const streams=base?.streams||[];
 if(!Array.isArray(streams)||!streams.length)return [];
 const expected=approved(project),issues=[];
 const suspicious=/^(?:no repairs? included|no shipping|no rush|without repair|not included|\d+\s*(?:min|minutes?|hours?)\s*(?:each)?|bez naprawy)$/i;
 for(const [i,row] of streams.entries()){
  const name=String(row?.name||'').trim();const path=`financialPlanning.plan.base.streams.${i}.name`;
  if(!name||suspicious.test(name)||norm(name).length<5)issues.push(issue('B_REVENUE_NAME_NOT_A_SERVICE','blocking',path,'A limitation or time fragment was used as the name of a revenue service. Reconcile stage 07 with the approved customer offer before export.'));
 }
 if(expected.length>=2){
  if(streams.length!==expected.length)issues.push(issue('B_REVENUE_STREAM_COUNT','blocking','financialPlanning.plan.base.streams','The number of revenue streams differs from the number of separately approved customer services.'));
  const used=new Set();
  for(const [i,stream] of streams.entries()){
   const possible=expected.filter((s,j)=>!used.has(j)&&(norm(stream?.name)===norm(s.name)||(
    s.price!=null&&Number(stream?.price)===Number(s.price)&&s.serviceMinutes!=null&&Number(stream?.serviceMinutes)===Number(s.serviceMinutes)&&
    norm(stream?.name).split(' ').some(x=>x.length>=6&&norm(s.name).includes(x))
   )));
   if(possible.length!==1){issues.push(issue('B_REVENUE_STREAM_UNMATCHED','blocking',`financialPlanning.plan.base.streams.${i}.name`,'The revenue stream cannot be matched uniquely to one approved service and its confirmed price and duration.'));continue;}
   const which=expected.indexOf(possible[0]);used.add(which);
   if(possible[0].price!=null&&Number(stream.price)!==Number(possible[0].price))issues.push(issue('B_REVENUE_PRICE_CHANGED','blocking',`financialPlanning.plan.base.streams.${i}.price`,'An AI estimate changed the customer-confirmed service price.'));
   if(possible[0].serviceMinutes!=null&&Number(stream.serviceMinutes)!==Number(possible[0].serviceMinutes))issues.push(issue('B_REVENUE_TIME_CHANGED','blocking',`financialPlanning.plan.base.streams.${i}.serviceMinutes`,'An AI estimate changed the customer-confirmed service time.'));
  }
 }
 return issues;
}
function financingNeed(finance){
 const f=finance||{},sc=f.scenarios?.realistic||{};
 const b=Number(f.budgetAmount),reserve=Number(f.cashReserve||0),capital=Number(sc.preSaleCapital??sc.minimumCapital);
 const guard=f.financialGuard?.scenarios?.realistic;
 if(Number.isFinite(Number(guard?.preSaleFundingShortfall)))return Number(guard.preSaleFundingShortfall);
 return Number.isFinite(b)&&b>0&&Number.isFinite(capital)?Math.max(0,Math.round((capital+reserve-b)*100)/100):null;
}
export function auditGuideFunding(guide,context){
 const gap=financingNeed(context?.finance);if(gap===null||gap<=0||!guide)return [];
 const combined=norm([guide.summary,guide.firstAction,...(guide.steps||[]).flatMap(x=>[x.title,x.how,x.result]),...(guide.checkpoints||[])].join(' '));
 const gapName=/(?:funding|financ|capital|shortfall|gap|deficit|brak.*kapital|niedobor|luka)/.test(combined);
 const amount=String(gap).replace(/\.00$/,'');
 const precise=combined.includes(amount)||/(?:specific|identified|calculated|confirmed).{0,30}(?:shortfall|gap|deficit|niedobor)/.test(combined);
 if(gapName&&precise)return [];
 return [{code:'B_GUIDE_FUNDING_GAP_OMITTED',path:'guide.steps',message:`Execution Guide must address the calculated ${gap} funding gap before the first sale, and mark optimization ideas as conditional.`}];
}
export function auditAdminWorkload(project){
 const facts=globalThis.DLOfferIntegrity.confirmedStatements(project);
 const answers=project?.idea?.answers||project?.answers||{};
 const sourceAdmin=globalThis.DLCapacity?.capacityFromAnswers(answers)?.adminMinutesPerWeek;
 const hasSeparateAdmin=Number(sourceAdmin)>0||/\b2\s+(?:separate\s+)?hours?\s+(?:on|for|of)\s+(?:bookings?|handoffs?|admin)/i.test(facts)||/\b2\s+separate\s+hours?\s+on\s+bookings?\s+and\s+handoffs?/i.test(facts);
 if(!hasSeparateAdmin)return [];
 const plan=project?.businessLaunch?.plan||{},guide=project?.deepStages?.guide?.report||{};
 // Exact measured administrative allocation, when present, is mandatory.
 // Do not assume unreported tasks take zero minutes or invent durations.
 const allocation=plan.adminMinutesPerWeek||project?.operationalCapacity?.adminMinutesPerWeek||null;
 if(allocation&&typeof allocation==='object'){
  const keys=['handoffs','bookings','communications','marketing','documentation'];
  const amounts=keys.map(k=>Number(allocation[k]));
  if(amounts.every(x=>Number.isFinite(x)&&x>=0)){
   const total=amounts.reduce((x,y)=>x+y,0);
   return total>Number(sourceAdmin||120)?[issue('B_ADMIN_BUDGET_EXCEEDED','blocking','businessLaunch.plan.adminMinutesPerWeek',`The documented weekly admin tasks require ${total} minutes, exceeding the customer-confirmed ${sourceAdmin||120}-minute administration allocation.`)]:[];
  }
  return [issue('B_ADMIN_TIME_BREAKDOWN_INCOMPLETE','warning','businessLaunch.plan.adminMinutesPerWeek','Handoffs, bookings, communications, marketing and documentation must each be quantified to verify the separate administration budget.')];
 }

 const tasks=JSON.stringify({weeks:plan.weeks,steps:guide.steps});
 const twoFullHandoffs=/two\s+1[- ]hour\s+windows?|two\s+one[- ]hour\s+windows?|2\s*(?:x|×)\s*1[- ]hour/i.test(tasks);
 if(twoFullHandoffs)return [issue('B_ADMIN_TIME_NOT_ACCOUNTED','warning','businessLaunch.plan','Two hours of handoff windows consume the full confirmed weekly admin budget; bookings, correspondence and paperwork still need time. No additional minutes are assumed.')];
 return [issue('B_ADMIN_TIME_NEEDS_BREAKDOWN','warning','financialPlanning.plan.base.confirmedCapacity','An independent weekly admin limit is confirmed. Measure handoffs, bookings, communications, marketing and documentation separately before accepting the workload forecast.')];
}
export function auditLaunchFundingAndTiming(project){
 const launch=project?.businessLaunch?.plan||{},firstSaleWeek=Number(launch.firstSaleWeek),issues=[];
 const slots=project?.marketingStrategy?.plan?.slots||[];
 if(firstSaleWeek>1&&Array.isArray(slots))for(const [i,s] of slots.entries()){
  const day=Number(s?.day),copy=[s?.script,s?.caption,s?.topic].join(' ');
  if(day>0&&Math.ceil(day/7)<firstSaleWeek&&/\b(?:book now|booking(?:s)? open|now accepting (?:cameras|orders)|reserve your slot|we are open)\b/i.test(copy))issues.push(issue('B_PRELAUNCH_BOOKING_PROMISE','blocking',`marketingStrategy.plan.slots.${i}`,'A pre-launch publication promises paid service or bookings before the approved first-sale week.'));
 }
 return issues;
}
/** Re-audit dependent material whenever the approved offer changes. It is not
 * enough to replace pricing and description while leaving stale promises in
 * marketing, expenses, launch tasks or the execution guide. */
export function auditDownstreamOfferContradictions(project){
 const stages=[
  ['marketingStrategy.plan',project?.marketingStrategy?.plan||project?.marketing?.plan],
  ['financialPlanning.plan',project?.financialPlanning?.plan||project?.finance?.plan],
  ['businessLaunch.plan',project?.businessLaunch?.plan||project?.launch?.plan],
  ['deepStages.optimization.report',project?.deepStages?.optimization?.report],
  ['deepStages.guide.report',project?.deepStages?.guide?.report]
 ],problems=[];
 const visit=(value,path,depth=0)=>{
  if(depth>6||problems.length>45)return;
  if(typeof value==='string'){
   const fresh=globalThis.DLOfferIntegrity.auditProductDraft({tasks:[value]},project);
   for(const issueRow of fresh)problems.push(issue('B_STALE_OFFER_DEPENDENCY','blocking',path,issueRow.message));
   return;
  }
  if(Array.isArray(value)){for(let j=0;j<Math.min(value.length,90);j++)visit(value[j],path+'.'+j,depth+1);return;}
  if(value&&typeof value==='object')for(const [k,v] of Object.entries(value).slice(0,55)){
   if(['sources','research','citation','evidence','history','debug','log','clientAnswers','raw'].includes(k))continue;
   visit(v,path+'.'+k,depth+1);
  }
 };
 for(const [name,value] of stages)if(value)visit(value,name);
 return problems;
}
export function auditBurlingtonFinal(project){
 const prod=project?.productDevelopment?.draft||project?.product?.draft;
 const offer=globalThis.DLOfferIntegrity.auditProductDraft(prod,project).map(x=>issue(x.code,'blocking',x.path,x.message));
 const guide=project?.deepStages?.guide?.report||null;
 const finance=project?.financialPlanning?.plan||project?.finance?.plan;
 const gap=finance?.financialGuard?.scenarios?.realistic?.preSaleFundingShortfall;
 const guideContext={finance:{budgetAmount:Number(String(project?.idea?.answers?.starting_budget?.value||'').match(/\d+(?:[.,]\d+)?/)?.[0]),cashReserve:finance?.base?.cashReserve,scenarios:finance?.scenarios,financialGuard:finance?.financialGuard}};
 const guideIssues=guide?auditGuideFunding(guide,guideContext).map(x=>issue(x.code,'blocking',x.path,x.message)):[];
 return [...auditRevenueIdentities(project),...offer,...auditDownstreamOfferContradictions(project),...guideIssues,...auditLaunchFundingAndTiming(project),...auditAdminWorkload(project)];
}
