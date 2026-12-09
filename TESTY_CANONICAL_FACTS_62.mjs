/** Offline regression: exact same parsing in browser/server; no provider calls. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parseBudgetSelection,readCustomerBudget} from './budget_policy.mjs';
import {withConfirmedStageFacts} from './stage_facts.mjs';
import {withProjectMemory} from './project_memory.mjs';
import {budgetForSnapshot,currencyForContext,assertCurrencyMatchesBudget} from './currency_policy.mjs';
import {financeContext,normalizeFinanceOutput} from './finance_ai.mjs';
import {auditFinanceArithmetic} from './final_quality.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {recalculateFinalFinance} from './final_finance_repair.mjs';
import './financial_contract.js';
const read=f=>fs.readFileSync(new URL('./'+f,import.meta.url),'utf8');
const browser=vm.createContext({});
vm.runInContext(read('budget_policy_core.js'),browser);
vm.runInContext(read('financial_contract.js'),browser);
const html=read('index.html');
assert.match(html,/budget_policy_core\.js\?v=52662/);
assert.match(html,/const budgetParts=value=>globalThis\.DLBudgetPolicy\.parseBudgetSelection\(value\)/);
const native=x=>JSON.parse(JSON.stringify(x));
const valid=[['0 PLN',0,'PLN'],['$1,200 USD',1200,'USD'],['1,200.50 USD',1200.5,'USD'],['1.200,50 EUR',1200.5,'EUR'],['1 200,50 zł',1200.5,'PLN'],['£ 1,200.50',1200.5,'GBP'],['1500 usd',1500,'USD'],['USD 1500 USD',1500,'USD']];
for(const [text,amount,currency] of valid){const expected={mode:'known',amount,currency};assert.deepEqual(parseBudgetSelection(text),expected);assert.deepEqual(native(browser.DLBudgetPolicy.parseBudgetSelection(text)),expected);}
for(const text of ['USD 500 GBP','$500 EUR','1,2,3 PLN','1,000,50 USD','-1 USD','1000000000001 USD','1000','1000–2000 USD','NaN PLN','']){assert.equal(parseBudgetSelection(text),null,text);assert.equal(browser.DLBudgetPolicy.parseBudgetSelection(text),null,text);}
for(const [mode,iso] of [['MINIMUM','USD'],['OPTIMAL','GBP'],['REQUIRED','PLN']]){const value=`ESTIMATE_${mode} ${iso}`;assert.equal(parseBudgetSelection(value).amount,null);assert.deepEqual(native(browser.DLBudgetPolicy.parseBudgetSelection(value)),parseBudgetSelection(value));}
const answer=(value,status='confirmed')=>({value,informationStatus:status});
const saved={answers:{starting_budget:answer('900 USD'),cash_reserve:answer('250 USD')},questions:[{id:'cash_reserve',prompt:'Protected cash reserve'}],language:'en'};
const stale={currency:'GBP',budget:'100 GBP',answers:[{id:'starting_budget',answer:'100 GBP',status:'confirmed'}],model:{budget:'100 GBP'}};
const original=structuredClone(stale),old=structuredClone(saved);
for(const stage of ['idea','market','model','product','brand','marketing','finance','launch','reality','optimization','guide']){const c=withProjectMemory(stale,saved,stage);assert.equal(c.currency,'USD');assert.equal(currencyForContext(c),'USD');assert.equal(c.confirmedStartupBudget.amount,900);assert.equal(c.answers[0].answer,'900 USD');assert.equal(c.budget,'900 USD');}
assert.deepEqual(stale,original);assert.deepEqual(saved,old);
for(const status of ['preliminary','unknown','needs_review','to_be_determined','ai_assumption']){const s={answers:{starting_budget:answer('900 USD',status)}};assert.equal(readCustomerBudget(stale,s).selection,null);const c=withConfirmedStageFacts(stale,s);assert.equal(c.confirmedStartupBudget,undefined);assert.equal(c.currency,undefined);assert.equal(budgetForSnapshot({...s,model:{budget:'900 USD'}}),null);}
assert.equal(budgetForSnapshot({model:{budget:'900 USD'}}),null);
assert.equal(readCustomerBudget(stale,{answers:{starting_budget:null}}).selection,null);
assert.deepEqual(budgetForSnapshot({answers:{starting_budget:answer({amount:0,currency:'USD'})}}),{amount:0,currency:'USD'});
assert.equal(readCustomerBudget({answers:{starting_budget:answer({amount:'',currency:'USD'})}}).selection,null);
assert.equal(assertCurrencyMatchesBudget({currency:'PLN'},saved).valid,false);
const input={language:'en',project:{currency:'GBP',answers:{starting_budget:answer('100 GBP'),cash_reserve:answer('500 GBP')}},product:{approved:true,draft:{name:'Slide scan',description:'Scan slides'}},brand:{approved:true,name:'Slide Lab'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}},model:{sections:{}}};
const c=financeContext(input,saved);assert.equal(c.currency,'USD');assert.equal(c.budget,'900 USD');assert.equal(c.confirmedProtectedReserve.amount,250);assert.equal(c.answers[0].answer,'900 USD');
const full={project:{currency:'USD',answers:saved.answers,questionTexts:{cash_reserve:'Protected cash reserve'}},answers:[{id:'cash_reserve',question:'Protected cash reserve',answer:'900 GBP'}]};
assert.equal(DLFinancialContract.confirmedReserve(full).amount,250);
assert.equal(native(browser.DLFinancialContract.confirmedReserve(full)).amount,250);
const pl={project:{currency:'PLN',answers:{cash_reserve:answer('250 zł')},questionTexts:{cash_reserve:'Rezerwa gotówkowa'}}};
assert.equal(DLFinancialContract.confirmedReserve(pl).amount,250);
assert.equal(native(browser.DLFinancialContract.confirmedReserve(pl)).amount,250);
assert.throws(()=>DLFinancialContract.confirmedReserve({project:{currency:'USD',answers:{cash_reserve:answer('250 GBP')},questionTexts:{cash_reserve:'Protected cash reserve'}}}),/CURRENCY_CONFLICT/);
assert.throws(()=>DLFinancialContract.confirmedReserve({project:{currency:'USD',answers:{cash_reserve:answer('250 USD or 300 USD')},questionTexts:{cash_reserve:'Protected cash reserve'}}}),/CONFLICT/);
const raw={currency:'USD',startup:[{name:'Cleaning supplies',amount:20},{name:'Travel setup',amount:15},{name:'Intake forms',amount:5}],fixed:[{name:'Travel',amount:5},{name:'Software',amount:10},{name:'Maintenance',amount:5}],price:70,unitCost:6,unitCostBreakdown:{purchase:6,shipping:0,platformFees:0,packaging:0,other:0},initialUnits:5,growth:.05,unit:'batch',cashReserve:800,assumptions:['Costs are planning estimates.','Opening date depends on operational readiness.','All demand must be verified.','The founder works alone.'],checks:['Verify materials with suppliers.','Confirm travel costs.','Measure actual work duration.','Confirm the market demand.'],rationale:'These financial figures are illustrative estimates that require verification.'};
const ctx={...c,answers:[{id:'cash_reserve',question:'Protected cash reserve',answer:'900 GBP',status:'confirmed'}]};
// Regression: a truncated/reformatted answer cannot trigger a second independent reserve parse after full-answer resolution.
const normalized=normalizeFinanceOutput(raw,ctx);assert.equal(normalized.base.cashReserve,250);assert.equal(normalized.base.cashReserveFloor,250);
const estimate={answers:{starting_budget:answer('ESTIMATE_MINIMUM USD')},questions:[],language:'en'};
const base={startup:[['Setup',100]],fixed:[['Insurance',20]],unit:'sale',price:70,unitCost:10,initialUnits:2,growth:0,cashReserve:50};
const factors=Object.fromEntries(['pessimistic','realistic','optimistic'].map(k=>[k,{quantity:1,growth:1}]));
const plan={currency:'USD',base,scenarioFactors:factors,scenarios:Object.fromEntries(Object.entries(factors).map(([k,v])=>[k,computeFinanceScenario(base,k,v)])),financialGuard:{budget:900,budgetMode:'known',protectedReserve:50}};
const snapshot={...estimate,financialPlanning:{plan,completed:true}};
const repaired=recalculateFinalFinance(snapshot).financialPlanning.plan;
assert.equal(repaired.financialGuard.budget,null);assert.equal(repaired.financialGuard.budgetMode,'minimum');assert.equal(repaired.financialGuard.availableAfterReserve,null);assert.equal(repaired.financialGuard.scenarios.realistic.fundingGap,null);
assert.equal(auditFinanceArithmetic(snapshot).some(x=>x.code.includes('over_budget')),false);
assert.equal(DLFinancialContract.normalizeFundingBaseline({...plan,financialGuard:{budget:900,budgetMode:'optimal',protectedReserve:50}}).financialGuard.budget,null);
console.log('PASS v62: Node/browser budget parity; source precedence across 11 stages; known/estimate/zero/unresolved; saved reserve over compact copy; PLN symbol; genuine currency/amount conflicts; estimate funding; original snapshots unchanged.');
