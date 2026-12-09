import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {buildServiceContract} from './service_contract.mjs';
import {financeContext,normalizeFinanceOutput} from './finance_ai.mjs';
import {approvedFinanceServices} from './finance_stream_lock.mjs';
import {serviceEstimatePrompt} from './finance_service_estimates.mjs';
import {compareStage} from './comparative_ai.mjs';
import {fingerprintInput} from './ai_loop_guard.mjs';
let count=0;
const test=async(label,fn)=>{await fn();console.log('PASS',++count,label);};
// Synthetic fixtures: the logs contain the malformed label but not Missoula's full answers.
const variants=[
 'Services: Tip replacement (45 USD, 30 minutes hands-on), Guide replacement (95 USD, 90 minutes hands-on).',
 'A: Tip replacement, 45 USD and 30 minutes hands-on. B: Guide replacement, 95 USD and 90 minutes hands-on.',
 'A: Tip replacement, 45 USD, 30 minutes hands-on; B: Guide replacement, 95 USD, 90 minutes hands-on',
 'Services: Tip replacement at 45 USD with 30 minutes hands-on and Guide replacement at 95 USD with 90 minutes hands-on.'
];
const expected=[['Tip replacement',45,30],['Guide replacement',95,90]];
const tup=rows=>rows.map(x=>[x.name,x.price,x.serviceMinutes]);
const input=value=>({language:'en',project:{currency:'USD',answers:{first_offer:{value,informationStatus:'confirmed'}},questionTexts:{first_offer:'Which services and prices are you offering?'}},product:{approved:true,draft:{name:'Rod repair workshop'},approvedServiceCatalog:[{name:'Tip replacement'},{name:'30 minutes hands-on'}]},model:{selected:'solo',sections:{},budget:'Known',team:'Solo'},brand:{approved:true,name:'Workshop'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}});
for(const v of variants)await test('Repair duration fragment from explicit price and time evidence',()=>assert.deepEqual(tup(buildServiceContract(input(v)).services),expected));
await test('Missing evidence blocks malformed catalog rather than inventing a service',()=>assert.throws(()=>buildServiceContract(input('Services: Tip replacement, Guide replacement.')),/FINANCE_SERVICE_CATALOG_CORRUPT/));
await test('Saved answers override stale request answers during finance context construction',()=>{const x=input('Services: Tip replacement, Guide replacement.');const saved={answers:input(variants[0]).project.answers};assert.deepEqual(tup(approvedFinanceServices(financeContext(x,saved))),expected);});
await test('Duration-only identities rejected even in direct finance context',()=>assert.throws(()=>approvedFinanceServices({product:{approvedServiceCatalog:[{name:'Tip replacement'},{name:'30 minutes hands-on'}]}}),/Invalid approved service identity/));
await test('Unknown price explicitly required; confirmed price remains locked',()=>{assert.match(serviceEstimatePrompt({id:'SVC-002',name:'Guide replacement',price:null}, {currency:'USD'},{}),/REQUIRED: include a numeric price/);assert.match(serviceEstimatePrompt({id:'SVC-002',name:'Guide replacement',price:95}, {currency:'USD'},{}),/Confirmed price is locked/);});
await test('Finance and Marketing hotfix epochs differ from legacy; unrelated stages remain unchanged',()=>{const old=route=>crypto.createHash('sha256').update(`${route}\0${1}\0{}`).digest('hex');assert.notEqual(fingerprintInput({route:'/api/finance/generate',revision:1,body:'{}'}),old('/api/finance/generate'));assert.notEqual(fingerprintInput({route:'/api/marketing/generate',revision:1,body:'{}'}),old('/api/marketing/generate'));assert.equal(fingerprintInput({route:'/api/market/analyze',revision:1,body:'{}'}),old('/api/market/analyze'));});
const base=()=>({currency:'USD',startup:[{name:'Opening tools',amount:1500},{name:'Workshop materials',amount:400},{name:'Local launch tasks',amount:200}],fixed:[{name:'Workshop rent',amount:300},{name:'Local marketing',amount:90},{name:'Basic utilities',amount:50}],price:195,unitCost:51,unit:'bundle',initialUnits:3,growth:.02,scenarioFactors:{pessimistic:{quantity:.7,growth:.7,description:'Conservative demand remains an estimate.'},realistic:{quantity:1,growth:1,description:'Base demand still needs confirmation.'},optimistic:{quantity:1.3,growth:1.1,description:'Optimistic demand requires validation.'}},assumptions:['Both services require different supplies and equipment.','Demand estimates require a customer pilot.','The workshop has not started trading.','Owner work is not included in fixed cash costs.'],checks:['Confirm equipment and materials costs.','Validate the initial monthly demand.','Check local regulatory requirements.','Measure the time for each service.'],rationale:'The base case assumes independent prices, duration, and demand for two different repair services; all estimates require real-world validation.',assetAdvice:'Verify which tools are owned before buying additional workshop equipment.'});
const econ=(id,cost,extra={})=>({serviceId:id,unit:'service',unitCost:cost,unitCostBreakdown:{purchase:cost,shipping:0,platformFees:0,packaging:0,other:0},initialUnits:3,growth:.02,...extra});
for(const success of [true,false])await test(success?'Missing price switches to Gemini once and reaches judge':'Both providers fail: no repeated full OpenRouter draft',async()=>{
 const ctx=financeContext({...input('Services: Tip replacement, Guide replacement.'),product:{approved:true,draft:{name:'Rod repair workshop'},approvedServiceCatalog:[{name:'Tip replacement',price:45,serviceMinutes:30},{name:'Guide replacement',price:null,serviceMinutes:90}]}});
 const calls={router:0,routerService:0,geminiService:0,judge:0};
 const router=async(_url,opts)=>{calls.router++;const prompt=JSON.parse(opts.body).messages[1].content;const single=prompt.includes('STAGE 07 / SINGLE APPROVED REVENUE SERVICE');if(single)calls.routerService++;const response=single?{estimate:econ('SVC-002',15)}:{...base(),streams:[{...econ('SVC-001',5),name:'Tip replacement'}]};return {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:JSON.stringify(response)}}]})};};
 const gemini=async(_url,opts)=>{const prompt=JSON.parse(opts.body).contents[0].parts[0].text;const single=prompt.includes('STAGE 07 / SINGLE APPROVED REVENUE SERVICE');if(single)calls.geminiService++;const raw=single?JSON.stringify({estimate:econ('SVC-002',15,success?{price:95}:{})}):'{"streams":[';return {ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:raw}]}}]})};};
 const run=()=>compareStage({stage:'finance',context:ctx,apiKey:'fixture',primaryModel:'gemini-test',openRouterKey:'fixture',openRouterModel:'fake-openrouter',reserve:()=>true,fetchFn:gemini,openRouterFetchFn:router,judgeOverride:async()=>{calls.judge++;return {winner:'A',decision:'accept',critical:false,reason:'Validated separate services.',corrections:[]};}});
 if(success){const out=await run();assert.deepEqual(tup(out.report.base.streams),expected);assert.equal(calls.judge,1);}else{await assert.rejects(run(),/FINANCE_SERVICE_ESTIMATE_INCOMPLETE/);assert.equal(calls.judge,0);}
 assert.equal(calls.router,2);assert.equal(calls.routerService,1);assert.equal(calls.geminiService,1);
});
console.log('MISSOULA FINANCE HOTFIX:',count,'passed');
