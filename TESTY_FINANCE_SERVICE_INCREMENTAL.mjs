import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {financeContext,normalizeFinanceOutput} from './finance_ai.mjs';
import {collectSeparateFinanceEstimates,validateServiceEstimate,rawFinanceInputsFromReport} from './finance_service_estimates.mjs';
import {compareStage} from './comparative_ai.mjs';
let tests=0;async function test(label,fn){await fn();console.log('PASS',++tests,label);}
const input={language:'en',project:{currency:'USD',answers:{first_offer:{informationStatus:'confirmed',value:'Services: Brass polishing (55 USD, 45 min), Wood refinishing (140 USD, 150 min)'}}},product:{approved:true,draft:{name:'Restoration workshop',description:'Original customer offer'}},model:{selected:'solo',sections:{},budget:'Known',team:'Solo'},brand:{approved:true,name:'Providence workshop'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}};
const ctx=financeContext(input);ctx.language='en';
const base=()=>({currency:'USD',startup:[{name:'Opening tools',amount:1500},{name:'Workshop materials',amount:400},{name:'Local launch tasks',amount:200}],fixed:[{name:'Workshop rent',amount:300},{name:'Local marketing',amount:90},{name:'Basic utilities',amount:50}],price:195,unitCost:51,unit:'bundle',initialUnits:3,growth:.02,scenarioFactors:{pessimistic:{quantity:.7,growth:.7,description:'Conservative demand remains an estimate.'},realistic:{quantity:1,growth:1,description:'Base demand still needs confirmation.'},optimistic:{quantity:1.3,growth:1.1,description:'Optimistic demand requires validation.'}},assumptions:['Both services require different supplies and equipment.','Demand estimates require a customer pilot.','The workshop has not started trading.','Owner work is not included in fixed cash costs.'],checks:['Confirm equipment and materials costs.','Validate the initial monthly demand.','Check local regulatory requirements.','Measure the time for each service.'],rationale:'The base case assumes independent prices, duration, and demand for two different repair services; all estimates require real-world validation.',assetAdvice:'Verify which tools are owned before buying additional workshop equipment.'});
const econ=(id,cost,extra={})=>({serviceId:id,unit:'service',unitCost:cost,unitCostBreakdown:{purchase:cost,shipping:0,platformFees:0,packaging:0,other:0},initialUnits:3,growth:.02,...extra});
const brass=econ('SVC-001',11),wood=econ('SVC-002',40);
function rows(doc){return normalizeFinanceOutput(doc,ctx).base.streams;}
await test('Providence: one good service survives while bad brass estimate is repaired alone',async()=>{
 let calls=[];const cache=new Map();
 const result=await collectSeparateFinanceEstimates({draft:{...base(),streams:[{name:'Brass polishing',unit:'service',price:55,unitCost:11,initialUnits:3,growth:.02}, {...wood,name:'Wood refinishing',price:999,serviceMinutes:999}]},context:ctx,cache,ask:async({service})=>{calls.push(service.id);return{estimate:brass};}});
 assert.deepEqual(calls,['SVC-001']);assert.deepEqual(rows(result).map(x=>[x.name,x.price,x.serviceMinutes,x.unitCost]),[['Brass polishing',55,45,11],['Wood refinishing',140,150,40]]);
 assert.equal(cache.size,2);
 const second=await collectSeparateFinanceEstimates({draft:{...base(),streams:[{name:'Brass polishing and wood refinishing',price:195,unitCost:51}]},context:ctx,cache,ask:async()=>{throw Error('Should not be called for already approved estimates');}});
 assert.equal(rows(second).length,2);
});
await test('Invalid JSON for missing service causes targeted retry without losing good service',async()=>{
 let count=0;
 const result=await collectSeparateFinanceEstimates({draft:{...base(),streams:[{...wood,name:'Wood refinishing'}]},context:ctx,ask:async({service,attempt})=>{
  assert.equal(service.id,'SVC-001');count++;
  if(attempt===0)throw Error('Invalid JSON from OpenRouter');
  return {estimate:brass};
 }});
 assert.equal(count,2);assert.deepEqual(rows(result).map(x=>x.unitCost),[11,40]);
});
await test('Unrecoverable estimate blocks calculator and preserves valid cache',async()=>{
 const cache=new Map();let calls=[];
 await assert.rejects(collectSeparateFinanceEstimates({draft:{...base(),streams:[{...wood,name:'Wood refinishing'}]},context:ctx,cache,ask:async({service,attempt})=>{
  calls.push([service.id,attempt]);return{estimate:econ(service.id,9999)};
 }}),/FINANCE_SERVICE_ESTIMATE_INCOMPLETE: SVC-001/);
 assert.deepEqual(calls,[['SVC-001',0],['SVC-001',1]]);
 assert.equal(cache.has('SVC-002'),true);assert.equal(cache.has('SVC-001'),false);
});
await test('Safety: ambiguous names, combined services and currency mismatch cannot seed cache',async()=>{
 const bad={...econ('SVC-001',11),name:'Brass polishing and wood refinishing'};
 const cache=new Map();let called=0;
 const doc=await collectSeparateFinanceEstimates({draft:{...base(),streams:[bad,{...wood,name:'Wood refinishing'}]},context:ctx,cache,ask:async({service})=>{called++;return{estimate:brass};}});
 assert.equal(called,1);assert.equal(rows(doc).length,2);
 assert.throws(()=>validateServiceEstimate({...brass,currency:'GBP'},{id:'SVC-001',name:'Brass polishing',price:55,serviceMinutes:45},'USD'),/CURRENCY_MISMATCH/);
});
await test('Missing unit cost breakdown does not become an invented zero-cost or sum',async()=>{
 assert.throws(()=>validateServiceEstimate({...brass,unitCostBreakdown:undefined},{id:'SVC-001',name:'Brass polishing',price:55,serviceMinutes:45},'USD'),/COST_BREAKDOWN_MISSING/);
 assert.throws(()=>validateServiceEstimate({...brass,unitCostBreakdown:{purchase:10,other:10}},{id:'SVC-001',name:'Brass polishing',price:55,serviceMinutes:45},'USD'),/add up/);
});
await test('Rehydrate original calculator inputs for a semantic producer revision, not derived cashflow',async()=>{
 const doc=await collectSeparateFinanceEstimates({draft:{...base(),streams:[{...brass,name:'Brass polishing'},{...wood,name:'Wood refinishing'}]},context:ctx,ask:async()=>{throw Error('Valid rows should not be requested again');}});
 const report=normalizeFinanceOutput(doc,ctx);const raw=rawFinanceInputsFromReport(report,ctx);
 assert.deepEqual(raw.streams.map(x=>[x.name,x.price,x.serviceMinutes]),[['Brass polishing',55,45],['Wood refinishing',140,150]]);
 assert.equal(raw.currency,'USD');assert.equal(Object.hasOwn(raw,'scenarios'),false);
});
await test('Integrated: Gemini invalid JSON, OpenRouter good wood/bad brass, one targeted repair, judge acceptance',async()=>{
 let gemini=0,router=0,judge=0;
 const aJson='{"currency":"USD","streams":[';
 const fakeGemini=async()=>{gemini++;return {ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:aJson}]}}]})};};
 const fakeRouter=async(_url,opts)=>{
  router++;
  const prompt=JSON.parse(opts.body).messages[1].content;
  const answer=prompt.includes('STAGE 07 / SINGLE APPROVED REVENUE SERVICE')?{estimate:brass}:{...base(),streams:[{name:'Brass polishing',unit:'service',unitCost:22,initialUnits:3,growth:.02}, {...wood,name:'Wood refinishing'}]};
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:JSON.stringify(answer)}}]})};
 };
 const result=await compareStage({stage:'finance',context:ctx,apiKey:'fixture',primaryModel:'gemini-3-flash-preview',openRouterKey:'fixture',openRouterModel:'fake-openrouter',reserve:()=>true,fetchFn:fakeGemini,openRouterFetchFn:fakeRouter,judgeOverride:async()=>{judge++;return {winner:'A',decision:'accept',critical:false,reason:'Services preserved with independent economics.',corrections:[]};}});
 assert.equal(gemini,2);assert.equal(router,2);assert.equal(judge,1);
 assert.equal(result.review.judgeVerified,true);
 assert.deepEqual(result.report.base.streams.map(x=>[x.name,x.price,x.serviceMinutes,x.unitCost]),[['Brass polishing',55,45,11],['Wood refinishing',140,150,40]]);
});
await test('Full producer revision changes challenged brass economics, not wood or unrelated costs',async()=>{
 let gemini=0,router=0,judge=0;
 const fakeGemini=async()=>{gemini++;return {ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"streams":['}]}}]})};};
 const asked=[];
 const fakeRouter=async(_url,options)=>{
  router++;
  const prompt=JSON.parse(options.body).messages[1].content;
  const match=prompt.match(/Exact approved service: (\{[^\n]+\})/);
  const svc=match?JSON.parse(match[1]):null;
  let response;
  if(svc){asked.push(svc.id);response={estimate:econ(svc.id,svc.id==='SVC-001'?(asked.length===1?11:13):40)};}
  else {if(router>2){assert.match(prompt,/Previous draft/);assert.match(prompt,/Brass polishing materials cost/);}response={...base(),streams:[{name:'Brass polishing',unit:'service',unitCost:11,initialUnits:3,growth:.02},{...wood,name:'Wood refinishing'}]};}
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:JSON.stringify(response)}}]})};
 };
 const result=await compareStage({stage:'finance',context:ctx,apiKey:'fixture',primaryModel:'gemini',openRouterKey:'fixture',openRouterModel:'fake-openrouter',reserve:()=>true,fetchFn:fakeGemini,openRouterFetchFn:fakeRouter,judgeOverride:async()=>{
  judge++;return judge===1?{winner:'A',decision:'revise',critical:false,reason:'Revise the brass material cost.',corrections:[{path:'base.streams.0.unitCost',issue:'Brass polishing materials cost needs a refined estimate.',evidence:'Fixture'}]}:{winner:'A',decision:'accept',critical:false,reason:'Accepted.',corrections:[]};
 }});
 assert.equal(judge,2);assert.equal(router,4);assert.deepEqual(asked,['SVC-001','SVC-001']);
 assert.deepEqual(result.report.base.streams.map(x=>x.unitCost),[13,40]);
 assert.deepEqual(result.report.base.streams.map(x=>x.price),[55,140]);
 assert.deepEqual(result.report.base.streams.map(x=>x.serviceMinutes),[45,150]);
 assert.deepEqual(result.report.base.fixed,[["Workshop rent",300],["Local marketing",90],["Basic utilities",50]]);
 assert.equal(result.review.judgeVerified,true);
});
await test('Repaired model feeds actual browser calculator without combining service revenue or time',async()=>{
 const doc=await collectSeparateFinanceEstimates({draft:{...base(),streams:[{name:'Brass polishing and wood refinishing',unitCost:55}]},context:ctx,ask:async({service})=>({estimate:service.id==='SVC-001'?brass:wood})});
 const baseModel=normalizeFinanceOutput(doc,ctx).base;
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');const start=html.indexOf('function fpCompute(base,scenario,override=null){');assert.ok(start>0);
 let depth=0,quote=null,escaped=false,end=0;
 for(let i=html.indexOf('{',start);i<html.length;i++){
  const ch=html[i];if(quote){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch===quote)quote=null;continue;}
  if(ch==='"'||ch==="'"||ch==='`'){quote=ch;continue;}
  if(ch==='{')depth++;if(ch==='}'&&!--depth){end=i+1;break;}
 }
 assert.ok(end>start);
 const sandbox=vm.createContext({console,Math,Number,Array,Object,Intl,globalThis:null});sandbox.globalThis=sandbox;
 vm.runInContext(readFileSync(new URL('./capacity_engine.js',import.meta.url),'utf8'),sandbox);
 sandbox.data={operationalCapacity:{confirmed:true,status:'customer_confirmed',minutesPerMonth:450}};
 vm.runInContext('const data=globalThis.data;'+html.slice(start,end)+';globalThis.compute=fpCompute;',sandbox);
 const out=sandbox.compute(baseModel,'realistic',{quantity:1,growth:1}).monthly[0];
 const byName=Object.fromEntries(out.streams.map(x=>[x.name,x]));
 assert.equal(out.streams.length,2);
 assert.equal(out.revenue,byName['Brass polishing'].units*55+byName['Wood refinishing'].units*140);
 assert.equal(out.capacity.usedMinutes,byName['Brass polishing'].units*45+byName['Wood refinishing'].units*150);
 assert.ok(out.capacity.usedMinutes<=450);
});
console.log(`PASS all ${tests} incremental finance tests.`);
