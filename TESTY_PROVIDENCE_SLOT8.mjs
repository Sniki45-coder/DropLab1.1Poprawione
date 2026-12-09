/** DROP LAB v5.26.11 — exact eighth-post repair & judge JSON resilience. */
import assert from 'node:assert/strict';
import {marketingAuditPrompts} from './marketing_judge_packets.mjs';
import {compareStage,chooseWinner} from './comparative_ai.mjs';
import {normalizeMarketingOutput} from './marketing_ai.mjs';
const ctx={language:'en',currency:'USD',businessCountry:'United States',answers:[{question:'Current status',answer:'Not open; no appointments or booking system currently available.',status:'client_answer'}],__dlHardConstraints:{noOperatingShop:true,noBookingsBeforeReady:true},brand:{name:'Providence Wheel Lab'},product:{name:'Wheel truing'},market:{region:'Providence, Rhode Island',audience:'Local cyclists'}};
const initial={
 scheduleReason:'Run educational prelaunch content and avoid accepting bookings until the workshop and required resources have been confirmed.',
 channels:[{name:'Instagram',purpose:'Educational local outreach to bicycle owners.',plan:'Show wheel truing education and preparation.'},{name:'Facebook',purpose:'Local awareness and feedback.',plan:'Share educational content, not sales promises.'}],
 slots:Array.from({length:10},(_,i)=>({day:i*3+1,time:'17:30',timingReason:'A proposed time to test, not a confirmed audience finding.',topic:`Wheel care instruction part ${i+1}`,channel:i%2?'Facebook':'Instagram',contentType:'Reel / short video',headline:`How to inspect the wheel before truing ${i+1}`,script:'First position the wheel securely, then inspect rim movement, then explain that any service can only be offered after operational readiness is confirmed.',caption:i===7?'EARLY_BOOKINGS_EIGHT Book your wheel truing appointment now; we are accepting reservations today. This claim is not verified.':`Educational clip ${i+1}: before seeking repair services, inspect the wheel carefully. Our proposed offering remains conditional on confirming the workspace and processes.`,cta:'Ask questions about the proposed service; booking information will follow only after confirmation.',visual:'Workshop close-ups of a wheel being examined on a stand.'})),
 campaigns:Array.from({length:3},(_,i)=>({title:'Education series '+(i+1),goal:'Explain wheel truing in clear steps.',headline:'Wheel care basics',copy:'A proposed wheel-truing education series for local cyclists.',creative:'Workshop photography of a wheel on a truing stand.',measurement:'Track useful questions and responses.'})),
 setup:['Confirm necessary workspace before opening','Review tools and safety requirements','Test service process before accepting bookings','Prepare publication assets ahead of schedule'],
 acquisition:'Educational outreach only until operations are confirmed and customer bookings can be supported.',effort:{content:38,relations:27,website:25,testing:10},assumptions:['No shop is confirmed open','Appointments are not yet available','Opening timing remains conditional']
};
const resultData=()=>normalizeMarketingOutput(structuredClone(initial),ctx);
let count=0;async function test(label,fn){await fn();console.log('PASS',++count,label);}
await test('Publication 8 is labelled SLOT-008 without exposing executable JSON paths',()=>{
 const full=marketingAuditPrompts(ctx,resultData()).join('\n');
 assert.ok(full.includes('"publicationId":"SLOT-008"'));assert.ok(full.includes('"publicationNumber":8'));assert.ok(!full.includes('"fieldPaths"'));assert.match(full,/human-readable location hint/);
});
await test('All campaign and slot content is supplied without guessing a field address',()=>{
 const report=resultData();const packets=marketingAuditPrompts(ctx,report,{maxBytes:8000,compact:true});
 const units=packets.flatMap(p=>JSON.parse(p.slice(p.lastIndexOf('{"parts":'))).parts);
 assert.deepEqual(units.filter(u=>u.section==='campaign').map(u=>u.data),report.campaigns);
 assert.deepEqual(units.filter(u=>u.section==='slot').map(u=>u.data),report.slots);
 assert.equal(units.find(u=>u.section==='strategy').data.acquisition,report.acquisition);
});
await test('Judge receives corrected eighth publication on a new full audit; ninth stays untouched',async()=>{
 let repairCount=0,reviewedAfterRepair=false,seenBad=false,seenGood=false;
 const spec={marketing:{system:'stub',prompt:()=>'',query:async()=>({report:resultData()}),normalize:normalizeMarketingOutput}};
 const judge=async({prompt})=>{
  if(prompt.includes('MARKETING SELECTION'))return {winner:'A',decision:'accept',critical:false,reason:'Select A pending complete audit',corrections:[]};
  const start=prompt.lastIndexOf('{"parts":');const parts=JSON.parse(prompt.slice(start)).parts;
  const eighth=parts.find(p=>p.section==='slot'&&p.index===7);
  if(eighth){
   if(eighth.data.caption.includes('EARLY_BOOKINGS_EIGHT'))seenBad=true;
   if(repairCount){reviewedAfterRepair=true;seenGood=!eighth.data.caption.includes('EARLY_BOOKINGS_EIGHT');}
  }
  if(eighth&&eighth.data.caption.includes('EARLY_BOOKINGS_EIGHT'))return {winner:'A',decision:'revise',critical:true,reason:'Publication 8 promises bookings before opening.',corrections:[{path:'slots.8.caption',issue:'Publication 8 announces immediate reservations before opening',evidence:'Customer has no open shop'}]};
  return {winner:'A',decision:'accept',critical:false,reason:'Reviewed assigned items',corrections:[]};
 };
 const output=await compareStage({stage:'marketing',context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,queryOverrides:spec,judgeOverride:judge,revisionOverride:async({report,corrections})=>{
  repairCount++;assert.deepEqual(corrections.map(x=>x.path),['slots.7.caption']);
  const draft=structuredClone(report);draft.slots[7].caption='We will share how to request appointments only after the workshop and booking process are confirmed ready.';return draft;
 }});
 assert.equal(repairCount,1);assert.equal(seenBad,false);assert.equal(reviewedAfterRepair,true);assert.equal(seenGood,true);
 assert.ok(!output.report.slots[7].caption.includes('EARLY_BOOKINGS_EIGHT'));
 assert.equal(output.report.slots[8].caption,resultData().slots[8].caption);
 assert.equal(output.review.judgeVerified,true);
});
await test('Malformed judge JSON causes exactly one bounded re-request, never automatic approval',async()=>{
 let calls=0;
 const outcome=await chooseWinner({stage:'marketing',context:ctx,A:resultData(),B:null,judge:async()=>{
  calls++;if(calls===1)throw Error('Groq: nieprawidłowy JSON sędziego.');
  return {winner:'A',decision:'accept',critical:false,reason:'Reviewed all supplied fields',corrections:[]};
 }});
 assert.equal(outcome.judgeVerified,true);
 assert.ok(calls>1);
});
await test('Repeated malformed JSON cannot approve the stage',async()=>{
 let calls=0;
 const outcome=await chooseWinner({stage:'marketing',context:ctx,A:resultData(),B:null,judge:async()=>{calls++;throw Error('Groq: nieprawidłowy JSON sędziego.');}});
 assert.equal(outcome.judgeVerified,false);assert.equal(calls,2);
});
await test('Out-of-packet hint is retained as a substantive finding, not executed or treated as provider failure',async()=>{
 const report=resultData();for(const slot of report.slots){slot.script+=' '.repeat(940);slot.caption+=' '.repeat(790);}let calls=0;
 const outcome=await chooseWinner({stage:'marketing',context:ctx,A:report,B:null,judge:async({prompt})=>{
  calls++;if(prompt.includes('"publicationId":"SLOT-008"'))return {winner:'A',decision:'revise',critical:true,reason:'Unrelated target',corrections:[{path:'slots.0.caption',issue:'Unverified claim',evidence:'No support'}]};
  return {winner:'A',decision:'accept',critical:false,reason:'Reviewed part',corrections:[]};
 }});
 assert.equal(outcome.judgeVerified,true);assert.equal(outcome.decision,'revise');assert.ok(outcome.corrections.some(c=>c.issue==='Unverified claim'));assert.ok(calls>=2);
});
await test('A report with several ambiguous location hints cannot be auto-approved',async()=>{
 const outcome=await chooseWinner({stage:'marketing',context:ctx,A:resultData(),B:null,judge:async()=>({winner:'A',decision:'revise',critical:true,reason:'Revise the acquisition plan.',corrections:[{path:'parts.999.data.copy',issue:'Make acquisition actionable.',evidence:'Client requires concrete actions.'}]})});
 assert.equal(outcome.decision,'revise');assert.equal(outcome.judgeVerified,true);assert.equal(outcome.critical,true);
});
await test('Contradictory acceptance with outstanding findings cannot pass',async()=>{
 const outcome=await chooseWinner({stage:'marketing',context:ctx,A:resultData(),B:null,judge:async()=>({winner:'A',decision:'accept',critical:false,reason:'Accepted',corrections:[{path:'strategy.acquisition',issue:'Unresolved error',evidence:'Fixture'}]})});
 assert.equal(outcome.judgeVerified,false);
});
await test('Eugene: packet-local paths resolve to exact existing fields and scoped patches preserve the plan',async()=>{
 const clean=structuredClone(initial);clean.slots[7].caption='Educational material about safe wheel inspection; the proposed service is conditional on confirming the workspace and processes.';
 clean.acquisition='Use a generic outreach plan before the workshop is confirmed ready, without any promises of availability.';
 const revised=structuredClone(clean);revised.acquisition='Share educational posts in prepared channels; invite local cyclists to ask questions, and measure useful replies before opening.';
 let producerCalls=0,revisionCalls=0,judgeFindings=0,acceptedCalls=0;
 const fakeFetch=async(_url,options)=>{
  const prompt=JSON.parse(options.body).contents[0].parts[0].text;producerCalls++;
  const isRevision=prompt.includes('TARGET FIELDS (each current value is complete):');
  if(isRevision){revisionCalls++;const fields=JSON.parse(prompt.split('TARGET FIELDS (each current value is complete):\n')[1]);assert.deepEqual(fields.map(f=>f.path),['campaigns.0.copy','campaigns.1.copy','acquisition']);return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({patches:fields.map(f=>({path:f.path,value:f.path==='acquisition'?revised.acquisition:f.current}))})}]}}]});}
  assert.doesNotMatch(prompt,/__dlJudgeRepair/);
  return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(clean)}]}}]});
 };
 const outcome=await compareStage({stage:'marketing',context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,fetchFn:fakeFetch,judgeOverride:async({prompt})=>{
  assert.doesNotMatch(prompt,/Cite only the EXACT canonical fieldPath/);
  const parts=JSON.parse(prompt.slice(prompt.lastIndexOf('{"parts":'))).parts;
  if(parts.some(u=>u.section==='strategy'&&u.data.acquisition===clean.acquisition)){
   judgeFindings++;
   return {winner:'A',decision:'revise',critical:true,reason:'Make the customer acquisition plan actionable.',corrections:['parts.1.data.copy','parts.2.data.copy','strategy.acquisition'].map(path=>({path,issue:'Specify educational posts, prepared channels and measure useful replies.',evidence:'Client has no operating shop.'}))};
  }
  acceptedCalls++;return {winner:'A',decision:'accept',critical:false,reason:'Reviewed assigned items',corrections:[]};
 }});
 assert.equal(revisionCalls,1);assert.equal(judgeFindings,1);assert.ok(acceptedCalls>=1);assert.equal(outcome.review.judgeVerified,true);assert.equal(outcome.report.acquisition,revised.acquisition);assert.deepEqual(outcome.report.slots.map(x=>x.caption),clean.slots.map(x=>x.caption));
});
console.log(`PASS all ${count} Providence slot 8 tests.`);
