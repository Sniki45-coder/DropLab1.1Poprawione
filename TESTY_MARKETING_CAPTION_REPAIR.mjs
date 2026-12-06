/** DROP LAB v5.26.5b — Minneapolis stage 06 regression test. */
import assert from 'node:assert/strict';
import {repairMarketingCaptionsLocally,shortMarketingCaptionIndexes,normalizeMarketingOutput,repairMarketingScripts} from './marketing_ai.mjs';
import {compareStage} from './comparative_ai.mjs';
const ctx={language:'en',currency:'USD',answers:[{question:'Service',answer:'Mechanical wheel truing only',status:'confirmed'}],market:{region:'Minneapolis, Minnesota, United States',audience:'Local cyclists'},product:{name:'Wheel truing',description:'Lateral and radial wheel truing only'},brand:{name:'Precision Wheels'}};
const raw={
 scheduleReason:'Run a low-intensity, thirty-day local campaign with scheduled, informative content in the early afternoon.',
 channels:[{name:'Instagram',plan:'Share short workshop demonstrations and wheel care education.',purpose:'Explain the proposed mechanical wheel truing service.'},{name:'Facebook',plan:'Show practical information to local cyclists in the community.',purpose:'Help local cyclists understand the proposed service.'}],
 slots:Array.from({length:6},(_,i)=>({day:i*4+1,time:'17:30',timingReason:'An early evening local audience hypothesis.',topic:`Understanding wheel truing method ${i+1}`,channel:i%2?'Facebook':'Instagram',contentType:'Reel / short video',headline:`How a wheel gets checked before truing — part ${i+1}`,script:'Shot one: show a wheel on a truing stand. Shot two: demonstrate checking the rim visually. Shot three: explain that any proposed service is subject to an inspection. End with a simple invitation for questions.',caption:i===0?'Wheel care starts with a careful check.':`How do you check a bicycle wheel? Part ${i+1}.`,cta:'Ask a question before booking a service.',visual:'Workshop truing stand and a close-up of the bicycle rim.'})),
 campaigns:Array.from({length:3},(_,i)=>({title:`Local education campaign ${i}`,goal:'Explain the proposed wheel-truing offer.',headline:'Understanding wheel repair',copy:'An educational series about wheel checks and mechanical truing.',creative:'Workshop photography and concise captions.',measurement:'Count relevant questions and responses.'})),
 setup:['Prepare the demonstration area','Confirm the service details and limitations','Create a simple channel profile','Review draft posts for unsupported claims'],
 acquisition:'Begin with a simple profile, educational wheel-maintenance posts, and a cautious invitation to ask for service details; do not assume that the workshop is already open.',
 effort:{content:50,relations:25,website:15,testing:10},
 assumptions:['Campaign launch depends on readiness.','All local promotion remains conditional on confirming the workshop setup.','The initial publishing times are unverified hypotheses.']
};
let tests=0;function check(msg,fn){tests++;const x=fn();if(x?.then)return x.then(()=>console.log('PASS',tests,msg));console.log('PASS',tests,msg);}
await check('Repair only short captions using existing facts; do not mutate source',()=>{
 const before=structuredClone(raw);const result=repairMarketingCaptionsLocally(raw,ctx);
 assert.equal(shortMarketingCaptionIndexes(result).length,0);
 assert.deepEqual(raw,before);
 assert.equal(result.slots[0].caption.startsWith(raw.slots[0].caption),true);
 assert.equal(result.slots[0].script,raw.slots[0].script);
 assert.equal(result.slots[0].day,raw.slots[0].day);
 assert.equal(result.campaigns[0].copy,raw.campaigns[0].copy);
 assert.ok(result.slots[0].caption.length>=60);
 normalizeMarketingOutput(result,ctx);
});
await check('Do not pad empty captions with invented filler',()=>{
 const broken=structuredClone(raw);broken.slots[0].caption='';
 assert.ok(shortMarketingCaptionIndexes(repairMarketingCaptionsLocally(broken,ctx)).includes(0));
 assert.throws(()=>normalizeMarketingOutput(repairMarketingCaptionsLocally(broken,ctx),ctx),/slots\[0\]\.caption/);
});
await check('Do not rewrite already valid captions',()=>{
 const ok=structuredClone(raw);ok.slots[0].caption='A useful educational explanation about the proposed truing service for local cyclists.';
 const result=repairMarketingCaptionsLocally(ok,ctx);
 assert.equal(result.slots[0].caption,ok.slots[0].caption);
});
await check('Credit-unavailable Gemini repair is never needed for only short captions',async()=>{
 let apiCalls=0,quotaCalls=0;
 const result=await repairMarketingScripts(raw,ctx,{apiKey:'irrelevant-test-key',fetchFn:async()=>{apiCalls++;throw Error('must not fetch')},reserveExtra:()=>{quotaCalls++;return false;}});
 assert.equal(apiCalls,0);assert.equal(quotaCalls,0);
 assert.equal(shortMarketingCaptionIndexes(result).length,0);
});
await check('OpenRouter short captions + Gemini HTTP 402 still reach independent judge',async()=>{
 let geminiCalls=0,routerCalls=0,judgeCalls=0;
 const result=await compareStage({stage:'marketing',context:ctx,apiKey:'fake-gemini',primaryModel:'gemini-test',openRouterKey:'fake-router',openRouterModel:'fake-openrouter',fetchFn:async()=>{geminiCalls++;return{ok:false,status:402,json:async()=>({error:{message:'No credits'}})};},openRouterFetchFn:async()=>{routerCalls++;return{ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(raw)}}]})};},judgeOverride:async()=>{judgeCalls++;return{winner:'A',decision:'accept',critical:false,reason:'Content structurally valid and conditional',corrections:[]};},reserve:()=>true});
 assert.equal(geminiCalls,1);assert.equal(routerCalls,1);assert.equal(judgeCalls,1);
 assert.equal(result.review.judgeVerified,true);assert.equal(result.review.mode,'single_independently_reviewed');
 assert.ok(result.report.slots.every(s=>s.caption.length>=60));
});
await check('Malformed caption still fails even if the primary provider has no credits',async()=>{
 const broken=structuredClone(raw);broken.slots[0].caption='';
 let judgeCalls=0;
 await assert.rejects(compareStage({stage:'marketing',context:ctx,apiKey:'fake-gemini',primaryModel:'gemini-test',openRouterKey:'fake-router',openRouterModel:'fake-openrouter',fetchFn:async()=>({ok:false,status:402,json:async()=>({error:{message:'No credits'}})}),openRouterFetchFn:async()=>({ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(broken)}}]})}),judgeOverride:async()=>{judgeCalls++;return{winner:'A',decision:'accept',reason:'invalid',critical:false,corrections:[]};},reserve:()=>true}),/Nie udało się zaakceptować odpowiedzi żadnego generatora/);
 assert.equal(judgeCalls,0);
});
console.log(`PASS all ${tests} Minneapolis caption-repair tests.`);
