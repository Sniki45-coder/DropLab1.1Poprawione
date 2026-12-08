import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import './financial_contract.js';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {scopedDeepContext,chooseWinner,validateDeep} from './comparative_ai.mjs';
import {financingNeed} from './burlington_audit.mjs';
import {buildJudgeEvidence} from './independent_review.mjs';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {createReportHTML} from './report_print.mjs';
import {recalculateFinalFinance} from './final_finance_repair.mjs';
const contract=globalThis.DLFinancialContract;
const factors={pessimistic:{quantity:.68,growth:.75},realistic:{quantity:1,growth:1},optimistic:{quantity:1.34,growth:1.23}};
// Bend's observed stage-07 base, with illustrative scenario factors (not recovered from production).
const base={startup:[['Initial Stock',250],['Liability Insurance',350],['Registration and permits',150],['Marketing Materials',50]],fixed:[['Phone',30],['Fuel',40],['Admin',15]],unit:'repair',price:95,unitCost:12,initialUnits:4,growth:.1,cashReserve:300,cashReserveFloor:300,firstSaleWeek:8,monthsBeforeFirstSale:1,serviceMinutes:90,confirmedCapacity:{confirmed:true,minutesPerWeek:360,minutesPerMonth:1440},seasonality:[.6,.6,.8,1,1.2,1.2,1.2,1.1,1,.8,.7,.8],inventory:{initialUnits:20,initialStockCost:250,variableCostShare:.7},unitCostBreakdown:{purchase:8,shipping:0,packaging:1,platformFees:2,other:1}};
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const browser=vm.createContext({DLCapacity:globalThis.DLCapacity,fpScenarios:factors});
vm.runInContext(html.slice(html.indexOf('function fpCompute('),html.indexOf('function fpBuildDemo(')),browser);
const scenarios=Object.fromEntries(Object.entries(factors).map(([k,f])=>[k,computeFinanceScenario(base,k,f)]));
assert.equal(scenarios.realistic.monthEndMinimumCapital,885);
assert.equal(scenarios.realistic.preSaleCapital,948.75);
assert.equal(scenarios.realistic.minimumCapital,948.75);
assert.equal(scenarios.realistic.recommendedCapital,1248.75);
for(const [k,f] of Object.entries(factors)){
 assert.deepEqual(JSON.parse(JSON.stringify(browser.fpCompute(base,k,f))),scenarios[k]);
 assert.ok(scenarios[k].minimumCapital>=scenarios[k].preSaleCapital);
 assert.ok(scenarios[k].minimumCapital>=scenarios[k].monthEndMinimumCapital);
}
const later=computeFinanceScenario({...base,initialUnits:0},'realistic',factors.realistic);assert.ok(later.monthEndMinimumCapital>later.preSaleCapital);assert.equal(later.minimumCapital,later.monthEndMinimumCapital);
assert.equal(contract.fundingGaps({budget:1100,capital:885,preSaleCapital:948.75,startup:800,protectedReserve:300}).totalFundingShortfall,148.75);
// Reproduce legacy persisted scenario + old guard, without changing financial inputs or monthly amounts.
const old=structuredClone(scenarios);for(const v of Object.values(old)){v.minimumCapital=v.monthEndMinimumCapital;v.recommendedCapital=v.minimumCapital+v.reserve;delete v.monthEndMinimumCapital;}
const oldGuard={budget:1100,budgetMode:'known',protectedReserve:300,availableAfterReserve:800,scenarios:Object.fromEntries(Object.entries(old).map(([k,v])=>[k,{requiredCapital:v.minimumCapital+300,fundingGap:v.minimumCapital+300-1100,feasibleWithReserve:false}]))};
for(const lang of ['en','pl']){
 const currency=lang==='en'?'USD':'PLN',plan={currency,base,scenarioFactors:factors,scenarios:old,financialGuard:{...oldGuard,currency}};
 const source=structuredClone(plan),normalized=contract.normalizeFundingBaseline(plan);
 assert.deepEqual(plan,source);assert.deepEqual(normalized.base,base);assert.deepEqual(normalized.scenarios.realistic.monthly,old.realistic.monthly);
 assert.equal(normalized.scenarios.realistic.monthEndMinimumCapital,885);assert.equal(normalized.scenarios.realistic.minimumCapital,948.75);assert.equal(normalized.scenarios.realistic.recommendedCapital,1248.75);
 const g=normalized.financialGuard.scenarios.realistic;assert.equal(g.requiredCapital,1248.75);assert.equal(g.fundingGap,148.75);assert.equal(g.preSaleFundingShortfall,148.75);assert.equal(g.requiredBeforeFirstSale,1248.75);assert.equal(g.startupExpensesShortfall,0);assert.equal(g.feasibleWithReserve,false);
 assert.deepEqual(contract.normalizeFundingBaseline(normalized),normalized);
 const context={language:lang,currency,finance:{currency,budgetAmount:1100,cashReserve:300,startup:base.startup,scenarios:Object.fromEntries(Object.entries(old).map(([k,v])=>[k,{minimumCapital:v.minimumCapital,preSaleCapital:v.preSaleCapital,revenue:v.revenue,operating:v.operating}])),financialGuard:{...oldGuard,currency}},market:{analysis:{summary:'X'.repeat(22000)}}};
 const clean=scopedDeepContext('guide',context);assert.equal(financingNeed(clean.finance),148.75);assert.equal(clean.finance.financialGuard.scenarios.realistic.fundingGap,148.75);
 const evidence=buildJudgeEvidence(clean);assert.equal(evidence.calculatorFunding.scenarios.realistic.requiredCapital,1248.75);
 // Inspect the actual independent judge request (not a stub bypassing prompt construction).
 let checked=0;const verdict=await chooseWinner({stage:'guide',context,A:{summary:'Conditional funding gate'},judge:async({prompt})=>{
  const match=prompt.match(/CALCULATOR FUNDING \(current computed estimates\):\n([^\n]+)/);assert.ok(match);
  const supplied=JSON.parse(match[1]);assert.equal(supplied.scenarios.realistic.fundingGap,148.75);assert.equal(supplied.scenarios.realistic.preSaleFundingShortfall,148.75);assert.equal(supplied.protectedReserve,300);assert.equal(supplied.budget,1100);checked++;
  return {winner:'A',decision:'accept',critical:false,reason:'Matched calculator estimates',corrections:[]};
 },judgeModel:'fixture'});assert.equal(checked,1);assert.equal(verdict.decision,'accept');assert.equal(verdict.judgeVerified,true);
 const x=syntheticCompletedProject();x.meta.language=lang;x.meta.businessCountry=lang==='en'?'United States':'Polska';x.idea.answers.starting_budget={value:`1100 ${currency}`,informationStatus:'confirmed'};x.finance.plan=plan;
 const rendered=createReportHTML(x);assert.ok(rendered.includes(lang==='en'?'148.75':'148,75'),'report must retain cents');
 const snapshot={language:lang,answers:{starting_budget:{value:`1100 ${currency}`,informationStatus:'confirmed'}},questions:[],financialPlanning:{completed:true,plan}};
 const calculated=recalculateFinalFinance(snapshot).financialPlanning.plan;assert.equal(calculated.financialGuard.scenarios.realistic.fundingGap,148.75);assert.equal(calculated.scenarios.realistic.minimumCapital,948.75);
 console.log('PASS',lang,'legacy Bend, browser/server parity, exact judge evidence even if context truncated, final calculation, report cents, immutable source');
}
const unknown=contract.normalizeFundingBaseline({base,scenarios:old,financialGuard:{budget:null,protectedReserve:300}});assert.equal(unknown.financialGuard.scenarios.realistic.fundingGap,null);
const zero=contract.normalizeFundingBaseline({base,scenarios:old,financialGuard:{budget:0,protectedReserve:300}});assert.equal(zero.financialGuard.scenarios.realistic.fundingGap,1248.75);
console.log('PASS no sales later deficit, all scenarios, null vs zero budget');
