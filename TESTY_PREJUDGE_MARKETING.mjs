/** DROP LAB v5.26.12 — isolated Providence pre-judge regression suite. */
import assert from 'node:assert/strict';
import {auditMarketingPrejudge,assertMarketingPrejudgeClear,marketingReadiness} from './marketing_prejudge.mjs';
import {normalizeMarketingOutput} from './marketing_ai.mjs';
import {compareStage} from './comparative_ai.mjs';
const context={language:'en',currency:'USD',businessCountry:'United States',answers:[{question:'Is the business already operating?',answer:'No',status:'client_answer'},{question:'Bookings active?',answer:'Not accepting appointments yet. No booking system.',status:'client_answer'}],__dlHardConstraints:{noOperatingShop:true,noBookingsBeforeReady:true},brand:{name:'Providence Wheel Lab'},product:{name:'Wheel truing'},market:{region:'Providence, Rhode Island',audience:'Local cyclists'}};
const doc=()=>normalizeMarketingOutput({
 scheduleReason:'Show educational content before the business launches. Only propose bookings after readiness and a tested process are confirmed.',
 channels:[{name:'Instagram',purpose:'Local educational content about bicycle safety.',plan:'Show wheel inspection tips and prelaunch preparation.'},{name:'Facebook',purpose:'Reach local cycling groups.',plan:'Answer questions about proposed services after preparation.'}],
 slots:Array.from({length:10},(_,i)=>({day:i*3+1,time:'17:30',timingReason:'Test this reasonable time rather than promise verified results.',topic:`Inspecting wheel runout, part ${i+1}`,channel:i%2?'Facebook':'Instagram',contentType:'Reel',headline:`How to inspect wheel truing part ${i+1}`,script:'Show a wheel on a truing stand, demonstrate inspection steps, and explain why safe maintenance requires checking each spoke.',caption:`Educational content about wheel inspection part ${i+1}. We plan to share service details only once the workshop is confirmed ready.`,cta:'Ask us a wheel maintenance question in the comments.',visual:'Close up shots of a wheel, spokes and mechanical inspection.'})),
 campaigns:Array.from({length:3},(_,i)=>({title:'Wheel knowledge '+(i+1),goal:'Build local awareness with accurate instructions.',headline:'Wheel-truing basics',copy:'Educational advice for cyclists preparing for future service choices.',creative:'Pictures of wheels and tools in an educational presentation.',measurement:'Count useful questions and responses.'})),
 setup:['Confirm access to the intended workspace','Test the proposed service process and safety','Prepare templates and educational content','Confirm booking readiness before promoting appointments'],
 acquisition:'Share relevant educational posts before launch; publish booking links only when the operation and booking system are confirmed ready.',effort:{content:45,relations:25,website:20,testing:10},assumptions:['Business is not operating','Bookings are unavailable','Opening date is not confirmed']
},context);
let count=0;
async function test(label,fn){await fn();console.log('PASS',++count,label);}
await test('Pre-judge does not turn AI model suggestions into confirmed operating facts',()=>{
 const ctx={...context,answers:[],__dlHardConstraints:{},businessModel:{resources:'Operating workshop, open to public'},brand:{name:'Active Wheels'}};
 assert.equal(marketingReadiness(ctx).operatingConfirmed,false);
});
await test('Customer explicitly says no, operating and booking both unconfirmed',()=>{
 const state=marketingReadiness(context);
 assert.equal(state.operatingConfirmed,false);assert.equal(state.bookingsConfirmed,false);
});
await test('Catches false active-service claim in first audited marketing part',()=>{
 const draft=doc();draft.slots[0].script='We currently provide wheel truing services to local cyclists. Book a repair and visit our working shop for support and advice.';
 const findings=auditMarketingPrejudge(draft,context).findings;
 assert.ok(findings.some(x=>x.path==='slots.0.script'&&x.issue.includes('operating')));
});
await test('Catches future-incompatible booking in publication 8 by exact zero-based path',()=>{
 const draft=doc();draft.slots[7].caption='Book your wheel-truing appointment now; we are accepting reservations today and can offer our complete local service.';
 const found=auditMarketingPrejudge(draft,context).findings;
 assert.ok(found.some(x=>x.path==='slots.7.caption'&&!x.path.includes('slots.8.')));
});
await test('Legacy disclaimer cannot silently disguise a false advertising claim',()=>{
 const draft=doc();draft.slots[7].caption='[Conditional draft — publish this claim only after verifying it; otherwise remove the claim.] We are now open and accepting reservations for wheel repairs.';
 assert.ok(auditMarketingPrejudge(draft,context).findings.some(x=>x.path==='slots.7.caption'));
});
await test('Does not block education, conditional future offers, or truthful no-booking copy',()=>{
 const draft=doc();draft.slots[0].caption='We plan to offer wheel truing after the workshop launch and booking verification. We are not accepting bookings yet.';
 assert.equal(auditMarketingPrejudge(draft,context).findings.length,0);
});
await test('Explicit confirmation of operations and booking permits operational offers',()=>{
 const c={...context,__dlHardConstraints:{},answers:[{question:'Is your business currently operating?',answer:'Yes',status:'client_answer'},{question:'Are you accepting bookings?',answer:'Yes',status:'client_answer'}]};
 const draft=doc();draft.slots[1].caption='We offer precise wheel truing. Book your appointment now and visit our workshop in Providence.';
 assert.equal(marketingReadiness(c).operatingConfirmed,true);
 assert.equal(marketingReadiness(c).bookingsConfirmed,true);
 assert.equal(auditMarketingPrejudge(draft,c).findings.length,0);
});
await test('Booking remains unconfirmed even if operations are confirmed but booking not verified',()=>{
 const c={...context,__dlHardConstraints:{},answers:[{question:'Are you already operating?',answer:'Yes',status:'client_answer'}]};
 const draft=doc();draft.slots[1].caption='Book your wheel truing appointment now and come in for dedicated service in the shop.';
 assert.equal(marketingReadiness(c).operatingConfirmed,true);
 assert.equal(marketingReadiness(c).bookingsConfirmed,false);
 assert.ok(auditMarketingPrejudge(draft,c).findings.some(x=>x.path==='slots.1.caption'));
});
await test('Unverified partner and guarantee remain blocked even when business is confirmed open',()=>{
 const c={...context,__dlHardConstraints:{},answers:[{question:'Operating?',answer:'Yes',status:'client_answer'}]};
 const draft=doc();draft.campaigns[0].copy='We are officially partnered with a local manufacturer, with guaranteed results for every bike rider.';
 assert.ok(auditMarketingPrejudge(draft,c).findings.some(x=>x.path==='campaigns.0.copy'));
});
await test('Unconfirmed workshop equipment and exact launch dates require customer proof',()=>{
 const draft=doc();
 draft.slots[0].caption='Our workshop is already ready for wheel truing in Providence. Contact the team for more information about the project.';
 draft.slots[1].caption='We have all the equipment ready in place for wheel repair. Find out what this could mean for local riders.';
 draft.campaigns[1].headline='Grand opening on December 15';
 const paths=auditMarketingPrejudge(draft,context).findings.map(x=>x.path);
 assert.ok(paths.includes('slots.0.caption'));assert.ok(paths.includes('slots.1.caption'));assert.ok(paths.includes('campaigns.1.headline'));
});
await test('True client confirmation of owned space and equipment allows grounded factual claims',()=>{
 const c={...context,__dlHardConstraints:{},answers:[{question:'Owned resources',answer:'I have a dedicated workshop and I have all equipment ready for wheel repairs.',status:'client_answer'}]};
 const state=marketingReadiness(c);
 assert.equal(state.workspaceConfirmed,true);assert.equal(state.equipmentConfirmed,true);
 const draft=doc();draft.slots[0].caption='Our workshop is already ready for wheel truing in Providence. Contact the team for more information about the project.';
 draft.slots[1].caption='We have all the equipment ready in place for wheel repair. Find out what this could mean for local riders.';
 assert.equal(auditMarketingPrejudge(draft,c).findings.length,0);
});
await test('A first negated example cannot hide a later actual false claim in the same caption',()=>{
 const draft=doc();draft.slots[7].caption='Do not say we are now open. We are now open. Book your wheel repair appointment now while early places remain available.';
 assert.ok(auditMarketingPrejudge(draft,context).findings.some(x=>x.path==='slots.7.caption'));
});
await test('Pre-judge repairs before any independent judge request and judge sees complete corrected plan',async()=>{
 const draft=doc();draft.slots[0].script='We are now open and provide repair services to riders who visit our working shop today. We will explain all our methods on camera.';
 draft.slots[7].caption='Book your wheel repair appointment now! We are accepting reservations today from all cyclists in our neighborhood.';
 let repairs=0,judgeCalls=0,seenEighth=false;
 const output=await compareStage({stage:'marketing',context,apiKey:'fixture',primaryModel:'primary',secondaryModel:'secondary',reserve:()=>true,
  queryOverrides:{marketing:{system:'stub',prompt:()=>'',query:async(_,opts)=>{if(opts.modelName==='secondary')throw Error('HTTP 402');return{report:structuredClone(draft)};},normalize:normalizeMarketingOutput}},
  revisionOverride:async({report,corrections})=>{
   repairs++;
   const corrected=structuredClone(report);
   for(const issue of corrections){
    if(issue.path==='slots.0.script')corrected.slots[0].script='Demonstrate wheel inspection in a studio setup, outline the proposed service, and explain that service opening details will follow after operational readiness is confirmed.';
    if(issue.path==='slots.7.caption')corrected.slots[7].caption='Learn how bicycle wheels are kept straight and safe. We plan to share booking details only after the workshop and service process are confirmed ready.';
   }
   return corrected;
  },
  judgeOverride:async({prompt})=>{
   judgeCalls++;
   assert.ok(!prompt.includes('We are now open and provide repair services'));
   assert.ok(!prompt.includes('Book your wheel repair appointment now!'));
   if(prompt.includes('"publicationId":"SLOT-008"'))seenEighth=true;
   return{winner:'A',decision:'accept',critical:false,reason:'Reviewed corrected marketing content',corrections:[]};
  }});
 assert.ok(repairs>=1);assert.ok(judgeCalls>=1);assert.ok(seenEighth);
 assert.equal(output.review.judgeVerified,true);assert.ok(output.review.preJudge.checked);assert.ok(output.review.preJudge.findingsProcessed>=2);assertMarketingPrejudgeClear(output.report,context);
});
await test('Failed internal repairs do NOT allow a judge call or stage approval',async()=>{
 const draft=doc();draft.slots[7].caption='Book your appointment now! We are accepting reservations today in Providence and operating a fully open business.';
 let judgeCalls=0;
 await assert.rejects(compareStage({stage:'marketing',context,apiKey:'fixture',primaryModel:'primary',secondaryModel:'secondary',reserve:()=>true,
  queryOverrides:{marketing:{system:'stub',prompt:()=>'',query:async(_,opts)=>{if(opts.modelName==='secondary')throw Error('HTTP 402');return{report:structuredClone(draft)};},normalize:normalizeMarketingOutput}},
  revisionOverride:async({report})=>report,judgeOverride:async()=>{judgeCalls++;return{winner:'A',decision:'accept',corrections:[]};}}),/Pre-Judge Validation/);
 assert.equal(judgeCalls,0);
});
await test('Judge revision cannot re-introduce false booking; pre-judge rechecks before new judge audit',async()=>{
 const draft=doc();let rounds=0,prejudgeFixes=0;
 const output=await compareStage({stage:'marketing',context,apiKey:'fixture',primaryModel:'primary',secondaryModel:'secondary',reserve:()=>true,
  queryOverrides:{marketing:{system:'stub',prompt:()=>'',query:async(_,opts)=>{if(opts.modelName==='secondary')throw Error('HTTP 402');return{report:structuredClone(draft)};},normalize:normalizeMarketingOutput}},
  judgeOverride:async({prompt})=>{
   rounds++;
   assert.ok(!prompt.includes('Book your wheel repair appointment now'));
   if(rounds===1)return{winner:'A',decision:'revise',critical:true,reason:'CTA needs clearer scope.',corrections:[{path:'slots.2.cta',issue:'Make CTA scoped to the offer.',evidence:'Client draft'}]};
   return {winner:'A',decision:'accept',critical:false,reason:'Reviewed corrected plan',corrections:[]};
  },
  revisionOverride:async({report,corrections})=>{
   const patched=structuredClone(report);
   if(corrections.some(c=>c.path==='slots.2.cta'))patched.slots[2].cta='Book your wheel repair appointment now';
   else if(corrections.some(c=>c.path==='slots.2.cta'&&c.issue.includes('Pre-Judge'))){throw Error('ordering');}
   // The pre-judge calls the same editor again to remove the newly created claim.
   if(corrections.some(c=>c.issue.includes('Pre-Judge'))){patched.slots[2].cta='Ask about future booking availability after the service launch.';prejudgeFixes++;}
   return patched;
  }});
 assert.equal(rounds,2);assert.equal(prejudgeFixes,1);assert.equal(output.review.judgeVerified,true);
});
console.log(`PASS all ${count} deterministic pre-judge tests.`);
// A fresh conservative draft after an identical rejected marketing revision.
{
 const first=doc(),second=structuredClone(first);second.acquisition='Before launch, test interest with an educational post and document inquiries; do not imply operating availability.';
 let fresh=0,ordinary=0,judges=0;
 const result=await compareStage({stage:'marketing',context,apiKey:'fixture',primaryModel:'first',secondaryModel:'second',reserve:()=>true,
  queryOverrides:{marketing:{system:'stub',prompt:()=>'',normalize:normalizeMarketingOutput,query:async c=>{
   if(c.__dlJudgeRepair?.includes('FRESH CONSERVATIVE RECOVERY')){fresh++;assert.equal(c.__dlPreviousDraft,undefined);return{report:structuredClone(second)};}
   if(c.__dlJudgeRepair)throw Error('Unexpected whole-stage revision for an editable field');return{report:structuredClone(first)};
  }}},revisionOverride:async({report,corrections})=>{ordinary++;assert.deepEqual(corrections.map(c=>c.path),['acquisition']);return report;},judgeOverride:async()=>{
   // Marketing packets may be reviewed independently; only the initial draft is rejected.
   judges++;return fresh?{winner:'A',decision:'accept',critical:false,reason:'Reviewed conditional marketing.',corrections:[]}:{winner:'A',decision:'revise',critical:true,reason:'Clarify the outreach plan.',corrections:[{path:'acquisition',issue:'Make the test actionable.'}]};
  }});
 assert.equal(fresh,1);assert.equal(ordinary,1);assert.equal(result.report.acquisition,second.acquisition);assert.equal(result.review.judgeVerified,true);assert.ok(judges>=2);
 console.log('PASS marketing bounded fresh recovery, same original schema and review');
}
