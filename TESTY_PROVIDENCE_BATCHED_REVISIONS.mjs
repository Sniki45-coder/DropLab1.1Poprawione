/** DROP LAB v5.26.9: Providence 7+ revision requests, exact fields, and fail-closed. */
import assert from 'node:assert/strict';
import {compareStage,chooseWinner} from './comparative_ai.mjs';
import {marketingCorrectionBatches,marketingCorrectionPrompt,assertCompleteMarketingPatches,mergeMarketingCorrections,marketingPathValue,MARKETING_REPAIR_MAX_BYTES} from './marketing_revision_batches.mjs';
import {normalizeMarketingOutput} from './marketing_ai.mjs';
const ctx={language:'en',currency:'USD',businessCountry:'United States',answers:[{question:'Offer',answer:'Bicycle wheel truing only; no operating shop or customer bookings yet.',status:'client_answer'}],__dlHardConstraints:{noPaidAds:true,noActiveStore:true,mechanicalTruingOnly:true},brand:{name:'Wheel Truing Providence'},product:{name:'Mechanical wheel truing'},market:{region:'Providence, Rhode Island',audience:'Local cyclists'}};
const badCaption=i=>`EARLY_OPEN_${i} We are open now and accepting bookings for bicycle wheel truing in Providence. Contact us for immediate availability.`;
const goodCaption=i=>`After confirming workshop readiness, we plan to share a wheel truing demonstration ${i}. Booking information will follow only when verified.`;
const raw={
 scheduleReason:'Run this tentative 30-day educational plan only after service preparation and verification of opening readiness; all proposed post times are hypotheses.',
 channels:[{name:'Instagram',purpose:'Educational local bicycle care awareness.',plan:'Share short demonstrations and descriptive educational content.'},{name:'Facebook',purpose:'Connect with local bicycle owners.',plan:'Offer educational wheel truing explanations without promises.'}],
 slots:Array.from({length:10},(_,i)=>({day:i*3+1,time:'17:30',timingReason:'Local evening is a hypothesis pending audience testing.',topic:`Wheel care instruction part ${i+1}`,channel:i%2?'Facebook':'Instagram',contentType:'Reel / short video',headline:`How to inspect the wheel before truing ${i+1}`,script:'First, show the bicycle wheel positioned on a stand. Next, inspect the side-to-side movement of the rim. Explain that results depend on inspection and the actual service is conditional on workshop readiness.',caption:i<9?badCaption(i):goodCaption(i),cta:'Ask about details after service readiness is confirmed.',visual:'Camera moves close to a wheel on a truing stand with workshop lighting.'})),
 campaigns:Array.from({length:3},(_,i)=>({title:`Information campaign ${i+1}`,goal:'Explain wheel truing methods.',headline:'Understanding wheel truing',copy:'An educational series about proposed bicycle wheel services.',creative:'Workshop photography and concise information.',measurement:'Count messages seeking more information.'})),
 setup:['Verify service workspace and equipment before making promises','Prepare the visual material for educational communications','Confirm the service process and limitations','Create a simple channel presence before posting publicly'],
 acquisition:'Share non-commercial educational content and invite questions only after a channel is prepared, without implying an open workshop or booking availability.',
 effort:{content:38,relations:27,website:25,testing:10},
 assumptions:['No opened shop has been confirmed','Bookings are unavailable until readiness is verified','Opening and publication dates remain conditional']
};
let tests=0;async function check(name,callback){await callback();console.log('PASS',++tests,name);}
const nine=Array.from({length:9},(_,i)=>({path:`slots.${i}.caption`,issue:'Premature opening and booking claim; mark availability conditional.',evidence:'Client has no operating shop.'}));
await check('More than seven corrections are retained and divided into bounded batches',async()=>{
 const report=normalizeMarketingOutput(raw,ctx);
 const result=marketingCorrectionBatches(ctx,report,nine);
 assert.equal(result.corrections.length,9);assert.deepEqual(result.batches.map(x=>x.length),[3,3,3]);
 for(const batch of result.batches)assert.ok(Buffer.byteLength(marketingCorrectionPrompt(ctx,report,batch),'utf8')<=MARKETING_REPAIR_MAX_BYTES);
 assert.equal(marketingPathValue(report,'slots[7].caption'),badCaption(7));
});
await check('Duplicate findings for one field are merged with both issues retained',async()=>{
 const rows=[nine[0],{...nine[0],issue:'Remove a claimed guarantee'}];
 const merged=mergeMarketingCorrections(rows);
 assert.equal(merged.length,1);assert.match(merged[0].issue,/guarantee/);
});
await check('Partial batch and extra paths are rejected rather than silently approved',async()=>{
 assert.throws(()=>assertCompleteMarketingPatches([{path:nine[0].path,value:goodCaption(0)}],nine.slice(0,2)),/omitted/);
 assert.throws(()=>assertCompleteMarketingPatches([{path:'slots.9.day',value:'3'}],nine.slice(0,1)),/unknown/);
});
await check('Independent judge can report all nine findings (not just the first seven)',async()=>{
 let seen=0;
 const result=await chooseWinner({stage:'marketing',context:ctx,A:normalizeMarketingOutput(raw,ctx),B:null,judge:async({prompt})=>{seen++;const parts=JSON.parse(prompt.slice(prompt.lastIndexOf('{"parts":'))).parts;const found=parts.filter(p=>p.section==='slot'&&p.index<9).map(p=>nine[p.index]);return{winner:'A',decision:found.length?'revise':'accept',critical:!!found.length,reason:'Reviewed assigned publication fields',corrections:found};}});
 assert.equal(result.judgeVerified,true);assert.equal(result.corrections.length,9);assert.equal(result.decision,'revise');assert.ok(seen>=1);
});
function specs(){return{marketing:{system:'stub',prompt:()=>'',query:async()=>({report:normalizeMarketingOutput(raw,ctx)}),normalize:normalizeMarketingOutput}};}
function judgeWithNine(trace){return async({prompt})=>{
 if(prompt.includes('MARKETING SELECTION'))return{winner:'A',decision:'accept',critical:false,reason:'A selected',corrections:[]};
 trace.push('JUDGE');
 const index=prompt.lastIndexOf('{"parts":');
 const parts=JSON.parse(prompt.slice(index)).parts||[];
 const targetIndices=parts.filter(p=>p.section==='slot'&&p.index<9&&p.data.caption.includes('EARLY_OPEN_')).map(p=>p.index);
 const found=targetIndices.map(i=>nine[i]);
 return found.length?{winner:'A',decision:'revise',critical:true,reason:'Unconfirmed opening claims',corrections:found}:{winner:'A',decision:'accept',critical:false,reason:'Checked every supplied field',corrections:[]};
};}
await check('All three batches run BEFORE any independent re-review; entire plan revalidated',async()=>{
 const trace=[];let calls=0;
 const result=await compareStage({stage:'marketing',context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,queryOverrides:specs(),judgeOverride:judgeWithNine(trace),revisionOverride:async({report,corrections})=>{
  calls++;trace.push('PATCH');const updated=structuredClone(report);
  for(const item of corrections){const index=Number(item.path.split('.')[1]);updated.slots[index].caption=goodCaption(index);}
  return updated;
 }});
 assert.equal(calls,3);assert.deepEqual(trace.slice(0,3),['PATCH','PATCH','PATCH']);assert.ok(trace.slice(3).length>=1&&trace.slice(3).every(x=>x==='JUDGE'));
 assert.equal(result.review.judgeVerified,true);assert.equal(result.review.corrections.length,0); // pre-judge has already repaired all nine findings
 assert.ok(result.report.slots.slice(0,9).every((x,i)=>x.caption===goodCaption(i)));
 assert.equal(result.report.slots[9].caption,goodCaption(9));
 assert.deepEqual(result.report.budget.map(x=>x[1]),[38,27,25,10]);
 assert.equal(result.report.mode,'gemini');
});
await check('Gemini HTTP 413 in patch batch splits into smaller repair requests',async()=>{
 const trace=[];let errors=0,acceptedCalls=0;
 const fakeFetch=async(_url,options)=>{
  const body=JSON.parse(options.body),prompt=body.contents[0].parts[0].text;
  assert.ok(Buffer.byteLength(prompt,'utf8')<=MARKETING_REPAIR_MAX_BYTES);
  const fields=JSON.parse(prompt.split('TARGET FIELDS (each current value is complete):\n')[1]);
  if(fields.length>1){errors++;return{ok:false,status:413,json:async()=>({error:'request too large'})};}
  acceptedCalls++;
  return{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({patches:fields.map(f=>({path:f.path,value:goodCaption(Number(f.path.split('.')[1]))}))})}]}}]})};
 };
 const result=await compareStage({stage:'marketing',context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,queryOverrides:specs(),judgeOverride:judgeWithNine(trace),fetchFn:fakeFetch});
 assert.equal(result.review.judgeVerified,true);assert.equal(errors>0,true);assert.equal(acceptedCalls,9);
 assert.ok(trace.length>=2&&trace.every(x=>x==='JUDGE'));
});
await check('Primary Gemini HTTP 402 falls back to OpenRouter for exact marketing patches',async()=>{
 const trace=[];let routerCalls=0;
 const gemini402=async()=>({ok:false,status:402,json:async()=>({error:'No credits'})});
 const router=async(_url,options)=>{
  const body=JSON.parse(options.body);
  if(!body.messages[1].content.includes('TARGET FIELDS'))return{ok:false,status:402,json:async()=>({error:'No credits for producer'})};
  routerCalls++;
  const fields=JSON.parse(body.messages[1].content.split('TARGET FIELDS (each current value is complete):\n')[1]);
  const patches=fields.map(f=>({path:f.path,value:goodCaption(Number(f.path.split('.')[1]))}));
  return{ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({patches})}}]})};
 };
 const result=await compareStage({stage:'marketing',context:ctx,apiKey:'fixture',primaryModel:'stub',openRouterKey:'fixture-router',openRouterModel:'fixture-router-model',reserve:()=>true,queryOverrides:specs(),judgeOverride:judgeWithNine(trace),fetchFn:gemini402,openRouterFetchFn:router});
 assert.equal(result.review.judgeVerified,true);assert.equal(routerCalls,3);
 assert.ok(trace.length>=2&&trace.every(x=>x==='JUDGE'));
});
await check('A missing patch prevents re-review and cannot be accepted',async()=>{
 const trace=[];
 const fakeFetch=async()=>({ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'{"patches":[]}' }]}}]})});
 await assert.rejects(compareStage({stage:'marketing',context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,queryOverrides:specs(),judgeOverride:judgeWithNine(trace),fetchFn:fakeFetch,maxJudgeCorrections:1}),/Pre-Judge Validation/);
 assert.equal(trace.length,0); // fail closed BEFORE judge if mandatory pre-judge patch is missing
});
await check('A non-prose numeric correction requests producer regeneration, not text patching',async()=>{
 const structural=[{path:'slots.0.day',issue:'Move day after readiness',evidence:'Not operational'},
                   {path:'slots.0.time',issue:'Change the schedule time',evidence:'Not ready'},
                   {path:'calendar.0.title',issue:'Derived view must be regenerated',evidence:'Derived field'}];
 const result=marketingCorrectionBatches(ctx,raw,structural);
 assert.equal(result.structural.length,3);assert.equal(result.batches.length,0);
});
console.log(`PASS all ${tests} Providence batched revision tests.`);
