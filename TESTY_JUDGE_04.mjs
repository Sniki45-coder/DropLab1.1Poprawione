/** DROP LAB Judge #04: real calculator + source-bound reserve + review gates. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import './financial_contract.js';
import {normalizeFinanceOutput} from './finance_ai.mjs';
import {marketPrompt} from './market_ai.mjs';
import {launchPrompt} from './launch_ai.mjs';
import {marketingPrompt} from './marketing_ai.mjs';
import {buildMarketQueries} from './tavily_search.mjs';
let tests=0;function check(name,fn){fn();console.log('PASS',++tests,name);}
const contract=globalThis.DLFinancialContract;
const reserveProject={project:{currency:'USD',questionTexts:{res:'Protected cash reserve (do not spend)'},answers:{res:{informationStatus:'confirmed',value:'$500'}}}};
check('500 USD reserve must be extracted ONLY from confirmed customer answers',()=>{
 assert.equal(contract.confirmedReserve(reserveProject).amount,500);
 assert.equal(contract.confirmedReserve({project:{currency:'USD',answers:{res:{value:'$500',informationStatus:'preliminary'}},questionTexts:{res:'Cash reserve'}}}),null);
 assert.equal(contract.confirmedReserve({project:{currency:'USD',answers:{idea:{value:'Service fee $500'}}}}),null);
});
check('395 and 900 USD AI reserve proposals both replaced by exact confirmed 500 USD',()=>{
 for(const proposal of [395,900]){
  const base=contract.lockReserve({startup:[],cashReserve:proposal,cashReserveFloor:proposal},reserveProject);
  assert.equal(base.cashReserve,500);assert.equal(base.cashReserveFloor,500);
  assert.equal(base.confirmedProtectedReserve.source,'customer.answers.res');
 }
});
check('conflicting confirmed reserve answers and currencies fail, never silently choose',()=>{
 assert.throws(()=>contract.confirmedReserve({project:{currency:'USD',answers:{a:{value:'$500'},b:{value:'$395'}},questionTexts:{a:'reserve',b:'cash reserve'}}}),/PROTECTED_RESERVE_CONFLICT/);
 assert.throws(()=>contract.confirmedReserve({project:{currency:'USD',answers:{a:{value:'500 GBP'}},questionTexts:{a:'reserve'}}}),/CURRENCY_CONFLICT/);
});
check('Reality and Optimization cannot recommend spending or reducing protected reserve',()=>{
 for(const stage of ['reality','optimization','guide','launch']){
  const proposal={action:'Reduce the protected cash reserve to $395 and use the difference to launch faster.'};
  assert.ok(contract.auditReserveActions(proposal,reserveProject,stage).length,stage);
  assert.equal(contract.auditReserveActions({action:'Do not spend the $500 cash reserve.'},reserveProject,stage).length,0);
 }
 const fromSaved={finance:{currency:'USD',protectedReserve:{amount:500,currency:'USD',source:'customer.answers.res',confirmed:true}}};
 assert.ok(contract.auditReserveActions({profitability:'Use the protected reserve to cover missing financing.'},fromSaved,'optimization').length);
});
check('startup, pre-first-sale, and total funding gaps are distinct with no reserve counted as expense',()=>{
 const x=contract.fundingGaps({budget:1500,startup:1200,preSaleCapital:1450,capital:1900,protectedReserve:500});
 assert.deepEqual([x.startupExpensesShortfall,x.preSaleFundingShortfall,x.totalFundingShortfall],[200,450,900]);
 assert.deepEqual([x.requiredStartupCapital,x.requiredBeforeFirstSale,x.requiredTotalCapital],[1700,1950,2400]);
 assert.equal(contract.fundingGaps({budget:null,startup:1200,preSaleCapital:1450,capital:1900,protectedReserve:500}).totalFundingShortfall,null);
});
const rawFinance=()=>({currency:'USD',startup:[{name:'Opening workshop tools',amount:750},{name:'Repair materials',amount:300},{name:'Registration preparation',amount:150}],fixed:[{name:'Local utilities',amount:170},{name:'Workshop upkeep',amount:160},{name:'Admin supplies',amount:70}],price:55,unitCost:11,initialUnits:12,growth:.02,unit:'services',unitCostBreakdown:{purchase:11,shipping:0,platformFees:0,packaging:0,other:0},cashReserve:395,rationale:'This project estimates costs for a local workshop, with working assumptions that must be validated before launch.',assumptions:['Initial sales need a customer test.','Local repair costs need supplier quotes.','Owner work is not included in fixed cash costs.','Founder capacity is a hard limit when confirmed.'],checks:['Confirm current materials prices and supplier quotations.','Measure the actual time needed for each job.','Check the permitted start date with local advisers.','Verify the marketing and first-sale readiness.'],assetAdvice:'Do not assume the workshop already owns machinery before checking.',scenarioFactors:{pessimistic:{quantity:.7,growth:.75,description:'Lower demand remains an unverified assumption.'},realistic:{quantity:1,growth:1,description:'Base demand still requires validation.'},optimistic:{quantity:1.3,growth:1.1,description:'Improved demand is conditional and unverified.'}}});
check('normal Finance parser locks 395 USD AI output to confirmed $500',()=>{
 const result=normalizeFinanceOutput(rawFinance(),{currency:'USD',language:'en',answers:[{question:'Protected cash reserve',answer:'$500',status:'confirmed'}],model:{team:'Solo'},brand:{name:'MKE Stitch Bench'},product:{name:'Sewing machine service'}});
 assert.equal(result.base.cashReserve,500);
 assert.equal(result.base.cashReserveFloor,500);
});
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const ctx=vm.createContext({console,Math,Number,Array,Object,Intl,Date,JSON,globalThis:null});ctx.globalThis=ctx;
for(const file of ['capacity_engine.js','financial_contract.js'])vm.runInContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),ctx);
function snippet(start,end){const a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>0&&b>a);return html.slice(a,b);}
ctx.data={answers:{reserve:{value:'$500',informationStatus:'confirmed'},available:{value:'8 hours per week',informationStatus:'confirmed'}},questions:[{id:'reserve',prompt:'What is your protected cash reserve?'},{id:'available',prompt:'How many hours can you devote to the business weekly?'}],operationalCapacity:null};
ctx.getAnswer=id=>id==='starting_budget'?'1500 USD':'';
ctx.getFinance=()=>ctx.data.financialPlanning;
ctx.getModel=()=>({capacity:null,assets:'',budget:''});ctx.budgetParts=()=>({amount:1500,mode:'known'});ctx.projectCurrency=()=> 'USD';ctx.projectLanguage=()=> 'en';
ctx.fpScenarios={pessimistic:{quantity:.7,growth:.75},realistic:{quantity:1,growth:1},optimistic:{quantity:1.3,growth:1.1}};
ctx.trace=()=>{};ctx.persist=()=>{ctx.saved=(ctx.saved||0)+1;};
vm.runInContext(snippet('function fpCompute(base,scenario,override=null){','function fpBuildDemo()'),ctx);
vm.runInContext(snippet('function fpMakePlan(report){','let fpApiBusy='),ctx);
vm.runInContext(snippet('function fpReconcileReserveBeforeReality(){','function deepContext(){'),ctx);
const base=()=>({startup:[['Startup equipment',1000],['Initial materials',200]],fixed:[['Overhead',400]],cashReserve:395,price:55,unitCost:11,initialUnits:20,growth:0,unit:'service',serviceMinutes:45,firstSaleWeek:4,monthsBeforeFirstSale:0});
const financeReport=()=>({currency:'USD',base:base(),scenarioFactors:ctx.fpScenarios});
check('client confirmed reserve overrides stale finance base and all three deterministic scenarios',()=>{
 const f=ctx.fpMakePlan(financeReport());assert.equal(f.base.cashReserve,500);
 assert.equal(f.base.confirmedProtectedReserve.source,'customer.answers.reserve');
 for(const name of ['pessimistic','realistic','optimistic'])assert.equal(f.financialGuard.scenarios[name].protectedReserve,500);
});
check('week 4 first sale gets only one weekly window and no earlier weekly fulfilment',()=>{
 const f=ctx.fpMakePlan(financeReport()),m=f.scenarios.realistic.monthly[0];
 assert.equal(f.base.firstSaleWeek,4);
 assert.equal(m.units,5); // first month four weeks, only last one can sell
 assert.equal(m.capacity.activeWeeks,1);
 assert.deepEqual([...m.capacity.weeklySchedule].map(x=>x.streamUnits.reduce((a,b)=>a+b,0)),[0,0,0,5]);
 assert.ok(m.capacity.availableMinutes<=480);
});
check('saved 395 USD reserve is reconciled without regenerating previously approved stages',()=>{
 const old=ctx.fpMakePlan({...financeReport(),base:{...base(),cashReserve:395}});
 delete old.base.confirmedProtectedReserve;old.base.cashReserve=395;old.base.cashReserveFloor=395;
 ctx.data.financialPlanning={completed:true,review:{judgeVerified:true},generatedAt:'2026-12-07T01:00:00Z',plan:old};
 assert.equal(ctx.fpReconcileReserveBeforeReality(),true);
 assert.equal(ctx.data.financialPlanning.plan.base.cashReserve,500);
 assert.equal(ctx.data.financialPlanning.review.judgeVerified,true);
 assert.equal(ctx.data.financialPlanning.generatedAt,'2026-12-07T01:00:00Z');
 assert.equal(ctx.fpReconcileReserveBeforeReality(),false);
});
check('launch has dependency instructions and research requires grounded local competitor prices',()=>{
 assert.match(launchPrompt({language:'en',brand:{},market:{},product:{}}),/moderator approval BEFORE/i);
 assert.match(launchPrompt({language:'en',brand:{},market:{},product:{}}),/liability insurance/i);
 assert.match(marketPrompt({scope:'local',region:'Milwaukee',answers:[]},false,[]),/BEZ wyszukiwania/);
 assert.match(marketPrompt({scope:'local',region:'Milwaukee',answers:[]},true,[]),/cennik/i);
});
check('marketing and research do not assume permissions; US local queries seek direct price menus',()=>{
 const m=marketingPrompt({language:'en',project:{answers:{foo:{value:'repair work'}}},answers:[],market:{},model:{},product:{},brand:{}});
 assert.match(m,/moderator approval/);assert.match(m,/profile must already exist/);
 const q=buildMarketQueries({language:'en',businessCountry:'United States',region:'Milwaukee',answers:[{id:'idea_industry',value:'sewing machine repair'}]});
 assert.ok(q.length>=2);assert.ok(q.every(x=>/Milwaukee/.test(x)));
 assert.ok(q.every(x=>/prices|price list|rates/.test(x)));
 assert.ok(q.every(x=>!/(cennik|piekarnia|sklep)/i.test(x)));
});
console.log(`PASS all ${tests} Judge #04 tests`);
