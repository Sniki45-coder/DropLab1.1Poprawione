import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {buildServiceContract} from './service_contract.mjs';
import {financeContext,normalizeFinanceOutput,queryFinanceGemini} from './finance_ai.mjs';
import {auditDistinctServices} from './prejudge_all_stages.mjs';
import {compareStage} from './comparative_ai.mjs';

let total=0;
async function test(label,fn){await fn();console.log('PASS',++total,label)}
const clientInput={language:'en',project:{currency:'USD',businessCountry:'US',answers:{first_offer:{value:'Services: Brass polishing (55 USD, 45 min), Wood refinishing (140 USD, 150 min)',informationStatus:'confirmed'}},questionTexts:{first_offer:'Which services and prices will you provide?'}},model:{selected:'solo',sections:{},budget:'Known',team:'Solo'},product:{approved:true,draft:{name:'Custom restoration workshop',description:'Brass polishing and wood refinishing'}},brand:{approved:true,name:'Providence workshop'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}};
const source=financeContext(clientInput);source.language='en';
const item=(name,price,time)=>({name,unit:'service',price,serviceMinutes:time,unitCost:price===55?11:35,unitCostBreakdown:price===55?{purchase:3,shipping:0,platformFees:0,packaging:2,other:6}:{purchase:14,shipping:0,platformFees:0,packaging:6,other:15},initialUnits:4,growth:0.03});
function fixture(streams){return {currency:'USD',startup:[{name:'Opening tools and equipment',amount:1500},{name:'Initial workshop materials',amount:500},{name:'Initial launch and permits',amount:250}],fixed:[{name:'Workshop overhead',amount:400},{name:'Local marketing and promotion',amount:80},{name:'Tools and subscriptions',amount:40}],price:1,unitCost:0,unit:'transactions',initialUnits:1,growth:0,streams,scenarioFactors:{pessimistic:{quantity:.7,growth:.7,description:'Conservative demand scenario based on estimates only.'},realistic:{quantity:1,growth:1,description:'Base demand scenario based on estimates only.'},optimistic:{quantity:1.3,growth:1.1,description:'Optimistic demand scenario based on estimates only.'}},assumptions:['Each service requires different materials and processing time.','Demand volumes remain tentative pending paid orders.','Workshop equipment requires safe setup and verification.','Owner work is not included as a salary in fixed costs.'],checks:['Confirm work capacity and service turnaround times.','Obtain written supplier quotations for equipment.','Validate the customer demand and price sensitivity.','Verify legal requirements in the declared jurisdiction.'],rationale:'The opening plan uses two distinct fee-per-service offers, with separate times and input costs. Estimates require confirmation.',assetAdvice:'Verify ownership and condition of tools before purchases.'}};
const ok=fixture([item('Brass polishing',55,45),item('Wood refinishing',140,150)]);
const merged=fixture([item('Brass polishing and wood refinishing',195,195)]);
await test('Canonical contract uses exact customer price and service times',()=>{
 assert.deepEqual(source.product.approvedServiceCatalog.map(({name,price,serviceMinutes})=>({name,price,serviceMinutes})),[{name:'Brass polishing',price:55,serviceMinutes:45},{name:'Wood refinishing',price:140,serviceMinutes:150}]);
});
await test('Two approved names alone, without numeric evidence, never acquire guessed prices',()=>{
 const c=buildServiceContract({project:{currency:'USD',answers:{}},product:{draft:{approvedRevenueTypes:['Studio restoration','Metal polishing']}}});
 assert.deepEqual(c.services.map(x=>x.price),[null,null]);
 assert.deepEqual(c.services.map(x=>x.serviceMinutes),[null,null]);
});
await test('Generic parser accepts itemized customer answers in both English and Polish',()=>{
 for(const a of ['Brass polishing — $55 — 45 min; Wood refinishing — $140 — 150 min', 'Usługi: polerowanie mosiądzu (55 USD, 45 min), renowacja drewna (140 USD, 150 min)']){
  const c=buildServiceContract({project:{currency:'USD',answers:{services:{value:a,informationStatus:'confirmed'}}}});
  assert.deepEqual(c.services.map(x=>[x.price,x.serviceMinutes]),[[55,45],[140,150]]);
 }
});
await test('No confirmed catalog from speculative customer notes',()=>{
 const c=buildServiceContract({project:{currency:'USD',answers:{first_offer:{value:'Brass polishing (55 USD, 45 min), Wood refinishing (140 USD, 150 min)',informationStatus:'preliminary'}}}});
 assert.equal(c.services.length,0);
});
await test('Reject merge before calculator, even when total amount is 195',()=>{
 assert.equal(auditDistinctServices(merged,source)[0].code,'SERVICE_STREAM_COUNT');
 assert.throws(()=>normalizeFinanceOutput(merged,source),/FINANCE_CONTRACT_MISSING_ESTIMATES/);
});
await test('Reject swapped prices / times instead of averaging them',()=>{
 const wrong=structuredClone(ok);wrong.streams[0].price=140;wrong.streams[1].price=55;
 assert.equal(auditDistinctServices(wrong,source)[0].code,'SERVICE_CONFIRMED_PRICE_CHANGED');
 assert.deepEqual(normalizeFinanceOutput(wrong,source).base.streams.map(s=>s.price),[55,140]);
 const timeWrong=structuredClone(ok);timeWrong.streams[0].serviceMinutes=150;
 assert.equal(auditDistinctServices(timeWrong,source)[0].code,'SERVICE_CONFIRMED_TIME_CHANGED');
 assert.deepEqual(normalizeFinanceOutput(timeWrong,source).base.streams.map(s=>s.serviceMinutes),[45,150]);
});
await test('Finance normalizer keeps two independent calculator streams',()=>{
 const report=normalizeFinanceOutput(ok,source);
 assert.deepEqual(report.base.streams.map(s=>({name:s.name,price:s.price,serviceMinutes:s.serviceMinutes,initialUnits:s.initialUnits})),[
  {name:'Brass polishing',price:55,serviceMinutes:45,initialUnits:4},
  {name:'Wood refinishing',price:140,serviceMinutes:150,initialUnits:4}]);
 assert.deepEqual(report.base.serviceContract.map(s=>[s.price,s.serviceMinutes]),[[55,45],[140,150]]);
});
await test('Real browser finance calculator keeps separate monthly revenues and hours',()=>{
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');const start=html.indexOf('function fpCompute(base,scenario,override=null){');assert.ok(start>0);
 let depth=0,quote=null,escaped=false,end=0;
 // Function body has no template literal with braces; brace matching is enough.
 for(let i=html.indexOf('{',start);i<html.length;i++){
  const ch=html[i];if(quote){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch===quote)quote=null;continue;}
  if(ch==='"'||ch==="'"||ch==='`'){quote=ch;continue;}
  if(ch==='{')depth++;if(ch==='}'&&!--depth){end=i+1;break;}
 }
 assert.ok(end>start);
 const ctx=vm.createContext({console,Math,Number,Array,Object,Intl,globalThis:null});ctx.globalThis=ctx;
 vm.runInContext(readFileSync(new URL('./capacity_engine.js',import.meta.url),'utf8'),ctx);
 ctx.data={operationalCapacity:{confirmed:true,status:'customer_confirmed',minutesPerMonth:450}};
 vm.runInContext('const data=globalThis.data;'+html.slice(start,end)+';globalThis.compute=fpCompute;',ctx);
 const base=normalizeFinanceOutput(ok,source).base;
 // Demand 4+4 services requires 4*45 + 4*150 = 780 minutes, so confirmed
 // monthly 450 minutes must cap the actual mix, not impose one average time.
 const result=ctx.compute(base,'realistic',{quantity:1,growth:1});const month=result.monthly[0];
 assert.equal(month.streams.length,2);
 const map=Object.fromEntries(month.streams.map(x=>[x.name,x]));
 assert.equal(month.revenue,map['Brass polishing'].units*55+map['Wood refinishing'].units*140);
 assert.equal(month.capacity.usedMinutes,map['Brass polishing'].units*45+map['Wood refinishing'].units*150);
 assert.ok(month.capacity.usedMinutes<=450);
 assert.equal(month.capacity.limited,true);
 assert.ok(month.streams.every(s=>s.units>=0));
});
await test('Gemini malformed JSON: bounded valid JSON reissue with full normalized streams',async()=>{
 let calls=0;
 const fake=async()=>{calls++;return{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:calls===1?'{"currency":"USD","streams":[':JSON.stringify(ok)}]}}],usageMetadata:{promptTokenCount:2,candidatesTokenCount:20}})}};
 const result=await queryFinanceGemini(source,{apiKey:'fixture',fetchFn:fake,reserveExtra:()=>true});
 assert.equal(calls,2);assert.equal(result.report.base.streams.length,2);
});
await test('A merged single stream is repairable even when optional legacy aggregate values are absent',()=>{
 const raw=structuredClone(merged);delete raw.price;delete raw.unitCost;delete raw.initialUnits;delete raw.growth;
 assert.throws(()=>normalizeFinanceOutput(raw,source),/FINANCE_CONTRACT_MISSING_ESTIMATES/);
 const amended=structuredClone(raw);amended.streams=structuredClone(ok.streams);
 assert.equal(normalizeFinanceOutput(amended,source).base.streams.length,2);
});
await test('OpenRouter merged stream: focused repair only and independent judge gets corrected plan',async()=>{
 let gemini=0,router=0,judge=0;
 const badGemini=async()=>{gemini++;return {ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'{"streams":['}]}}]})};};
 const routerFn=async(_url,options)=>{
  router++;
  const prompt=JSON.parse(options.body).messages[1].content;
  const match=prompt.match(/Exact approved service: (\{[^\n]+\})/);
  const service=match?JSON.parse(match[1]):null;
  const row=service?ok.streams.find(x=>x.name===service.name):null;
  const reply=service?{estimate:{...row,serviceId:service.id}}:merged;
  return{ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:JSON.stringify(reply)}}]})};
 };
 const result=await compareStage({stage:'finance',context:source,apiKey:'fixture',primaryModel:'gemini',secondaryModel:'openrouter',openRouterKey:'fixture',openRouterModel:'fake',reserve:()=>true,fetchFn:badGemini,openRouterFetchFn:routerFn,judgeOverride:async({prompt})=>{
  judge++;assert.match(prompt,/Brass polishing/);assert.match(prompt,/Wood refinishing/);
  return{winner:'A',decision:'accept',critical:false,reason:'Separate streams verified.',corrections:[]};
 }});
 assert.equal(router,3);assert.ok(gemini>=1);assert.equal(judge,1);
 assert.equal(result.report.base.streams.length,2);
});
console.log(`PASS all ${total} targeted stage-7 Providence tests.`);
