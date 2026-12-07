import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {buildServiceContract} from './service_contract.mjs';
import {financeContext,normalizeFinanceOutput} from './finance_ai.mjs';
import {auditScenarioCapacity,auditFinanceArithmetic,auditFundingComparisonBasis} from './final_quality.mjs';
import {auditFinanceCosts,parseUnitCostBreakdown} from './financial_cost_audit.mjs';
import {auditStageCapacityLimitClaims} from './integrity_engine.mjs';
import {auditAdminWorkload} from './burlington_audit.mjs';

let count=0;function check(name,fn){fn();console.log('PASS Spokane',++count,name)}
const origin='One service only: 85 USD per book and 90 minutes of hands-on work. I already own my tools and bench. I can do only 6 hours of repairs and 2 separate hours of admin per week. Local handoff by appointment, no shipping or rare books.';
const answers={idea_description:{value:origin,informationStatus:'confirmed'},starting_budget:{value:'1000 USD',informationStatus:'confirmed'}};
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const capCode=readFileSync(new URL('./capacity_engine.js',import.meta.url),'utf8');
const ctx=vm.createContext({console,Math,Number,Array,Object,Intl,Date,JSON,globalThis:null});ctx.globalThis=ctx;
vm.runInContext(capCode,ctx);const capacity=ctx.DLCapacity;
check('6 hours of actual repair time, 2 additional admin hours',()=>{
 const cap=capacity.capacityFromAnswers(answers);
 assert.equal(cap.minutesPerWeek,360);assert.equal(cap.adminMinutesPerWeek,120);
 assert.equal(capacity.capacityFromAnswers({a:{value:'2 hours of admin per week',informationStatus:'confirmed'}}),null);
});
check('one verified service is recovered without invented revenue streams',()=>{
 const single=capacity.singleServiceFromAnswers(answers,'USD');
 assert.equal(single.price,85);assert.equal(single.serviceMinutes,90);
 const contract=buildServiceContract({currency:'USD',project:{answers},product:{approved:true,draft:{name:'Spokane Hinge Repair'}}});
 assert.equal(contract.services.length,1);assert.equal(contract.services[0].price,85);assert.equal(contract.services[0].serviceMinutes,90);
 assert.equal(capacity.singleServiceFromAnswers({a:{value:'85 USD per book and 90 minutes each'}}),null);
});
const modelInput={language:'en',project:{currency:'USD',answers},product:{approved:true,draft:{name:'Spokane Hinge Repair',description:'Hands-on book hinge restoration'}},model:{selected:'solo',sections:{},budget:'Known',team:'Solo'},brand:{approved:true,name:'Spokane Hinge Specialist'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}};
check('the finance normaliser locks a single confirmed price and duration',()=>{
 const input=financeContext(modelInput);input.language='en';
 const raw={currency:'USD',startup:[{name:'Consumables',amount:180},{name:'Insurance estimate',amount:350},{name:'Registration',amount:100}],fixed:[{name:'Marketing',amount:40},{name:'Travel',amount:30},{name:'Insurance instalment',amount:45}],price:999,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:3,other:2},warrantyReservePerUnit:4,unit:'book',initialUnits:8,growth:.15,
 scenarioFactors:{pessimistic:{quantity:.7,growth:.7,description:'Conservative demand remains unverified.'},realistic:{quantity:1,growth:1,description:'Realistic demand requires a local pilot.'},optimistic:{quantity:1.6,growth:1.2,description:'Optimistic demand requires validation.'}},
 assumptions:['The founder works alone and can handle four books per week.','Actual material costs require supplier quotes.','Customer demand remains to be verified locally.','Insurance estimates require formal policy quotations.'],checks:['Verify consumable prices before making purchases.','Confirm local licensing requirements.','Measure actual hands-on repair time on sample books.','Confirm insurance coverage for customer property.'],assetAdvice:'Customer reported owning a bench and tools. Their suitability and ongoing operating costs require verification.',rationale:'These estimates are a tentative cash and profit scenario, constrained by founder availability; demand has not been validated.'};
 const parsed=normalizeFinanceOutput(raw,input);
 assert.equal(parsed.base.price,85);assert.equal(parsed.base.serviceMinutes,90);assert.equal(parsed.base.unitCost,14);
});
const factors={pessimistic:{quantity:.7,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.6,growth:1.2}};
const base={startup:[['Consumables',180],['Insurance',350],['Registration',100]],fixed:[['Marketing',40],['Travel',30],['Insurance',45]],price:999,unitCost:14,unit:'book',initialUnits:8,growth:.15,warrantyReservePerUnit:4,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:3,other:2},cashReserve:250};
function fragment(start,end){const a=html.indexOf(start),b=html.indexOf(end,a);assert(a>0&&b>a);return html.slice(a,b)}
ctx.data={answers,questions:[],operationalCapacity:null};ctx.getModel=()=>({capacity:null,assets:'',budget:''});ctx.getAnswer=id=>id==='starting_budget'?'1000 USD':'';ctx.budgetParts=()=>({amount:1000,mode:'known'});ctx.getFinance=()=>ctx.data.financialPlanning;
ctx.projectCurrency=()=> 'USD';ctx.projectLanguage=()=> 'en';ctx.fpScenarios=factors;ctx.trace=()=>{};ctx.persist=()=>{ctx.persists=(ctx.persists||0)+1};
vm.runInContext(fragment('function fpCompute(base,scenario,override=null){','function fpBuildDemo()'),ctx);
vm.runInContext(fragment('function fpMakePlan(report){','let fpApiBusy='),ctx);
vm.runInContext(fragment('function fpReconcileCapacityBeforeReality(){','function deepContext(){'),ctx);
check('stage 07 calculator caps all 12 months in all scenarios to 16 books',()=>{
 const result=ctx.fpMakePlan({currency:'USD',base,scenarioFactors:factors});
 assert.equal(result.base.price,85);assert.equal(result.base.serviceMinutes,90);assert.equal(result.base.confirmedCapacity.minutesPerWeek,360);
 for(const [name,sc] of Object.entries(result.scenarios))for(const m of sc.monthly){
  assert(m.units<=16,`${name} month ${m.month} units=${m.units}`);
  assert(m.capacity.usedMinutes<=1440);
  assert(m.capacity.weeklySchedule.every(w=>w.usedMinutes<=360));
 }
 assert(result.scenarios.optimistic.capacityCappedMonths>0);
});
check('saved previously uncapped stage 07 is recalculated, not regenerated by AI',()=>{
 ctx.data.answers={};const old=Object.fromEntries(Object.keys(factors).map(k=>[k,ctx.fpCompute(base,k,factors[k]) ]));
 assert(old.optimistic.monthly[11].units>16);
 ctx.data.financialPlanning={completed:true,generatedAt:'2026-12-07T10:00:00Z',review:{judgeVerified:true},plan:{currency:'USD',base:{...base},scenarioFactors:factors,scenarios:old}};
 ctx.data.answers=answers;
 assert.equal(ctx.fpReconcileCapacityBeforeReality(),true);
 assert.equal(ctx.data.financialPlanning.generatedAt,'2026-12-07T10:00:00Z');
 assert.equal(ctx.data.financialPlanning.plan.base.serviceMinutes,90);
 assert(ctx.data.financialPlanning.plan.scenarios.optimistic.monthly[11].units<=16);
 assert.equal(ctx.fpReconcileCapacityBeforeReality(),false);
});
check('final audit blocks 32/63 units despite independent judge status',()=>{
 const snap={meta:{currency:'USD'},idea:{answers},financialPlanning:{review:{judgeVerified:true},plan:{currency:'USD',base:{...base},scenarios:{realistic:{monthly:[{month:12,units:32,streams:[{name:'book',units:32}]}]},optimistic:{monthly:[{month:12,units:63,streams:[{name:'book',units:63}]}]}}}}};
 assert(auditScenarioCapacity(snap).some(x=>x.severity==='blocking'&&x.code==='B_capacity_hours_exceeded'));
});
check('cost components plus warranty reserve equal the exact calculator unit cost',()=>{
 assert(!auditFinanceCosts(base).some(x=>x.code==='COST_BREAKDOWN_TOTAL_MISMATCH'));
 const broken={...base,warrantyReservePerUnit:3};
 assert(auditFinanceCosts(broken).some(x=>x.code==='COST_BREAKDOWN_TOTAL_MISMATCH'));
 assert.throws(()=>parseUnitCostBreakdown({purchase:5,shipping:0,platformFees:0,packaging:3,other:2.1},10),/BEFORE rounding/);
});
check('funding comparison does not double-subtract protected reserve',()=>{
 const project={financialPlanning:{plan:{financialGuard:{budget:1000,protectedReserve:250,availableAfterReserve:750,scenarios:{pessimistic:{requiredTotalCapital:1153.4}}}}},deepStages:{reality:{report:{summary:'The Pessimistic scenario requires $1,153.40 in capital versus the $750 available.'}}}};
 assert(auditFundingComparisonBasis(project).some(x=>x.severity==='blocking'));
 project.deepStages.reality.report.summary='The Pessimistic scenario requires $1,153.40 in capital versus the $1,000 available budget.';
 assert.equal(auditFundingComparisonBasis(project).length,0);
});
check('judge cannot assert 17 books/month as the repair-capacity limit',()=>{
 const ctx={finance:{confirmedCapacity:{confirmed:true,minutesPerWeek:360},serviceMinutes:90,streams:[{name:'Book hinge repair',serviceMinutes:90}]}};
 const tooHigh={summary:'The maximum capacity is 17 books per month; make this the cap in all financial tables.'};
 assert(auditStageCapacityLimitClaims('reality',tooHigh,ctx).some(x=>x.code==='B_POSTJUDGE_CAPACITY_LIMIT_MISMATCH'));
 assert.equal(auditStageCapacityLimitClaims('reality',{summary:'The maximum capacity is 16 books per month.'},ctx).length,0);
});
check('confirmed separate administration budget is not treated as free time',()=>{
 const project={idea:{answers},businessLaunch:{plan:{}},deepStages:{guide:{report:{steps:[]}}}};
 const issues=auditAdminWorkload(project);
 assert(issues.some(x=>x.code==='B_ADMIN_TIME_NEEDS_BREAKDOWN'));
 const scheduled={...project,businessLaunch:{plan:{adminMinutesPerWeek:{handoffs:75,bookings:25,communications:20,marketing:20,documentation:20}}}};
 assert(auditAdminWorkload(scheduled).some(x=>x.code==='B_ADMIN_BUDGET_EXCEEDED'));
});
check('Spokane regressions are wired into the production build',()=>{
 const yaml=readFileSync(new URL('./render.yaml',import.meta.url),'utf8');
 assert.match(yaml,/node TESTY_SPOKANE_REGRESSION\.mjs/);
});
console.log('PASS Spokane capacity and post-judge gate '+count+' tests');
