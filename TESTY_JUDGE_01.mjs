/** DROP LAB v5.26.5 Judge Engine #01: deterministic safety/regression checks. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {auditFinanceSemantics,auditRealityFinancialClaims} from './finance_semantics.mjs';
import {currencyMismatches} from './currency_policy.mjs';
import {auditScenarioCapacity,auditLaunchOrder} from './final_quality.mjs';
import {scopedDeepContext,validateDeep} from './comparative_ai.mjs';
import {enforceStageIntegrity} from './integrity_engine.mjs';
import {conditionaliseMarketingClaims} from './independent_review.mjs';
import {createReportHTML} from './report_print.mjs';

let n=0; const check=(name,fn)=>{fn();console.log('PASS',++n,name);};
const ctx={};vm.runInNewContext(fs.readFileSync(new URL('./capacity_engine.js',import.meta.url),'utf8'),ctx);
const cap=ctx.DLCapacity;
const inputs=[{name:'Quick fix',units:8,revenue:800,variable:200,direct:180,warranty:20},{name:'Full rebuild',units:2,revenue:900,variable:300,direct:280,warranty:20}];
const limit={confirmed:true,staffHoursPerMonth:5};
check('actual stream mix and per-service minutes cap throughput',()=>{
 const result=cap.capFinanceLines(inputs,limit,[30,120]);
 assert.ok(result.limited);assert.ok(result.deliveredUnits>0);
 assert.ok(result.usedMinutes<=300);assert.equal(result.timeValidated,true);
 assert.equal(result.lines[0].revenue,100*result.lines[0].units);
 assert.equal(result.lines[1].revenue,450*result.lines[1].units);
 assert.ok(result.lines[1].units<=2);
});
check('do not fabricate staff-hour cap if a service duration is unknown',()=>{
 const x=cap.capFinanceLines(inputs,limit,[30,null]);
 assert.equal(x.timeValidated,false);assert.equal(x.unknownServiceTimes,true);
 assert.equal(x.deliveredUnits,10);
});
check('enforce explicit customer unit and service-stream ceilings',()=>{
 const x=cap.capFinanceLines(inputs,{confirmed:true,unitsPerMonth:5,streamLimits:{'Full rebuild':1}},[30,120]);
 assert.ok(x.deliveredUnits<=5);assert.ok(x.lines[1].units<=1);
});
const monthly=Array.from({length:12},(_,i)=>({month:i+1,units:i===0?0:1,revenue:i===0?0:100,variable:i===0?0:30,fixed:50,operating:i===0?-50:20,cashVariable:i===0?0:25,cashFlow:i===0?-50:25,cumulative:-100-50+(i>0?i*25:0)}));
const scenario={monthly,revenue:1100,operating:170,cashFlow:225,cumulative:125};
const plan={currency:'USD',base:{startup:[['Starting',100]],fixed:[['Rent',50]],monthsBeforeFirstSale:1},scenarios:{realistic:structuredClone(scenario),pessimistic:structuredClone(scenario),optimistic:structuredClone(scenario)}};
check('financial terminology gate checks operating vs revenue vs cash',()=>{
 assert.deepEqual(auditFinanceSemantics(plan),[]);
 const bad=structuredClone(plan);bad.scenarios.realistic.monthly[1].operating=999;
 assert.ok(auditFinanceSemantics(bad).some(e=>e.code==='FINANCE_OPERATING_NOT_REVENUE_MINUS_COSTS'));
});
check('Reality Check rejects mislabelled yearly financial measures',()=>{
 const report={headline:'Annual revenue $170',summary:'Validate estimate.',findings:[]};
 assert.ok(auditRealityFinancialClaims(report,plan).some(e=>e.code==='REALITY_MISLABELLED_FINANCIAL_METRIC'));
 assert.throws(()=>scopedDeepContext('optimization',{finance:plan,reality:report}),/Reality Check finance validation/);
 assert.throws(()=>enforceStageIntegrity('reality',report,{finance:plan}),/Reality Check finance validation/);
});
check('correct annual revenue is not mislabelled',()=>{
 const report={headline:'Annual revenue $1,100',summary:'Unverified estimate.',findings:[]};
 assert.equal(auditRealityFinancialClaims(report,plan).length,0);
});
check('project currency blocks foreign amounts throughout generated prose',()=>{
 const report={description:'Starting from £500 GBP',nested:[{note:'Pay $600 USD'}]};
 assert.ok(currencyMismatches(report,'USD').some(e=>e.currency==='GBP'));
 assert.equal(currencyMismatches({caption:'Only $600 USD'},'USD').length,0);
 assert.throws(()=>enforceStageIntegrity('marketing',{headline:'Pay £500 GBP'},{currency:'USD'}),/B016/);
});
check('future marketing claims are explicitly conditional',()=>{
 const input={slots:[{caption:'We are open now! Book your appointment now.',headline:'We have partnered with an agency'}],campaigns:[{copy:'Now accepting orders today'}]};
 const after=conditionaliseMarketingClaims(input,{language:'en'});
 assert.match(after.slots[0].caption,/Conditional draft/);
 assert.match(after.slots[0].headline,/Conditional draft/);
 assert.match(after.campaigns[0].copy,/Conditional draft/);
 const safe=conditionaliseMarketingClaims({slots:[{caption:'If confirmed, we are open now.'}]},{language:'en'});
 assert.doesNotMatch(safe.slots[0].caption,/Conditional draft/);
});
check('first action must begin with a concrete task, even if it is lengthy',()=>{
 const draft={headline:'An operational launch guide',summary:'A plan for cautious launch testing.',steps:Array.from({length:6},(_,i)=>({title:`Unique activity ${i} that moves towards launch`,how:`Complete detailed operational work specific to step ${i} with a deliverable.`,result:`Unique written evidence and materials prepared for step ${i}.`,dependsOn:'No prerequisites'})),firstAction:'Your future looks brighter when your brand changes the world through trust, quality and passion.',checkpoints:Array.from({length:3},(_,i)=>`Check progress and evidence for independent checkpoint ${i}.`)};
 assert.throws(()=>validateDeep('guide',draft,'en'),/firstAction/);
});
check('report EN translates owned closed options and content type only',()=>{
 const project={meta:{name:'Photographic archive',language:'en'},language:'en',idea:{questions:[{id:'idea_business_type',prompt:'Wybierz typ'},{id:'idea_maturity',prompt:'Zaawansowanie'}],answers:{idea_business_type:{value:'Internetowa',informationStatus:'confirmed'},idea_maturity:{value:'Mam tylko ogólny pomysł',informationStatus:'confirmed'},existing_resources:{value:'No owned vehicle or premises.',informationStatus:'confirmed'}}},marketing:{plan:{slots:[{day:1,time:'10:00',channel:'Instagram',contentType:'Reel / krótkie wideo',topic:'An original launch concept'}]}},finance:{plan:{currency:'USD',base:{fixed:[],startup:[]},scenarios:{}}}};
 const html=createReportHTML(project);
 assert.ok(html.includes('I only have a broad idea'));assert.ok(html.includes('Reel / short video'));
 assert.ok(html.includes('Declared resources and ownership'));
 assert.ok(!html.includes('Mam tylko ogólny pomysł'));
 assert.ok(!html.includes('Reel / krótkie wideo'));
 assert.ok(!html.includes('Your future looks brighter'));
});
check('unconfirmed first sale remains explicitly flagged',()=>{
 const x=auditLaunchOrder({businessLaunch:{plan:{weeks:[{week:1,dependency:'No prerequisites'}],firstSaleWeek:null}}});
 assert.ok(x.some(v=>v.code==='B_launch_first_sale_unconfirmed'));
});
check('capacity review catches overwork on every scenario',()=>{
 const x={financialPlanning:{plan:{base:{streams:[{name:'Quick fix',serviceMinutes:30},{name:'Full rebuild',serviceMinutes:120}],confirmedCapacity:limit},scenarios:{realistic:{monthly:[{month:1,units:10,streams:[{name:'Quick fix',units:8},{name:'Full rebuild',units:2}]}]}}}}};
 assert.ok(auditScenarioCapacity(x).some(v=>v.code==='B_capacity_hours_exceeded'));
});
check('launch first-sale week recalculates all financial scenarios before Reality Check',()=>{
 const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
 const fpSource=html.slice(html.indexOf('function fpCompute('),html.indexOf('function fpBuildDemo('));
 const launchSource=html.slice(html.indexOf('function fpSyncLaunchSaleWeek('),html.indexOf('function blMakeAIPlan('));
 assert.ok(fpSource.length>1000&&launchSource.length>500);
 const financial={plan:{currency:'USD',base:{startup:[['setup',100]],fixed:[['rent',20]],price:100,unitCost:30,initialUnits:5,growth:0,monthsBeforeFirstSale:0,confirmedCapacity:{confirmed:true,staffHoursPerMonth:10},serviceMinutes:60},scenarioFactors:{pessimistic:{quantity:.5,growth:1},realistic:{quantity:1,growth:1},optimistic:{quantity:1.5,growth:1}},scenarios:{},checks:[]}};
 const sandbox={DLCapacity:cap,data:{financialPlanning:financial,answers:{}},getFinance:()=>financial,getModel:()=>({}),fpScenarios:financial.plan.scenarioFactors,getAnswer:()=>'',budgetParts:()=>({amount:2000,mode:'known'}),projectCurrency:()=> 'USD',projectLanguage:()=> 'en'};
 vm.runInNewContext(fpSource+launchSource,sandbox);
 assert.equal(sandbox.fpSyncLaunchSaleWeek({firstSaleWeek:9}),true);
 assert.equal(financial.plan.base.monthsBeforeFirstSale,2);
 for(const val of Object.values(financial.plan.scenarios)){
  assert.equal(val.monthly[0].revenue,0);assert.equal(val.monthly[1].revenue,0);
  assert.ok(val.monthly[2].revenue>0);
 }
 assert.equal(financial.plan.salesTiming.firstSaleMonth,3);
});
console.log(`PASS all ${n} Judge Engine #01 regression tests.`);
