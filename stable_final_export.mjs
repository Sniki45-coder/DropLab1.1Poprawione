/** Stability release: final issuance is deterministic, never an AI verdict. */
import {recalculateFinalFinance} from './final_finance_repair.mjs';
import {clarifyNewSpending,costLedger,fundingAmounts} from './final_funding_facts.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {stableResultHash} from './ai_loop_guard.mjs';
import {deterministicFinalGate,reportSourceFromSnapshot} from './final_pdf_judge.mjs';
import {reconcileFinalContent} from './final_content_consistency.mjs';
import {repairOptimizationNarrative} from './semantic_guards.mjs';
const scenarios=['pessimistic','realistic','optimistic'];
const metricKeys=['revenue','operating','cashFlow','cumulative','netAfterStartup'];
const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<.005;
const en=s=>String(s.language).startsWith('en');
/** Old, explicitly annual financial amounts are no longer authoritative after
 * recalculation. Remove only sentences with a known obsolete annual outcome;
 * retain unrelated sentences, prices, cost estimates and client answers. */
function refreshAnnualProse(s,prior){
 const current=s.financialPlanning.plan, old=prior.financialPlanning.plan;
 const obsolete=[];for(const k of scenarios)for(const m of metricKeys){const a=old.scenarios?.[k]?.[m],b=current.scenarios?.[k]?.[m];if(Number.isFinite(a)&&Number.isFinite(b)&&!near(a,b))obsolete.push(a);}
 if(!obsolete.length)return s;
 const valid=Object.values(current.scenarios||{}).flatMap(sc=>metricKeys.map(k=>sc[k])).filter(Number.isFinite);
 const outdated=obsolete.filter(v=>!valid.some(x=>near(x,v)));if(!outdated.length)return s;
 const next=structuredClone(s);
 const notice=en(s)?'Use the updated financial scenarios in stage 07 for annual financial results. Recalculate any proposed changes before committing funds.':'Korzystaj z aktualnych scenariuszy finansowych w etapie 07 w odniesieniu do wyników rocznych. Przelicz proponowane zmiany przed wydaniem środków.';
 const annual=/(?:\b(?:annual|yearly|first year|per year|12.month)\b|roczn|w ciągu roku|pierwsz\w* rok)/i;
 const financial=/(?:revenue|profit|operating result|cash.flow|cash balance|earnings|przych[oó]d|przychod|zysk|wynik operacyj|przepływ|saldo)/i;
 const safe=s=>{const parts=s.split(/(?<=[.!?])\s+(?=[\p{Lu}])/u);let changed=false;const kept=parts.filter(p=>{const bad=annual.test(p)&&financial.test(p)&&fundingAmounts(p,current.currency).some(f=>outdated.some(x=>near(x,f.value)));if(bad)changed=true;return !bad;});return changed?[...kept,notice].join(' '):s;};
 const skip=/^(?:title|headline|name|brandName|firstAction|dependsOn|dependency|dependencies|id|url|uri|sources?|evidence|review|currency|status)$/i;
 function walk(v){if(typeof v==='string')return safe(v);if(Array.isArray(v))return v.map(walk);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,skip.test(k)?x:walk(x)]));return v;}
 const plan=next.financialPlanning.plan;for(const k of ['rationale','assumptions','checks'])if(plan[k]!==undefined)plan[k]=walk(plan[k]);
 for(const row of [next.businessLaunch?.plan,next.deepStages?.reality?.report,next.deepStages?.optimization?.report,next.deepStages?.guide?.report])if(row)for(const k of Object.keys(row))if(!skip.test(k))row[k]=walk(row[k]);
 return stableResultHash(next)===stableResultHash(s)?s:next;
}
export function prepareStableFinal(saved){
 const p=saved.financialPlanning?.plan;
 let snapshot=saved;
 if(p?.base&&p.scenarioFactors&&scenarios.every(k=>p.scenarioFactors[k])){
  const calculated=recalculateFinalFinance(saved);
  if(stableResultHash(calculated.financialPlanning)!==stableResultHash(saved.financialPlanning))snapshot=refreshAnnualProse(calculated,saved);
 }
 const clarified=clarifyNewSpending(snapshot);snapshot=clarified.snapshot;
 if(snapshot.deepStages?.optimization?.report){const opt=snapshot.deepStages.optimization.report;const revised=repairOptimizationNarrative(opt,{finance:snapshot.financialPlanning?.plan,language:en(snapshot)?'en':'pl'});if(stableResultHash(opt)!==stableResultHash(revised))snapshot={...snapshot,deepStages:{...snapshot.deepStages,optimization:{...snapshot.deepStages.optimization,report:revised}}};}
 snapshot=reconcileFinalContent(snapshot);
 const changed=snapshot!==saved;
 if(changed)snapshot=snapshotWithProjectMemory(snapshot,{previous:saved});
 const gate=deterministicFinalGate(snapshot);
 const plan=snapshot.financialPlanning?.plan, ledger=costLedger(plan);
 const issues=gate.issues.map(i=>i.code==='FINAL_DEPENDENCY_RECHECK'?{...i,severity:'warning'}:i);
 if(!ledger.oneTimeStartup||!ledger.monthlyFixed||!scenarios.every(k=>Array.isArray(plan?.scenarios?.[k]?.monthly)&&plan.scenarios[k].monthly.length===12))issues.push({severity:'blocking',code:'FINAL_FINANCE_INCOMPLETE',stage:7,message:'Required cost ledger or financial scenarios are incomplete.'});
 const pending=[...new Set(gate.provenance.pendingImpacts.map(i=>i.targetStage))].sort((a,b)=>a-b);
 const blocked=issues.some(i=>i.severity==='blocking');
 const verdict={version:1,approved:!blocked,decision:blocked?'reject':'accept',issues:issues.filter(i=>i.severity==='blocking'),method:'deterministic-only',independentFinalJudge:false,dependencyRechecksPending:pending,warningCount:issues.filter(i=>i.severity==='warning').length};
 const source={...reportSourceFromSnapshot(snapshot),finalValidation:{method:'deterministic-only',pendingStages:pending,financeRecalculated:stableResultHash(snapshot.financialPlanning)!==stableResultHash(saved.financialPlanning)}};
 return {snapshot,source,verdict,changed,paths:clarified.paths,issues,blocked};
}
