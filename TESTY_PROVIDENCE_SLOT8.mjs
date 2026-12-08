/** DROP LAB v5.26.11 — exact eighth-post repair & judge JSON resilience. */
import assert from 'node:assert/strict';
import {marketingAuditPrompts,reconcileMarketingPacketCorrections} from './marketing_judge_packets.mjs';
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
await test('Publication 8 is labelled SLOT-008 and canonical slots.7, not slots.8',()=>{
 const packets=marketingAuditPrompts(ctx,resultData());
 const full=packets.join('\n');
 assert.ok(full.includes('"publicationId":"SLOT-008"'));
 assert.ok(full.includes('"fieldPaths":["slots.7.'));
 assert.ok(full.includes('"publicationNumber":8'));
});
await test('Off-by-one judge path with explicit publication #8 is deterministically redirected to slots.7',()=>{
 const report=resultData();const packet=marketingAuditPrompts(ctx,report).find(p=>p.includes('"publicationId":"SLOT-008"'));
 const corrected=reconcileMarketingPacketCorrections(packet,{corrections:[{path:'slots.8.caption',issue:'Material nr 8 incorrectly promises immediate bookings.',evidence:'Service not yet open.'}]},report);
 assert.equal(corrected.corrections[0].path,'slots.7.caption');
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
await test('Unrelated out-of-packet correction is rejected even if the target path exists elsewhere',async()=>{
 const report=resultData();for(const slot of report.slots){slot.script+=' '.repeat(940);slot.caption+=' '.repeat(790);}let calls=0;
 const outcome=await chooseWinner({stage:'marketing',context:ctx,A:report,B:null,judge:async({prompt})=>{
  calls++;if(prompt.includes('"publicationId":"SLOT-008"'))return {winner:'A',decision:'revise',critical:true,reason:'Unrelated target',corrections:[{path:'slots.0.caption',issue:'Unverified claim',evidence:'No support'}]};
  return {winner:'A',decision:'accept',critical:false,reason:'Reviewed part',corrections:[]};
 }});
 assert.equal(outcome.judgeVerified,false);assert.ok(calls>=2);
});
await test('Eugene: packet-local parts.1.data.copy and parts.2.data.copy map to existing campaign fields',()=>{
 const report=resultData();const packet=marketingAuditPrompts(ctx,report).find(p=>p.includes('"section":"campaign"'));
 const units=JSON.parse(packet.slice(packet.lastIndexOf('{"parts":'))).parts;
 for(const i of [1,2]){
  assert.equal(units[i].section,'campaign');
  const result=reconcileMarketingPacketCorrections(packet,{corrections:[{path:`parts.${i}.data.copy`,issue:'Correct unverified copy',evidence:'Not open'}]},report);
  assert.equal(result.corrections[0].path,`campaigns.${units[i].index}.copy`);
 }
 assert.throws(()=>reconcileMarketingPacketCorrections(packet,{corrections:[{path:'parts.999.data.copy',issue:'Invalid'}]},report),/not present/);
 assert.throws(()=>reconcileMarketingPacketCorrections(packet,{corrections:[{path:'parts.1.data.nonexistent',issue:'Invalid'}]},report),/not present/);
});
await test('Packet-local slot alias maps to global slot index; contradictory ordinal is rejected',()=>{
 const report=resultData();const packet=marketingAuditPrompts(ctx,report,{maxBytes:8000,compact:true}).find(p=>p.includes('"publicationId":"SLOT-008"'));
 const units=JSON.parse(packet.slice(packet.lastIndexOf('{"parts":'))).parts;
 const i=units.findIndex(u=>u.section==='slot'&&u.index===7);assert.ok(i>=0);
 const path=`parts[${i}].data.caption`;
 assert.equal(reconcileMarketingPacketCorrections(packet,{corrections:[{path,issue:'Unverified claim'}]},report).corrections[0].path,'slots.7.caption');
 assert.throws(()=>reconcileMarketingPacketCorrections(packet,{corrections:[{path,issue:'Publication 9 contains unverified claim'}]},report),/contradicts/);
});
await test('A genuinely missing packet path triggers an explicit bounded re-audit, not a bypass',async()=>{
 let retries=0; const result=await chooseWinner({stage:'marketing',context:ctx,A:resultData(),B:null,judge:async({prompt,system,formatRetry})=>{
  const parts=JSON.parse(prompt.slice(prompt.lastIndexOf('{"parts":'))).parts;
  if(parts.some(u=>u.section==='campaign')&&!retries){
   if(!formatRetry)return {winner:'A',decision:'revise',critical:true,reason:'Bad path',corrections:[{path:'parts.999.data.copy',issue:'Copy issue',evidence:'Not open'}]};
   assert.match(system,/Previous verdict cited an invalid/); retries++;
   const idx=parts.findIndex(u=>u.section==='campaign');
   return {winner:'A',decision:'revise',critical:true,reason:'Fix copy',corrections:[{path:`parts.${idx}.data.copy`,issue:'Copy issue',evidence:'Not open'}]};
  }
  return {winner:'A',decision:'accept',critical:false,reason:'Reviewed assigned items',corrections:[]};
 }});
 assert.equal(retries,1);assert.equal(result.judgeVerified,true);assert.equal(result.decision,'revise');assert.match(result.corrections[0].path,/^campaigns\.\d+\.copy$/);
});
console.log(`PASS all ${count} Providence slot 8 tests.`);
