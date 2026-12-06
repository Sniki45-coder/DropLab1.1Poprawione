/** DROP LAB v5.26.8 Providence HTTP 413 tests; no API/network requests. */
import assert from 'node:assert/strict';
import {marketingAuditPrompts,marketingSelectionPrompt,MAX_MARKETING_JUDGE_PROMPT_BYTES} from './marketing_judge_packets.mjs';
import {chooseWinner} from './comparative_ai.mjs';
const ctx={language:'en',currency:'USD',businessCountry:'United States',answers:[{question:'Service',answer:'Manual bicycle wheel truing only; no bicycle repairs.',status:'client_answer'}],__dlHardConstraints:{noPaidAds:true,onlyWheelTruing:true,resources:'No owned shop, no rented premises, no employees.'}};
const long=(base,length)=>base+' '.repeat(Math.max(0,length-base.length));
const draft=tag=>({
 scheduleReason:long(`Plan ${tag} is conditional on confirming the workshop is operational before booking or promoting paid services.`,680),
 channels:[{name:'Instagram',purpose:long('Educational wheel truing posts',210),plan:long('Post short demonstrations',240)},{name:'Facebook',purpose:long('Local community discussions',210),plan:long('Post local information',240)}],
 slots:Array.from({length:14},(_,i)=>({day:i*2+1,time:'17:30',channel:'Instagram',contentType:'Reel',timingReason:'Evening hypothesis',topic:`Topic ${tag}_${i}`,headline:`Heading ${tag}_${i}`,script:long(`UNIQUE_SCRIPT_${tag}_${i}_ Starts with an inspection and does not guarantee a truing result.`,1080),caption:long(`UNIQUE_CAPTION_${tag}_${i}_ proposed educational clip with no real bookings or open shop claim.`,960),cta:'Ask about availability only after confirmation',visual:long(`UNIQUE_VISUAL_${tag}_${i}_ camera on the wheel truing stand.`,610)})),
 campaigns:Array.from({length:3},(_,i)=>({title:`Campaign ${tag}_${i}`,headline:'Wheel service education',goal:'Explain proposed wheel truing',copy:long('Informational copy, no sales until launch',680),creative:long('Photographs of the proposed process',540),measurement:'Count messages'})),
 setup:Array.from({length:6},(_,i)=>`Setup requirement ${i}: verify the workplace and equipment are confirmed before promotion.`),
 acquisition:long('Only accept customer queries when the service availability is verified.',500),
 effort:{content:60,relations:25,website:10,testing:5},
 assumptions:['Not operational yet','No partner contract is confirmed','Launch only when ready']
});
const A=draft('A'),B=draft('B');
let n=0;async function check(desc,fn){await fn();console.log('PASS',++n,desc);}
const accepted=(winner='A')=>({winner,decision:'accept',critical:false,reason:'Checked every supplied field',corrections:[]});
await check('Very long marketing plans fit into safe-sized non-truncated audit packets',async()=>{
 const packets=marketingAuditPrompts(ctx,A);
 assert.ok(packets.length>=3,`expected several packets got ${packets.length}`);
 for(const prompt of packets)assert.ok(Buffer.byteLength(prompt,'utf8')<=MAX_MARKETING_JUDGE_PROMPT_BYTES);
 const full=packets.join('\n');
 for(let i=0;i<14;i++)for(const marker of [`UNIQUE_SCRIPT_A_${i}_`,`UNIQUE_CAPTION_A_${i}_`,`UNIQUE_VISUAL_A_${i}_`])assert.ok(full.includes(marker),'Missing '+marker);
 assert.ok(full.includes('Not operational yet'));assert.ok(full.includes('No owned shop'));
 assert.ok(Buffer.byteLength(marketingSelectionPrompt(ctx,A,B),'utf8')<=MAX_MARKETING_JUDGE_PROMPT_BYTES);
});
await check('Two-candidate selection B is followed by COMPLETE indexed audit of B',async()=>{
 let calls=0;const aud=[];
 const result=await chooseWinner({stage:'marketing',context:ctx,A,B,judge:async({prompt})=>{
  calls++;assert.ok(Buffer.byteLength(prompt,'utf8')<=MAX_MARKETING_JUDGE_PROMPT_BYTES);
  if(prompt.includes('MARKETING SELECTION'))return accepted('B');
  aud.push(prompt);return accepted();
 }});
 assert.equal(result.winner,'B');assert.equal(result.judgeVerified,true);assert.ok(calls>2);
 const full=aud.join('\n');
 for(let i=0;i<14;i++)assert.ok(full.includes(`UNIQUE_CAPTION_B_${i}_`));
 assert.ok(!full.includes('UNIQUE_CAPTION_A_0_'));
});
await check('HTTP 413 replays complete audit in 8KB parts without dropping the last slot',async()=>{
 let rejects=0;const passed=[];
 const result=await chooseWinner({stage:'marketing',context:ctx,A,B:null,judge:async({prompt})=>{
  if(Buffer.byteLength(prompt,'utf8')>8100){rejects++;throw Error('Groq HTTP 413');}
  passed.push(prompt);return accepted();
 }});
 assert.ok(rejects>=1);assert.equal(result.judgeVerified,true);
 assert.ok(passed.every(p=>Buffer.byteLength(p,'utf8')<=8000));
 for(let i=0;i<14;i++)assert.ok(passed.join('\n').includes(`UNIQUE_SCRIPT_A_${i}_`));
});
await check('Late-slot factual issue is reported using exact path; not silently approved',async()=>{
 const result=await chooseWinner({stage:'marketing',context:ctx,A,B:null,judge:async({prompt})=>{
  if(prompt.includes('UNIQUE_CAPTION_A_13_'))return {winner:'A',decision:'revise',critical:true,reason:'Unverified claim',corrections:[{path:'slots.13.caption',issue:'Unverified guarantee',evidence:'Not in client answers'}]};
  return accepted();
 }});
 assert.equal(result.decision,'revise');assert.equal(result.critical,true);
 assert.equal(result.corrections[0].path,'slots.13.caption');
});
await check('Unresolved HTTP 413 never becomes accepted judge verdict',async()=>{
 const result=await chooseWinner({stage:'marketing',context:ctx,A,B:null,judge:async()=>{throw Error('Groq HTTP 413')}});
 assert.equal(result.judgeVerified,false);
});
console.log(`PASS all ${n} Providence HTTP 413 tests.`);
