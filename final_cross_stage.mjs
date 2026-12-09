/** Shared, role-labelled source of truth for the existing final judge and repair producer.
 * These are calculated/approved facts, not new estimates. No network calls. */
import {costLedger,newSpendingLimit} from './final_funding_facts.mjs';
import {finalEvidence,evidenceFieldMatch} from './final_v2_recovery.mjs';
import {PROVENANCE_STAGES} from './provenance_map.mjs';
const at=(s,p)=>p.split('.').reduce((x,k)=>x?.[k],s);
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const money=(n,c)=>num(n)===null?'not established':`${n} ${c}`;
export const CROSS_STAGE_RULES=[
 'S02 versus S01: distinguish saved local evidence, non-local benchmarks, and unverified demand; keep actual source links.',
 'S03/S04/S06/S08/S09/S10/S11 versus S01/S07: every spending instruction uses spendable cash, not gross budget; check reserve and funding BEFORE committing. Do not treat actual cost estimates as an additional spending allowance.',
 'S03/S04/S06/S08/S09/S10/S11 versus S07: reconcile startup items, initial inventory (a subset of startup), monthly overhead, and per-transaction costs. Never substitute one role for another. If a proposal changes a cost, label it a conditional alternative and compute its actual effect or request recalculation.',
 'S07/S09/S10/S11: match annual operating result, cumulative net cash flow, actual spendable cash, pre-sale funding gap, and first positive cash-flow month to the same scenario. A real, accurately disclosed business risk is not a report defect.',
 'S04/S06/S07/S08/S09/S10/S11 versus S01: preserve approved offer, prices, service durations, payment and booking method, separate production/admin hours, client prohibitions and capacity. Optional alternatives require explicit future client approval; never present them as the approved plan.',
 'S06/S08/S11: compare first-sale week, phase headings, detailed weekly tasks, readiness checks, prerequisites and calls to action. Do not imply readiness or legal/insurance confirmation before it is established.',
 'S05 and all summaries: distinguish confirmed brand from working offer name; no invented identity or unverified testimonials/guarantees.'
];
export function crossStageFacts(s){
 const p=s.financialPlanning?.plan||{},g=p.financialGuard||{},b=p.base||{},c=p.currency||'USD',ledger=costLedger(p),inv=b.inventory;
 const inventory=inv?{amount:num(inv.initialStockCost),units:num(inv.initialUnits),startupItems:inv.startupItems||[],streamNames:inv.streamNames||[],variableCostShare:num(inv.variableCostShare),role:'subset of one-time startup; not a separate additional charge'}:null;
 const scenarios=Object.fromEntries(Object.entries(p.scenarios||{}).map(([k,v])=>[k,{annualRevenue:num(v.revenue),annualOperatingResult:num(v.operating),cumulativeNetCashFlow:num(v.cumulative??v.netAfterStartup),closingSpendableCash:Number.isFinite(g.availableAfterReserve)&&Number.isFinite(v.cumulative??v.netAfterStartup)?g.availableAfterReserve+(v.cumulative??v.netAfterStartup):null,minimumCapitalExcludingReserve:num(v.minimumCapital),preSaleCapital:num(v.preSaleCapital),fundingGap:num(g.scenarios?.[k]?.fundingGap),peakMonthlyTransactions:Math.max(0,...(v.monthly||[]).map(m=>m.units||0)),firstNonnegativeCumulativeMonth:v.monthly?.find(m=>Number.isFinite(m.cumulative)&&m.cumulative>=0)?.month??null}]));
 const anchors=[`Budget mode = ${g.budgetMode||'not established'}`,`Total starting budget = ${money(g.budget,c)}`,`Protected cash reserve = ${money(g.protectedReserve,c)}`,`Spendable budget before startup (excluding reserve) = ${money(g.availableAfterReserve,c)}`,`One-time startup expenses = ${money(ledger.oneTimeStartup?.total,c)}`,`Monthly fixed expenses = ${money(ledger.monthlyFixed?.total,c)}`,`Maximum additional spending after planned startup = ${money(newSpendingLimit(p),c)}`];
 for(const [role,group] of [['Startup item',ledger.oneTimeStartup],['Monthly fixed item',ledger.monthlyFixed]])for(const item of group?.items||[])anchors.push(`${role}: ${item.name} = ${money(item.amount,c)}`);
 if(inventory)anchors.push(`Initial inventory included in startup = ${money(inventory.amount,c)}`,`Initial inventory units = ${inventory.units??'not established'}`);
 for(const stream of b.streams||[])anchors.push(`Service ${stream.name}: price = ${money(stream.price,c)}; variable cost = ${money(stream.unitCost,c)}; minutes per transaction = ${num(stream.serviceMinutes)??'not established'}`);
 for(const [k,v] of Object.entries(scenarios))for(const [role,value] of Object.entries(v))if(value!==null)anchors.push(`${k} ${role} = ${/Month|Transactions/.test(role)?value:money(value,c)}`);
 anchors.push(`Planned first-sale week = ${s.businessLaunch?.plan?.firstSaleWeek??b.firstSaleWeek??'not established'}`);
 return {currency:c,budgetMode:g.budgetMode,totalBudget:num(g.budget),protectedReserve:num(g.protectedReserve),spendableBeforeStartup:num(g.availableAfterReserve),maximumAdditionalSpendingAfterStartup:newSpendingLimit(p),ledger,inventory,scenarios,approvedServiceCatalog:s.productDevelopment?.approvedServiceCatalog||s.productDevelopment?.draft?.approvedServiceCatalog||[],offerName:s.productDevelopment?.draft?.name||null,approvedBrandName:s.brandDevelopment?.name||null,firstSaleWeek:s.businessLaunch?.plan?.firstSaleWeek??b.firstSaleWeek??null,anchors};
}
// Route a literal problem to the actual generated text owner if unambiguous.
// Never infer ownership from a bare monetary number or edit a customer answer.
// Ignore metadata, citations and protected structural fields.
const skip=/^(?:__proto__|constructor|prototype|id|name|brandName|projectName|currency|country|region|language|approved|completed|generated|selected|status|timestamp|generatedAt|review|sources?|claimReferences|references|metadata|logo.*|image.*|url|uri|dependencies|dependency|dependsOn|approvedServiceCatalog|approvedRevenueTypes)$/i;
export function evidenceOwners(snapshot,evidence){
 const q=finalEvidence(evidence);if(q.length<18||!/[\p{L}]{3}/u.test(q))return [];
 const found=[];
 for(const r of PROVENANCE_STAGES.slice(1)){
  const walk=(v,keys)=>{if(typeof v==='string'){if(finalEvidence(v).includes(q)||evidenceFieldMatch(v,evidence))found.push({stage:r.number,path:keys.join('.'),text:v});return;}
   if(Array.isArray(v))v.forEach((x,i)=>walk(x,[...keys,i]));else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))if(!skip.test(k))walk(x,[...keys,k]);};
  walk(at(snapshot,r.path),[]);
 }
 return found;
}
export function routeCrossStageFinding(snapshot,issue){
 if(issue.deterministic)return issue;
 const owners=evidenceOwners(snapshot,issue.evidence),stages=[...new Set(owners.map(x=>x.stage))];
 return stages.length===1&&stages[0]!==issue.stage?{...issue,stage:stages[0],reportedStage:issue.stage}:issue;
}
