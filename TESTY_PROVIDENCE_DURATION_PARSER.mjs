import assert from 'node:assert/strict';
import {buildServiceContract} from './service_contract.mjs';
import {financeContext,normalizeFinanceOutput} from './finance_ai.mjs';
import {approvedFinanceServices} from './finance_stream_lock.mjs';
import {collectSeparateFinanceEstimates} from './finance_service_estimates.mjs';
import {compareStage} from './comparative_ai.mjs';

let total=0;
async function test(label,fn){await fn();++total;console.log('PASS',total,label);}
const cases=[
 'Services: Brass polishing (55 USD, 45 minutes each), Wood refinishing (140 USD, 150 minutes each)',
 'Services: Brass polishing ($55, 45 minutes each); Wood refinishing ($140, 150 minutes each)',
 'Services: Brass polishing $55, 45 minutes each; Wood refinishing $140, 150 minutes each',
 'Brass polishing - $55 - 45 minutes each; Wood refinishing - $140 - 150 minutes each',
 'Brass polishing (55 USD, 45 min), Wood refinishing (140 USD, 150 min)'
];
const expected=[['Brass polishing',55,45],['Wood refinishing',140,150]];
const project=text=>({currency:'USD',businessCountry:'US',answers:{first_offer:{value:text,informationStatus:'confirmed'}},questionTexts:{first_offer:'Which services and prices are you offering?'}});
const tuple=services=>services.map(({name,price,serviceMinutes})=>[name,price,serviceMinutes]);
for(const [i,value] of cases.entries())await test('Parse confirmed customer service-time expression '+(i+1),()=>{
 assert.deepEqual(tuple(buildServiceContract({project:project(value)}).services),expected);
});
await test('Do not convert a standalone time into a paid service',()=>{
 const result=buildServiceContract({project:project('Services: Brass polishing, 45 minutes each')});
 assert.ok(!result.services.some(x=>/45 minutes each/i.test(x.name)));
});
await test('Do not infer prices when a time is not explicitly bound to a sale',()=>{
 const result=buildServiceContract({project:project('Services: Brass polishing, Wood refinishing')});
 assert.ok(result.services.every(x=>x.price===null));
});
await test('Do not treat speculative notes as confirmed price/time',()=>{
 const p=project(cases[0]);p.answers.first_offer.informationStatus='preliminary';
 assert.deepEqual(buildServiceContract({project:p}).services,[]);
});
await test('An existing damaged Product catalogue is rehydrated from confirmed client answers',()=>{
 const legacy=[
  {name:'Brass polishing (55 USD',price:null,serviceMinutes:null},
  {name:'45 minutes each)',price:null,serviceMinutes:null},
  {name:'Wood refinishing (140 USD',price:null,serviceMinutes:null},
  {name:'150 minutes each)',price:null,serviceMinutes:null}
 ];
 assert.deepEqual(tuple(buildServiceContract({project:project(cases[0]),product:{approvedServiceCatalog:legacy}}).services),expected);
});
await test('An existing damaged Product catalogue without evidence cannot enter finance',()=>{
 assert.throws(()=>buildServiceContract({project:project('Services: Brass polishing, Wood refinishing'),product:{approvedServiceCatalog:[{name:'Brass polishing'},{name:'45 minutes each'}]}}),/FINANCE_SERVICE_CATALOG_CORRUPT/);
});
await test('An incompatible customer currency is still rejected',()=>{
 assert.throws(()=>buildServiceContract({project:project('Services: Brass polishing (55 GBP, 45 minutes each), Wood refinishing (140 GBP, 150 minutes each)')}),/conflicts with project USD/);
});
await test('Resumed finance stage uses two canonical identities with prices and durations',async()=>{
 const legacy=[{name:'Brass polishing (55 USD'},{name:'45 minutes each)'},{name:'Wood refinishing (140 USD'},{name:'150 minutes each)'}];
 const input={language:'en',project:project(cases[0]),model:{selected:'solo',sections:{},budget:'Known',team:'Solo'},product:{approved:true,draft:{name:'Providence restoration workshop',description:'Restoration services'},approvedServiceCatalog:legacy},brand:{approved:true,name:'Providence'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}};
 const context=financeContext(input);context.language='en';
 const services=approvedFinanceServices(context);
 assert.deepEqual(services.map(s=>[s.id,s.name,s.price,s.serviceMinutes]),[['SVC-001','Brass polishing',55,45],['SVC-002','Wood refinishing',140,150]]);
 const draft={currency:'USD',startup:[{name:'Workshop tools',amount:1500},{name:'Initial materials',amount:500},{name:'Launch permits and costs',amount:250}],fixed:[{name:'Workshop rent',amount:300},{name:'Local marketing',amount:90},{name:'Basic utilities',amount:50}],streams:[],scenarioFactors:{pessimistic:{quantity:.7,growth:.7,description:'Conservative demand scenario based on estimates only.'},realistic:{quantity:1,growth:1,description:'Base demand scenario based on estimates only.'},optimistic:{quantity:1.3,growth:1.1,description:'Optimistic demand scenario based on estimates only.'}},assumptions:['Each service requires separate materials and handling time.','Demand is an assumption pending first orders.','Tools and equipment need safety checks.','Owner work is excluded from paid fixed expenses.'],checks:['Verify demand through actual client inquiries.','Confirm variable costs with supplier quotes.','Check work capacity before offering bookings.','Verify legal requirements in the declared region.'],rationale:'Separate service estimates and costs are used for distinct types of work.',assetAdvice:'Verify that equipment is available before launch.'};
 const asked=[];
 const result=await collectSeparateFinanceEstimates({draft,context,ask:async({service})=>{
  asked.push(service.id);
  return {estimate:{serviceId:service.id,unit:'service',unitCost:service.price===55?11:35,unitCostBreakdown:service.price===55?{purchase:3,shipping:0,platformFees:0,packaging:2,other:6}:{purchase:14,shipping:0,platformFees:0,packaging:6,other:15},initialUnits:4,growth:0.03}};
 }});
 assert.deepEqual(asked,['SVC-001','SVC-002']);
 assert.deepEqual(tuple(result.streams),expected);
 const normalized=normalizeFinanceOutput(result,context);
 assert.deepEqual(tuple(normalized.base.streams),expected);
});
await test('End to end: old damaged service labels + broken Gemini + merged OpenRouter reaches judge with two correct services',async()=>{
 const damaged=[{name:'Brass polishing (55 USD'},{name:'45 minutes each)'},{name:'Wood refinishing (140 USD'},{name:'150 minutes each)'}];
 const input={language:'en',project:project(cases[0]),model:{selected:'solo',sections:{},budget:'Known',team:'Solo'},product:{approved:true,draft:{name:'Providence restoration workshop',description:'Brass polishing and wood refinishing'},approvedServiceCatalog:damaged},brand:{approved:true,name:'Providence'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}};
 const context=financeContext(input);context.language='en';
 const original={currency:'USD',startup:[{name:'Workshop tools',amount:1500},{name:'Initial materials',amount:500},{name:'Launch permits and costs',amount:250}],fixed:[{name:'Workshop rent',amount:300},{name:'Local marketing',amount:90},{name:'Basic utilities',amount:50}],streams:[{name:'Brass polishing and wood refinishing',unitCost:50}],scenarioFactors:{pessimistic:{quantity:.7,growth:.7,description:'Conservative demand scenario based on estimates only.'},realistic:{quantity:1,growth:1,description:'Base demand scenario based on estimates only.'},optimistic:{quantity:1.3,growth:1.1,description:'Optimistic demand scenario based on estimates only.'}},assumptions:['Each service requires separate materials and handling time.','Demand is an assumption pending first orders.','Tools and equipment need safety checks.','Owner work is excluded from paid fixed expenses.'],checks:['Verify demand through actual client inquiries.','Confirm variable costs with supplier quotes.','Check work capacity before offering bookings.','Verify legal requirements in the declared region.'],rationale:'Separate service estimates and costs are used for distinct types of work.',assetAdvice:'Verify that equipment is available before launch.'};
 let gemini=0,router=0,judge=0;
 const fakeGemini=async()=>{gemini++;return {ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"streams":['}]}}]})};};
 const fakeRouter=async(_url,options)=>{
  router++;
  const prompt=JSON.parse(options.body).messages[1].content;
  let answer=original;
  if(prompt.includes('STAGE 07 / SINGLE APPROVED REVENUE SERVICE')){
   const match=prompt.match(/Exact approved service: (\{[^\n]+\})/);
   const service=JSON.parse(match[1]);
   answer={estimate:{serviceId:service.id,unit:'service',unitCost:service.price===55?11:35,unitCostBreakdown:service.price===55?{purchase:3,shipping:0,platformFees:0,packaging:2,other:6}:{purchase:14,shipping:0,platformFees:0,packaging:6,other:15},initialUnits:4,growth:0.03}};
  }
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:JSON.stringify(answer)}}]})};
 };
 const result=await compareStage({stage:'finance',context,apiKey:'fixture',primaryModel:'gemini-test',openRouterKey:'fixture',openRouterModel:'fake-openrouter',reserve:()=>true,fetchFn:fakeGemini,openRouterFetchFn:fakeRouter,judgeOverride:async()=>{judge++;return {winner:'A',decision:'accept',critical:false,reason:'Services remain distinct with customer-confirmed pricing and duration.',corrections:[]};}});
 assert.deepEqual(tuple(result.report.base.streams),expected);
 assert.equal(result.review.judgeVerified,true);
 assert.ok(router>=3);
 assert.equal(judge,1);
 assert.ok(gemini>=1);
});
console.log('PROVIDENCE DURATION PARSER TESTS:',total,'passed');
