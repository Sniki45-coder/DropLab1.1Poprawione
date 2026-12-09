import assert from 'node:assert/strict';
import {marketingAuditPrompts,resolveMarketingPacketCorrection,distinguishEffortVerdict,MAX_MARKETING_JUDGE_PROMPT_BYTES} from './marketing_judge_packets.mjs';
import {normalizeMarketingOutput} from './marketing_ai.mjs';
import {compareStage,chooseWinner} from './comparative_ai.mjs';
import {extractHardConstraints,auditHardConstraints} from './constraints_policy.mjs';
const answers=[{question:'Offer',answer:'Cosmetic-only display lamp restoration, no electrical work. Service A $50 for 40 minutes, Service B $125 for 110 minutes. No paid ads until 5 actual paying customers. Cash only; email only; 5 hours bench and 2 hours admin per week.',status:'confirmed'},{question:'Budget',answer:'1000 USD total, 300 USD protected reserve. Workshop upgrades require a preliminary allowance.',status:'confirmed'}];
const constraints=extractHardConstraints({answers:answers.map((a,i)=>({...a,id:String(i)}))});
const ctx={language:'en',currency:'USD',answers,businessCountry:'United States',__dlHardConstraints:constraints,confirmedStartupBudget:{amount:1000,currency:'USD'},confirmedProtectedReserve:{amount:300,currency:'USD'},__dlProjectMemory:{serviceCatalog:{services:[{name:'Service A',price:50,serviceMinutes:40,currency:'USD'},{name:'Service B',price:125,serviceMinutes:110,currency:'USD'}]}},brand:{name:'Albany lamp care'},product:{name:'Cosmetic lamp restoration',variants:'Service A $50 (40 minutes); Service B $125 (110 minutes)',pricing:'Cash only'},market:{region:'Albany, NY',audience:'Local collectors'}};
const raw={scheduleReason:'Publish educational content while the workshop is being prepared; avoid paid promotion and only publish operational claims after readiness.',channels:[{name:'Instagram',purpose:'Local educational restoration content.',plan:'Share cosmetic preparation demonstrations and planned service details.'},{name:'Facebook',purpose:'Reach collectors through local community groups.',plan:'Request group permission and share nonbinding educational information.'}],slots:Array.from({length:6},(_,i)=>({day:i*4+1,time:'17:30',timingReason:'Test this reasonable time rather than promise verified results.',topic:`Lamp cosmetic care topic ${i+1}`,channel:i%2?'Facebook':'Instagram',contentType:'Post',headline:`How to care for a display lamp ${i+1}`,script:'Prepare an educational demonstration on a personally owned practice object, describe cosmetic restoration limits, and explain how to ask questions by email.',caption:'Learn about planned cosmetic lamp restoration. The proposed service covers display objects and does not include electrical repairs.',cta:'Email questions or express non-binding interest.',visual:'Use a text graphic explaining the cosmetic scope.'})),campaigns:Array.from({length:3},(_,i)=>({title:'Educational series '+(i+1),goal:'Build local awareness with accurate information.',headline:'Display lamp care basics',copy:'Share practical cosmetic care advice before any confirmed launch.',creative:'Simple graphics with verified educational information.',measurement:'Count useful email questions and expressions of interest.'})),setup:['Prepare an estimate for workshop upgrades','Test the cosmetic restoration process','Prepare email templates and educational content','Confirm readiness before accepting paid appointments'],acquisition:'Build a non-binding email interest list through organic local outreach. No paid ads until 5 actual paying customers; then consider optional paid ads only if cash is available.',effort:{content:30,relations:45,website:5,testing:20},assumptions:['Workshop readiness is not confirmed','No paid promotions are planned before the customer threshold','Opening date is not confirmed']};
const doc=()=>normalizeMarketingOutput(structuredClone(raw),ctx);
const ok={winner:'A',decision:'accept',critical:false,reason:'Reviewed assigned content',corrections:[]};
const issue={path:'strategy.budget',issue:'The $20 campaign testing allocation constitutes paid ads before 5 customers.',evidence:'No paid ads until 5 actual paying customers.'};
const critical={winner:'A',decision:'revise',critical:true,reason:'Unallowed campaign testing spend.',corrections:[{...issue,path:'budget'}]};
let count=0;async function test(label,fn){await fn();console.log('PASS',++count,label);}
const parts=prompt=>JSON.parse(prompt.slice(prompt.lastIndexOf('{"parts":'))).parts;
await test('Marketing packet represents percentage shares and includes confirmed service prices and durations',()=>{
 const packets=marketingAuditPrompts(ctx,doc());const data=packets.flatMap(parts).find(p=>p.section==='strategy').data;
 assert.equal(data.budget,undefined);assert.deepEqual(data.effortAllocationPercent,doc().budget);
 assert.ok(packets.every(p=>p.includes('NOT money')&&p.includes('"price":50')&&p.includes('"serviceMinutes":110')&&Buffer.byteLength(p)<=MAX_MARKETING_JUDGE_PROMPT_BYTES));
});
await test('Compact evidence still includes service catalog and paid-ad threshold',()=>{
 const ps=marketingAuditPrompts(ctx,doc(),{maxBytes:8000,compact:true});assert.ok(ps.every(p=>p.includes('"price":125')&&p.includes('5 actual paying customers')&&Buffer.byteLength(p)<=8000));
});
await test('Packet-local slot path maps to actual global index; exact campaign and named channel paths work',()=>{
 const report=doc(),packet=marketingAuditPrompts(ctx,report).find(p=>parts(p).some(x=>x.section==='slot'&&x.index===3));const local=parts(packet).findIndex(p=>p.section==='slot'&&p.index===3);
 assert.equal(resolveMarketingPacketCorrection({path:`parts[${local}].data.caption`},packet,report).path,'slots.3.caption');
 assert.equal(resolveMarketingPacketCorrection({path:'campaign[1].copy'},packet,report).path,'campaigns.1.copy');
 assert.equal(resolveMarketingPacketCorrection({path:'strategy.channels.Instagram.plan'},packet,report).path,'channels.0.plan');
 assert.equal(resolveMarketingPacketCorrection({path:'parts[999].data.caption'},packet,report).path,'parts.999.data.caption');
});
await test('Effort-only monetary allegation is not a critical violation or an approved verdict',()=>{
 const v=distinguishEffortVerdict(critical,doc());assert.equal(v.critical,false);assert.equal(v.decision,'revise');assert.equal(v.corrections.length,1);
});
await test('A genuine other finding cannot be downgraded along with a false effort allegation',()=>{
 const v={...critical,corrections:[...critical.corrections,{path:'slots.2.caption',issue:'Invented customer testimonial',evidence:'No customers'}]};const mixed=distinguishEffortVerdict(v,doc());assert.equal(mixed.critical,true);assert.deepEqual(mixed.corrections.map(x=>x.path),['slots.2.caption']);assert.equal(mixed.effortNotes.length,1);assert.equal(distinguishEffortVerdict({...critical,decision:'reject'},doc()).critical,true);
});
await test('Selection-only criticism is superseded by complete clean audit, not a second rewrite',async()=>{
 const report=doc();let selection=0;const r=await chooseWinner({stage:'marketing',context:ctx,A:report,B:report,judge:async({prompt})=>{if(prompt.includes('MARKETING SELECTION')){selection++;return critical;}return ok;}});assert.equal(selection,1);assert.equal(r.decision,'accept');assert.equal(r.critical,false);
});
const options=()=>({stage:'marketing',context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,deferMarketingQuality:true,queryOverrides:{marketing:{system:'stub',prompt:()=>'',query:async()=>({report:doc()}),normalize:normalizeMarketingOutput}},fetchFn:async()=>{throw Error('UNEXPECTED_PROVIDER_CALL');}});
await test('Effort false positive completes stage provisionally with notes, no correction calls',async()=>{
 let edits=0;const r=await compareStage({...options(),judgeOverride:async({prompt})=>parts(prompt).some(p=>p.section==='strategy')?{...critical,corrections:[issue]}:ok,revisionOverride:async()=>{edits++;throw Error('unexpected revision');}});assert.equal(edits,0);assert.equal(r.review.mode,'noncritical_deferred_to_final');assert.equal(r.review.judgeVerified,false);assert.equal(r.review.deferredFindings.length,1);assert.deepEqual(r.report.budget,doc().budget);
});
await test('Noncritical notes do not block with final audit enabled',async()=>{
 const r=await compareStage({...options(),judgeOverride:async({prompt})=>parts(prompt).some(p=>p.section==='strategy')?{...critical,critical:false,corrections:[{path:'strategy.acquisition',issue:'Add more practical detail'}]}:ok,revisionOverride:async()=>{throw Error('unexpected revision');}});assert.equal(r.review.mode,'noncritical_deferred_to_final');assert.equal(r.review.deferredFindings[0].path,'acquisition');
});
await test('Unresolved material issue still blocks instead of being deferred',async()=>{
 await assert.rejects(compareStage({...options(),maxJudgeCorrections:0,judgeOverride:async({prompt})=>parts(prompt).some(p=>p.section==='strategy')?{...critical,corrections:[{path:'strategy.acquisition',issue:'Actual prohibited paid promotion',evidence:'No paid ads before 5 paying customers'}]}:ok}),/did not approve/);
});
await test('Missing visual uses existing headline without invented resources, PL and EN',()=>{
 for(const language of ['en','pl']){const r=structuredClone(raw);r.slots[2].visual='';const out=normalizeMarketingOutput(r,{...ctx,language});assert.ok(out.slots[2].visual.includes(r.slots[2].headline));assert.ok(out.slots[2].visual.length>=15);}
});
await test('Real prohibited paid ads remain caught by existing hard gate',()=>{assert.ok(auditHardConstraints({acquisition:'Launch paid ads immediately to acquire the first five customers.'},constraints).length);});
await test('Explicit matching threshold permits future paid ads, not immediate or earlier ads',()=>{
 const c={forbiddenOptions:[{option:'paid_ads',quote:'No paid ads until 5 actual paying customers.'}]};
 assert.equal(auditHardConstraints({plan:'Launch paid ads only after 5 actual paying customers, if sufficient funds are available.'},c).length,0);
 assert.ok(auditHardConstraints({plan:'Launch paid ads after 2 paying customers.'},c).length);
 assert.ok(auditHardConstraints({plan:'Launch paid ads immediately; use paid ads after 5 actual paying customers.'},c).length);
 assert.ok(auditHardConstraints({plan:'Launch paid ads only after 5 actual paying customers.'},{forbiddenOptions:[{option:'paid_ads',quote:'No paid ads.'}]}).length);
});
console.log(`PASS all ${count} Albany marketing hotfix tests.`);
