import assert from 'node:assert/strict';
import {STAGES,auditDistinctServices,auditStagePrejudge,assertStagePrejudgeClear,stagePrejudgeDirective} from './prejudge_all_stages.mjs';
import {normalizeFinanceOutput} from './finance_ai.mjs';
import {superviseStructuredStage} from './supervision_engine.mjs';
import {compareStage} from './comparative_ai.mjs';
import {enforceStageIntegrity} from './integrity_engine.mjs';
let tests=0;async function check(name,fn){await fn();tests++;console.log('PASS',tests,name);}
const source={currency:'USD',language:'en',answers:[{question:'Is the business currently open?',answer:'No',status:'client_answer'}],product:{approvedRevenueTypes:['Brass polishing','Wood refinishing']}};
const stream=(name)=>({name,unit:'service',price:200,unitCost:40,serviceMinutes:90,initialUnits:5,growth:.05,unitCostBreakdown:{purchase:20,shipping:10,platformFees:5,packaging:3,other:2}});
const good={currency:'USD',base:{streams:[stream('Professional brass polishing'),stream('Professional wood refinishing')]},scenarios:{}};
const bad={currency:'USD',base:{streams:[stream('Brass polishing and wood refinishing'),stream('Basic consultation')]},scenarios:{}};
await check('Engine contains each of eleven supported workflow stages',()=>{assert.equal(STAGES.length,11);for(const stage of STAGES)assert.ok(auditStagePrejudge(stage,{headline:'Test output is a future plan.'},{language:'en'}));});
await check('Approved service source is generic and not tied to any hardcoded trade',()=>{
 assert.equal(auditDistinctServices(good,source).length,0);
 const photography={product:{approvedRevenueTypes:['Portrait photography','Product photography']}};
 assert.equal(auditDistinctServices({base:{streams:[stream('Portrait photography'),stream('Product photography')]}},photography).length,0);
});
await check('Reject one combined revenue stream',()=>{
 assert.equal(auditDistinctServices({base:{streams:[stream('Brass polishing and wood refinishing')]}},source)[0].code,'SERVICE_STREAM_COUNT');
});
await check('Reject merged stream even when the generator pads with an unrelated second line',()=>{
 assert.ok(['SERVICE_IDENTITY_MERGE','SERVICE_STREAM_MERGED_ROW'].includes(auditDistinctServices(bad,source)[0].code));
});
await check('Reject padded merger even when a second line matches the other approved service',()=>{
 const doc={base:{streams:[stream('Brass polishing and wood refinishing'),stream('Wood refinishing')]}};
 assert.equal(auditDistinctServices(doc,source)[0].code,'SERVICE_STREAM_MERGED_ROW');
});
await check('An unstated service duration cannot be silently assumed to be a shared time',()=>{
 const doc=structuredClone(good);delete doc.base.streams[0].serviceMinutes;
 assert.equal(auditDistinctServices(doc,source)[0].code,'SERVICE_FULFILMENT_TIME_MISSING');
 doc.base.streams[0].serviceMinutes=null;
 assert.equal(auditDistinctServices(doc,source).length,0);
});
await check('Only confirmed offer types trigger mandatory separate sales streams',()=>{
 assert.deepEqual(auditDistinctServices({base:{streams:[]}},{}),[]);
 assert.deepEqual(auditDistinctServices({base:{streams:[]}}, {product:{approvedRevenueTypes:['Single craft service']}}),[]);
});
await check('Validated normalized financial assumptions preserve all confirmed service identities',()=>{
 const doc=structuredClone(bad);assert.throws(()=>assertStagePrejudgeClear('finance',doc,source),/SERVICE_(?:IDENTITY_MERGE|STREAM_MERGED_ROW)/);
 assert.equal(auditStagePrejudge('finance',good,source).length,0);
});
await check('No stage allows an unconfirmed already-open claim',()=>{
 for(const stage of ['market','model','product','brand','launch','reality','optimization','guide']){
  const problems=auditStagePrejudge(stage,{summary:'We are now open and taking customer enquiries.'},source);
  assert.ok(problems.some(x=>x.code==='UNCONFIRMED_BUSINESS_OPERATING'),stage);
 }
});
await check('Confirmed open business can truthfully present currently operating state',()=>{
 const ctx={...source,answers:[{question:'Is your business currently operating?',answer:'Yes',status:'client_answer'}]};
 assert.ok(!auditStagePrejudge('brand',{summary:'We are now open and taking customer enquiries.'},ctx).some(x=>x.code==='UNCONFIRMED_BUSINESS_OPERATING'));
});
await check('Pre-judge contract explicitly preserves distinct services without hardcoded names',()=>{
 const directive=stagePrejudgeDirective('finance',source);
 assert.match(directive,/Brass polishing/);assert.match(directive,/Wood refinishing/);assert.match(directive,/separate/);
});
await check('Early-stage workflow fixes unsafe claims before the independent judge',async()=>{
 let produced=0,reviewed=0;
 const result=await superviseStructuredStage({stage:'product',context:source,validate:()=>{},produce:async repair=>{
  produced++;return{report:{description:repair?'We plan to open a service after confirming the resources and demand.':'We are now open and taking orders.'}};
 },review:async ({A})=>{reviewed++;assert.ok(!A.description.includes('We are now open'));return{judgeVerified:true,decision:'accept',critical:false,judgeProvider:'test'};}});
 assert.equal(produced,2);assert.equal(reviewed,1);assert.equal(result.review.judgeVerified,true);
});
await check('Early-stage workflow fails closed after two unsuccessful pre-judge repairs',async()=>{
 let reviews=0;
 await assert.rejects(superviseStructuredStage({stage:'brand',context:source,validate:()=>{},produce:async()=>({report:{summary:'We are now open and serving customers.'}}),review:async()=>{reviews++;return{judgeVerified:true,decision:'accept'};}}),/AI_LOOP_NO_PROGRESS/);
 assert.equal(reviews,0); // repeated invalid payload is not sent to judge or generated for a third time
});
await check('Finance candidate with merged services is repaired before first independent review',async()=>{
 let generatorCalls=0, judgeCalls=0;
 const result=await compareStage({stage:'finance',context:source,apiKey:'fixture',primaryModel:'first',secondaryModel:'second',reserve:()=>true,
  queryOverrides:{finance:{system:'test',prompt:()=>'',normalize:v=>v,query:async(ctx,opts)=>{
   generatorCalls++;
   if(opts.modelName==='second')throw Error('HTTP 402 no credits');
   return {report:structuredClone(ctx.__dlJudgeRepair?good:bad)};
  }}},judgeOverride:async({prompt})=>{
   judgeCalls++;assert.ok(!prompt.includes('Basic consultation'));return{winner:'A',decision:'accept',critical:false,reason:'Separate streams confirmed.',corrections:[]};
  }});
 assert.ok(generatorCalls>=3);assert.equal(judgeCalls,1);assert.equal(result.review.preJudge.findingsProcessed>0,true);assert.equal(result.report.base.streams.length,2);
});
await check('Finance retries secondary producer for malformed JSON plus combined services',async()=>{
 let primary=0,secondary=0;
 const routerResponse=(status,data)=>({ok:status===200,status,headers:{get:()=>null},json:async()=>data});
 const result=await compareStage({stage:'finance',context:source,apiKey:'fixture',primaryModel:'gemini',secondaryModel:'secondary',openRouterKey:'fixture',openRouterModel:'secondary',reserve:()=>true,
  queryOverrides:{finance:{system:'test',prompt:()=>'',normalize:v=>{if(v.streams)return {base:{streams:v.streams}};if(auditDistinctServices(v,source).length)throw Error('Financial model merges approved distinct services into one sales unit.');return v;},query:async()=>{primary++;throw Error('Niepoprawny JSON.');}}},
  openRouterFetchFn:async(_url,options)=>{
   secondary++;
   const prompt=JSON.parse(options.body).messages[1].content;
   const match=prompt.match(/Exact approved service: (\{[^\n]+\})/);
   const service=match?JSON.parse(match[1]):null;
   const estimate=service?{serviceId:service.id,unit:'service',price:200,serviceMinutes:90,unitCost:40,unitCostBreakdown:{purchase:20,shipping:10,platformFees:5,packaging:3,other:2},initialUnits:5,growth:.05}:null;
   return routerResponse(200,{choices:[{message:{content:JSON.stringify(service?{estimate}:bad)}}]});
  },
  judgeOverride:async()=>({winner:'A',decision:'accept',critical:false,reason:'Two independently preserved service types',corrections:[]})});
 assert.ok(primary>=1);assert.equal(secondary,3);assert.ok(result.review.judgeVerified);assert.equal(result.report.base.streams.length,2);
});
console.log(`PASS all ${tests} universal Pre-Judge stage tests.`);
