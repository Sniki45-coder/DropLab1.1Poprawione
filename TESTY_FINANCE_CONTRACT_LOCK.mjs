import assert from 'node:assert/strict';
import {approvedFinanceServices,lockApprovedFinanceStreams,applyLockedFinanceEstimates,financeEstimatesRepairPrompt} from './finance_stream_lock.mjs';
import {normalizeFinanceOutput,queryFinanceGemini,financeContext} from './finance_ai.mjs';
import {compareStage} from './comparative_ai.mjs';
let count=0;
const check=async(label,fn)=>{await fn();console.log('PASS',++count,label)};
const input={language:'en',project:{currency:'USD',answers:{first_offer:{informationStatus:'confirmed',value:'Services: Brass polishing (55 USD, 45 min), Wood refinishing (140 USD, 150 min)'}}},product:{approved:true,draft:{name:'Restoration workshop',description:'Original customer offer'}},model:{selected:'solo',sections:{},budget:'Known',team:'Solo'},brand:{approved:true,name:'Providence workshop'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}};
const ctx=financeContext(input);ctx.language='en';
const econ=(id,cost,price,time)=>({serviceId:id,unit:'service',unitCost:cost,unitCostBreakdown:{purchase:cost,shipping:0,platformFees:0,packaging:0,other:0},initialUnits:3,growth:.02,price,serviceMinutes:time});
const est=[econ('SVC-001',11,999,999),econ('SVC-002',40,999,999)];
const fixture=()=>({currency:'USD',startup:[{name:'Opening tools',amount:1500},{name:'Workshop materials',amount:400},{name:'Local launch tasks',amount:200}],fixed:[{name:'Workshop rent',amount:300},{name:'Local marketing',amount:90},{name:'Basic utilities',amount:50}],price:195,unitCost:51,unit:'bundle',initialUnits:3,growth:.02,scenarioFactors:{pessimistic:{quantity:.7,growth:.7,description:'Conservative demand remains an estimate.'},realistic:{quantity:1,growth:1,description:'Base demand still needs confirmation.'},optimistic:{quantity:1.3,growth:1.1,description:'Optimistic demand requires validation.'}},assumptions:['Both services require different supplies and equipment.','Demand estimates require a customer pilot.','The workshop has not started trading.','Owner work is not included in fixed cash costs.'],checks:['Confirm equipment and materials costs.','Validate the initial monthly demand.','Check local regulatory requirements.','Measure the time for each service.'],rationale:'The base case assumes independent prices, duration, and demand for two different repair services; all estimates require real-world validation.',assetAdvice:'Verify which tools are owned before buying additional workshop equipment.'});
await check('Client contract keeps independent confirmed price/time and stable IDs',()=>{
 assert.deepEqual(approvedFinanceServices(ctx).map(x=>[x.id,x.name,x.price,x.serviceMinutes]),[['SVC-001','Brass polishing',55,45],['SVC-002','Wood refinishing',140,150]]);
});
await check('AI attempts to overwrite confirmed 999 USD/999 minutes are ignored',()=>{
 const doc=lockApprovedFinanceStreams({...fixture(),estimates:est},ctx);
 assert.deepEqual(doc.streams.map(x=>[x.name,x.price,x.serviceMinutes,x.unitCost]),[['Brass polishing',55,45,11],['Wood refinishing',140,150,40]]);
 assert.deepEqual(normalizeFinanceOutput(doc,ctx).base.streams.map(x=>[x.price,x.serviceMinutes]),[[55,45],[140,150]]);
});
await check('Reversed estimate order is keyed by ID not array position',()=>{
 const draft=lockApprovedFinanceStreams({...fixture(),estimates:est.toReversed()},ctx);
 assert.deepEqual(draft.streams.map(x=>x.unitCost),[11,40]);
});
await check('Merged economics without independent assumptions fails closed',()=>{
 const merged={...fixture(),streams:[{name:'Brass polishing and wood refinishing',price:195,serviceMinutes:195,unitCost:51,initialUnits:4,growth:.02}]};
 assert.throws(()=>normalizeFinanceOutput(merged,ctx),/FINANCE_CONTRACT_MISSING_ESTIMATES/);
 assert.throws(()=>lockApprovedFinanceStreams({...fixture(),estimates:[est[0]]},ctx),/MISSING_ESTIMATES/);
});
await check('Duplicate IDs, unknown IDs, and ambiguous names are rejected',()=>{
 assert.throws(()=>lockApprovedFinanceStreams({...fixture(),estimates:[est[0],{...est[1],serviceId:'SVC-001'}]},ctx),/AMBIGUOUS_ESTIMATE/);
 assert.throws(()=>lockApprovedFinanceStreams({...fixture(),estimates:[est[0],{...est[1],serviceId:'SVC-999'}]},ctx),/AMBIGUOUS_ESTIMATE/);
 assert.throws(()=>lockApprovedFinanceStreams({...fixture(),streams:[{...est[0],serviceId:undefined,name:'Brass polishing and wood refinishing'}, {...est[1],serviceId:undefined,name:'Wood refinishing'}]},ctx),/AMBIGUOUS_ESTIMATE/);
});
await check('Corrected per-service economics cannot update startup or fixed expenses',()=>{
 const draft={...fixture(),streams:[{name:'merged',price:195,unitCost:51,initialUnits:5,growth:.02,serviceMinutes:195}]};
 const clean=applyLockedFinanceEstimates(draft,{estimates:est, startup:[{name:'hacked',amount:0}],fixed:[]},ctx);
 assert.deepEqual(clean.startup,draft.startup);assert.deepEqual(clean.fixed,draft.fixed);
 assert.deepEqual(clean.streams.map(x=>x.price),[55,140]);
 assert.equal(normalizeFinanceOutput(clean,ctx).base.streams.length,2);
});
await check('Repair prompt requests independent keyed economics only',()=>{
 const prompt=financeEstimatesRepairPrompt({streams:[{name:'combined'}]},ctx,'Merged');
 assert.match(prompt,/SVC-001/);assert.match(prompt,/SVC-002/);assert.match(prompt,/EXACTLY ONE/);
});
await check('Gemini MAX_TOKENS rejected before parser or JSON formatting retry',async()=>{
 let calls=0,payload;
 const fake=async(_url,opts)=>{calls++;payload=JSON.parse(opts.body);return{ok:true,status:200,json:async()=>({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'{"streams":['}]}}]})};};
 await assert.rejects(queryFinanceGemini(ctx,{apiKey:'fixture',fetchFn:fake,reserveExtra:()=>true}),/GEMINI_FINANCE_MAX_TOKENS/);
 assert.equal(calls,1);assert.ok(payload.generationConfig.maxOutputTokens>=16000);
 assert.deepEqual(payload.generationConfig.thinkingConfig,{thinkingLevel:'low'});
});
await check('One-to-one validation refuses missing named stream even if another row is added',()=>{
 const rows=[{...est[0],serviceId:undefined,name:'Brass polishing'}, {...est[1],serviceId:undefined,name:'Unrelated service'}];
 assert.throws(()=>lockApprovedFinanceStreams({...fixture(),streams:rows},ctx),/AMBIGUOUS_ESTIMATE/);
});
await check('Judge revisions of promoted B candidate stay on OpenRouter, not Gemini',async()=>{
 let gemini=0,router=0,judge=0;
 const merged={...fixture(),streams:[{name:'Brass polishing and wood refinishing',unit:'service',price:195,serviceMinutes:195,unitCost:51,unitCostBreakdown:{purchase:51,shipping:0,platformFees:0,packaging:0,other:0},initialUnits:5,growth:.02}]};
 const full={...fixture(),streams:est};
 const revisedFull={...full,checks:[...full.checks.slice(0,1),'Validate demand independently for brass and wood services.',...full.checks.slice(2)]};
 const fakeGemini=async()=>{gemini++;return {ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"streams":['}]}}]})};};
 const fakeRouter=async(_url,opts)=>{
  router++;
  const request=JSON.parse(opts.body).messages[1].content;
  const serviceMatch=request.match(/Exact approved service: (\{[^\n]+\})/);
  const serviceId=serviceMatch?JSON.parse(serviceMatch[1]).id:null;
  const answer=serviceId?{estimate:est.find(x=>x.serviceId===serviceId)}:router===1?merged:router>=4?revisedFull:full;
  return{ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:JSON.stringify(answer)}}]})};
 };
 const final=await compareStage({stage:'finance',context:ctx,apiKey:'fixture',primaryModel:'gemini-3-flash-preview',openRouterKey:'fixture',openRouterModel:'fake-openrouter',reserve:()=>true,fetchFn:fakeGemini,openRouterFetchFn:fakeRouter,judgeOverride:async()=>{
  judge++;return judge===1?{winner:'A',decision:'revise',critical:false,reason:'Improve the language of the verification check.',corrections:[{path:'checks.0',issue:'Make verification steps explicit.',evidence:'Fixture'}]}:{winner:'A',decision:'accept',critical:false,reason:'Correctly separated per-service finances.',corrections:[]};
 }});
 assert.equal(router,4,'B should generate, separately repair two services, and revise using OpenRouter while preserving valid estimates');
 assert.equal(gemini,2,'Only initial invalid Gemini output and its bounded formatting retry are allowed');
 assert.equal(judge,2);
 assert.equal(final.report.base.streams.length,2);
 assert.deepEqual(final.report.base.streams.map(s=>s.price),[55,140]);
});
console.log(`PASS all ${count} finance contract locking tests.`);
