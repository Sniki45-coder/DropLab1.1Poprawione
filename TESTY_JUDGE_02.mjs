import assert from 'node:assert/strict';
import {superviseStructuredStage,superviseIdeaBatch,assertedApproval} from './supervision_engine.mjs';
import {auditLegalAssurances,auditOutputLanguage,auditOptimizationProjections,auditLaunchSalesReadiness} from './semantic_guards.mjs';
import {filterRelevantResearchSources} from './research_relevance.mjs';
import {enforceStageIntegrity} from './integrity_engine.mjs';
import fs from 'node:fs';
let count=0;
async function check(name,run){await run();console.log('PASS',++count,name);}
await check('Independent judge supervises each early stage through internal revisions',async()=>{
 for(const stage of ['idea','market','model','product','brand']){
  let produced=0,reviewed=0;
  const result=await superviseStructuredStage({stage,context:{language:'en'},maxCorrections:2,produce:async repair=>({report:{headline:repair?'Correctly revised stage answer':'Unverified claim'}}),validate:()=>{},review:async ({A})=>({judgeVerified:true,decision:++reviewed===1?'revise':'accept',critical:false,reason:'Correct one claim',corrections:[{path:'headline',issue:'Unverified claim'}],judgeProvider:'gemini'})});
  assert.equal(result.review.judgeVerified,true);assert.equal(result.review.corrections.length,1);
  assert.match(result.report.headline,/Correctly revised/);
 }
});
await check('Unreachable judge is never interpreted as approval',async()=>{
 await assert.rejects(superviseStructuredStage({stage:'product',context:{},produce:async()=>({report:{name:'Good'}}),validate:()=>{},review:async()=>({judgeVerified:false,decision:'accept',reason:'HTTP 402'})}),/unavailable/);
 assert.throws(()=>assertedApproval({judgeVerified:false,decision:'accept'},'market'),/not available/);
});
await check('Unresolved noncritical errors stop after a distinct recovery returns identical output',async()=>{
 let calls=0;
 await assert.rejects(superviseStructuredStage({stage:'brand',context:{},produce:async()=>{calls++;return{report:{name:'Bad promise'}};},validate:()=>{},review:async()=>({judgeVerified:true,decision:'revise',critical:false,reason:'Unverified',corrections:[{path:'name',issue:'Unsupported fact'}]})}),/AI_LOOP_NO_PROGRESS/);
 assert.equal(calls,3); // one fresh strategy, then stop; no redundant judge review
});
await check('Deterministic stage gate triggers internal regeneration',async()=>{
 let calls=0;
 const result=await superviseStructuredStage({stage:'model',context:{},produce:async repair=>({report:{claim:repair?'Acceptable':'Invalid'}}),validate:x=>{calls++;if(x.claim==='Invalid')throw Error('Unapproved claimed employee.');},review:async()=>({judgeVerified:true,decision:'accept',critical:false,reason:'Checked',judgeProvider:'gemini'})});
 assert.equal(result.report.claim,'Acceptable');assert.equal(result.review.corrections[0].type,'deterministic_repair');assert.equal(calls,3);
});
await check('Discovery questions are independently reviewed',async()=>{
 let n=0;
 const result=await superviseIdeaBatch({context:{language:'en'},produce:async()=>({questions:[{id:'q',prompt:'What is your budget?'}]}),review:async()=>({judgeVerified:true,decision:'accept',critical:false,judgeProvider:'gemini'})});
 assert.equal(result.questions.length,1);assert.equal(result.review.judgeVerified,true);
});
await check('Reject mismatched industry research, retain relevant wheel truing source',async()=>{
 const context={answers:[{id:'idea_description',value:'Bicycle wheel truing service in Minneapolis with spoke repair.'}]};
 const result=filterRelevantResearchSources([
 {title:'Top SEO agencies',url:'https://example.com/seo',snippet:'How to start a marketing plan for small business'},
 {title:'Bike wheel spoke replacement in Minneapolis',url:'https://example.com/wheels',snippet:'Bicycle wheel truing and repair service'},
 {title:'Sushi lunch guide',url:'https://example.com/sushi',snippet:'Rice dishes in Minnesota'}],context);
 assert.equal(result.length,1);assert.match(result[0].title,/Bike/);
});
await check('Legal documents cannot be presented as complete immunity',async()=>{
 assert.equal(auditLegalAssurances({summary:'A signed waiver eliminates all liability.'}).length,1);
 assert.equal(auditLegalAssurances({summary:'A signed waiver does not eliminate all liability.'}).length,0);
});
await check('Optimisation numerical outcomes must be deterministic and grounded',async()=>{
 const finance={scenarios:{realistic:{revenue:1000,operating:200}}};
 assert.equal(auditOptimizationProjections({profitability:'After optimisation profits will increase to $9999',levers:[]},finance).length,1);
 assert.equal(auditOptimizationProjections({profitability:'Potential improvement requires testing; calculate again after real conversion data.',levers:[]},finance).length,0);
});
await check('Guard English output against strong Polish fragments',async()=>{
 assert.equal(auditOutputLanguage({headline:'A successful bicycle wheel truing service in Łódź'},'en').length,0);
 assert.equal(auditOutputLanguage({caption:'Reel / krótkie wideo for a new business'},'en').length,1);
});
await check('Launch schedule cannot put paid sales before first sales week',async()=>{
 assert.equal(auditLaunchSalesReadiness({firstSaleWeek:5,weeks:[{week:3,title:'Start taking paid orders',tasks:['Charge customers']}] }).length,1);
 assert.equal(auditLaunchSalesReadiness({firstSaleWeek:5,weeks:[{week:3,title:'Build a waitlist',tasks:['Test a free interest survey']}] }).length,0);
});
await check('Currency and legal guard applies inside stage enforcement',async()=>{
 assert.throws(()=>enforceStageIntegrity('guide',{headline:'A waiver eliminates all liability.'},{}),/semantic gate/);
 assert.throws(()=>enforceStageIntegrity('product',{description:'Pay £999 in London'},{currency:'USD'}),/B016/);
});
await check('Web frontend preserves early stage review results and allows longer requests',async()=>{
 const src=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.ok(src.includes('ideaJudgeReviews'));
 assert.ok(src.includes('m.analysis={fingerprint,generatedAt:')&&src.includes('review:payload.review||null'));
 assert.ok(src.includes('signal:AbortSignal.timeout(420000)'));
});
console.log(`PASS all ${count} Judge Engine #02 tests.`);
