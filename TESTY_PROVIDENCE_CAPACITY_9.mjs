import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {auditScenarioCapacity} from './final_quality.mjs';

let n=0;const test=(name,fn)=>{fn();console.log('PASS',++n,name);};
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const capCode=readFileSync(new URL('./capacity_engine.js',import.meta.url),'utf8');
const ctx=vm.createContext({console,Math,Number,Array,Object,Intl,Date,JSON,globalThis:null});ctx.globalThis=ctx;
vm.runInContext(capCode,ctx);const cap=ctx.DLCapacity;
const answer={hours:{value:'8 hours per week',informationStatus:'confirmed'}};
const questions={hours:'How much time can you dedicate to the business weekly?'};
const rows=([a,b])=>[{name:'Brass polishing',units:a,revenue:a*55,variable:a*11,direct:a*11,warranty:0},{name:'Wood refinishing',units:b,revenue:b*140,variable:b*35,direct:b*35,warranty:0}];
const fixtureBase={
 startup:[['Workspace prep',500]],fixed:[['Basic overhead',250]],cashReserve:250,
 price:97.5,unitCost:23,unit:'services',initialUnits:31,growth:0,
 streams:[{name:'Brass polishing',price:55,unitCost:11,initialUnits:19,growth:0,serviceMinutes:45,unit:'service'},
          {name:'Wood refinishing',price:140,unitCost:35,initialUnits:12,growth:0,serviceMinutes:150,unit:'service'}],
 serviceContract:[{name:'Brass polishing',price:55,serviceMinutes:45},{name:'Wood refinishing',price:140,serviceMinutes:150}]
};
const factors={pessimistic:{quantity:.7,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.3,growth:1.2}};
function callSource(start,end){const a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>0&&b>a);return html.slice(a,b);}
ctx.data={answers:{},questions:[],operationalCapacity:null};
ctx.getModel=()=>({capacity:null,assets:'',budget:''});
ctx.getAnswer=()=>'';
ctx.budgetParts=()=>({amount:null,mode:'unknown'});
ctx.getFinance=()=>ctx.data.financialPlanning;
ctx.projectCurrency=()=> 'USD';ctx.projectLanguage=()=> 'en';
ctx.fpScenarios=factors;ctx.trace=()=>{};ctx.persist=()=>{ctx.persists=(ctx.persists||0)+1;};
vm.runInContext(callSource('function fpCompute(base,scenario,override=null){','function fpBuildDemo()'),ctx);
vm.runInContext(callSource('function fpMakePlan(report){','let fpApiBusy='),ctx);
vm.runInContext(callSource('function fpReconcileCapacityBeforeReality(){','function deepContext(){'),ctx);
const computed=(base=fixtureBase,scenario='realistic')=>ctx.fpCompute(base,scenario,factors[scenario]);

test('confirmed weekly availability is parsed only from confirmed founder answers',()=>{
 assert.equal(cap.capacityFromAnswers(answer,questions).minutesPerWeek,480);
 assert.equal(cap.capacityFromAnswers({hours:{value:'8 hours per week',informationStatus:'preliminary'}},questions),null);
 assert.equal(cap.capacityFromAnswers({service:{value:'8 hours per week',informationStatus:'confirmed'}},{service:'How long is each service?'}),null);
});
test('structured weekly limit and legacy monthly limit combine conservatively',()=>{
 const x=cap.resolveConfirmedCapacity([{confirmed:true,staffHoursPerMonth:40}],answer,questions);
 assert.equal(x.minutesPerWeek,480);assert.equal(x.minutesPerMonth,1920);
 const y=cap.resolveConfirmedCapacity([{confirmed:true,minutesPerMonth:1000}],answer,questions);
 assert.equal(y.minutesPerMonth,1000);
});
test('3 brass and 2 wood each week fit 8 weekly hours for four weeks',()=>{
 const x=cap.capFinanceLines(rows([12,8]),{confirmed:true,minutesPerWeek:480},[45,150]);
 assert.equal(x.deliveredUnits,20);assert.equal(x.usedMinutes,1740);
 assert.ok(x.weeklySchedule.every(w=>w.usedMinutes<=480));
 assert.equal(x.weeklySchedule.reduce((s,w)=>s+w.usedMinutes,0),1740);
});
test('31 jobs in an unchanged mix are capped, preserving separate USD prices and durations',()=>{
 const x=cap.capFinanceLines(rows([19,12]),{confirmed:true,minutesPerWeek:480},[45,150]);
 assert.equal(x.requestedUnits,31);assert.ok(x.deliveredUnits<31);
 assert.ok(x.usedMinutes<=1920);assert.ok(x.weeklySchedule.every(w=>w.usedMinutes<=480));
 assert.equal(x.lines[0].revenue,x.lines[0].units*55);
 assert.equal(x.lines[1].revenue,x.lines[1].units*140);
 assert.ok(Math.abs(x.lines[0].units/x.deliveredUnits-19/31)<=0.03);
});
test('real calculator applies confirmed weekly capacity to all three scenario projections',()=>{
 ctx.data.answers=answer;ctx.data.questions=[{id:'hours',prompt:questions.hours}];
 const plan=ctx.fpMakePlan({currency:'USD',base:fixtureBase,scenarioFactors:factors});
 assert.equal(plan.base.confirmedCapacity.minutesPerWeek,480);
 for(const [name,sc] of Object.entries(plan.scenarios)){
  assert.equal(sc.monthly.length,12);
  for(const month of sc.monthly){
   assert.ok(month.capacity?.timeValidated,`${name} ${month.month}: time validation`);
   assert.ok(month.capacity.usedMinutes<=1920,`${name} ${month.month}: monthly cap`);
   assert.ok(month.capacity.weeklySchedule.every(w=>w.usedMinutes<=480),`${name} ${month.month}: weekly cap`);
   assert.equal(month.units,month.streams.reduce((s,x)=>s+x.units,0));
  }
 }
 assert.ok(plan.scenarios.realistic.monthly[0].units<31);
});
test('stage-9 reality preflight recalculates a saved stage-7 31-unit plan without AI calls',()=>{
 ctx.data.answers={};ctx.data.questions=[];
 const oldScenario=Object.fromEntries(Object.keys(factors).map(k=>[k,computed(fixtureBase,k)]));
 assert.equal(oldScenario.realistic.monthly[0].units,31);
 const oldDate='2026-12-06T12:00:00.000Z';ctx.data.financialPlanning={completed:true,generatedAt:oldDate,mode:'gemini',review:{judgeVerified:true},plan:{currency:'USD',base:structuredClone(fixtureBase),scenarioFactors:factors,scenarios:oldScenario}};
 ctx.data.answers=answer;ctx.data.questions=[{id:'hours',prompt:questions.hours}];
 assert.equal(ctx.fpReconcileCapacityBeforeReality(),true);
 assert.equal(ctx.data.financialPlanning.generatedAt,oldDate);
 assert.equal(ctx.data.financialPlanning.review.judgeVerified,true);
 assert.equal(ctx.data.financialPlanning.plan.scenarios.realistic.monthly[0].capacity.requestedUnits,31);
 assert.ok(ctx.data.financialPlanning.plan.scenarios.realistic.monthly[0].units<31);
 assert.ok(ctx.data.financialPlanning.plan.capacityReconciliation.changedTotals);
 assert.equal(ctx.fpReconcileCapacityBeforeReality(),false);
});
test('final audit blocks the uncorrected 31-job monthly mix at 8 hours/week',()=>{
 const raw={financialPlanning:{plan:{base:{streams:fixtureBase.streams,confirmedCapacity:{confirmed:true,minutesPerWeek:480}},scenarios:{realistic:{monthly:[{month:1,units:31,streams:rows([19,12])}]}}}}};
 assert.ok(auditScenarioCapacity(raw).some(x=>x.severity==='blocking'&&x.code==='B_capacity_hours_exceeded'));
});
test('final audit catches weekly packing failures even when monthly totals fit',()=>{
 const raw={financialPlanning:{plan:{base:{streams:[{name:'Long appointment',serviceMinutes:270}],confirmedCapacity:{confirmed:true,minutesPerWeek:480}},scenarios:{realistic:{monthly:[{month:1,units:6,streams:[{name:'Long appointment',units:6}]}]}}}}};
 assert.ok(auditScenarioCapacity(raw).some(x=>x.code==='B_capacity_weekly_schedule'));
});
test('Reality Check receives demand-before-cap and verified delivered units',()=>{
 assert.match(html,/capacityEvidence:Object.fromEntries/);
 assert.match(html,/requestedUnits:x\.capacity\?\.requestedUnits/);
 assert.match(html,/const capChanged=fpReconcileCapacityBeforeReality\(\)/);
});
console.log(`PASS all ${n} Providence capacity and stage-9 reconciliation tests`);
test('Savannah bench hours and separate admin hours are recognised',()=>{
 const a={idea_description:{value:'I have up to 6 bench hours per week plus 2 separate hours for admin.',informationStatus:'confirmed'}};
 const x=cap.capacityFromAnswers(a);assert.equal(x.minutesPerWeek,360);assert.equal(x.adminMinutesPerWeek,120);
 const capped=cap.capFinanceLines([{name:'Restring',units:12,revenue:540},{name:'Setup',units:12,revenue:1620}],x,[30,150]);assert.equal(capped.deliveredUnits,16);assert.equal(capped.usedMinutes,1440);
});
