import assert from 'node:assert/strict';
import {chooseWinner,compareStage} from './comparative_ai.mjs';
import {superviseStructuredStage} from './supervision_engine.mjs';
import {normaliseStageVerdict,stageRevisionFeedback} from './independent_review.mjs';
import {STAGES} from './prejudge_all_stages.mjs';
const accept={winner:'A',decision:'accept',critical:false,reason:'Complete revised draft reviewed.',corrections:[]};
const reject={winner:'A',decision:'revise',critical:true,reason:'Make the task more specific.',corrections:[{path:'missing.imaginary.path',issue:'Replace the generic advice with a concrete verification action.',evidence:'Client requires actionable planning.'}]};
const ctx={language:'en',currency:'USD',answers:[],brand:{name:'Mending Studio'},market:{region:'Eugene',audience:'Local households'},product:{name:'Wool repair service'},planningWeeks:3,finance:{currency:'USD',scenarios:{realistic:{revenue:100,operating:30,cashFlow:20,cumulative:10}}}};
let n=0;const pass=label=>console.log('PASS',++n,label);
// Same semantic contract for all eleven stage types (marketing uses its packet audit).
for(const stage of STAGES){
 const A=stage==='marketing'?{acquisition:'Generic advice about educational outreach.',slots:[],campaigns:[],channels:[],setup:[],assumptions:[]}:{summary:'Generic advice about service planning.'};
 const verdict=await chooseWinner({stage,context:ctx,A,B:null,judge:async()=>reject});
 assert.equal(verdict.judgeVerified,true,stage);assert.equal(verdict.decision,'revise',stage);assert.equal(verdict.corrections[0].issue,reject.corrections[0].issue);assert.match(stageRevisionFeedback(verdict),/not an address/);
 pass('Semantic verdict '+stage);
}
assert.equal(normaliseStageVerdict({...reject,corrections:[{issue:'Clarify the recommendation.'}]}).corrections[0].path,'');
assert.throws(()=>normaliseStageVerdict({...accept,corrections:reject.corrections}),/contradictory/);
assert.throws(()=>normaliseStageVerdict({...accept,critical:true}),/contradictory/);
assert.throws(()=>normaliseStageVerdict({...reject,corrections:[{path:'a'}]}),/incomplete/);
pass('Missing location allowed; contradictory or incomplete substantive verdict rejected');
// Stages 01–05 share the real supervision loop; the producer and its schema validator are injected here.
for(const stage of STAGES.slice(0,5)){
 const first=stage==='idea'?{done:false,questions:[{prompt:'What resources are available for this project?'}]}:{summary:'Generic advice about service planning.'};
 const next=stage==='idea'?{done:false,questions:[{prompt:'Which tools are already owned by the business?'}]}:{summary:'Check available tools and record the confirmed equipment list.'};
 let generated=0,reviewed=0;
 const result=await superviseStructuredStage({stage,context:ctx,validate:()=>{},produce:async(feedback,previous)=>{
  generated++;if(generated===1)return{report:structuredClone(first)};
  assert.deepEqual(previous,first);assert.match(feedback,/concrete verification action/);return{report:structuredClone(next)};
 },review:async(args)=>chooseWinner({...args,judge:async()=>++reviewed===1?reject:accept})});
 assert.equal(generated,2);assert.equal(reviewed,2);assert.equal(result.review.judgeVerified,true);assert.deepEqual(result.report,next);pass('Full producer feedback loop '+stage);
}
const text='Verify the required resources with reliable evidence before proceeding.';
const launch={phases:Array.from({length:3},(_,i)=>({title:'Preparation phase '+i,desc:text,goal:'Document a realistic plan before trading.'})),weeks:Array.from({length:3},(_,i)=>({week:i+1,title:'Preparation period '+i,objective:text,tasks:['Review the planned service requirements','Document confirmed resources and test steps'],deliverable:'Written record of planned preparations.',dependency:i?'Complete week '+i+' preparation.':'No prerequisites'})),firstSaleWeek:null,prelaunch:Array(4).fill(text),checklist:Array.from({length:6},(_,i)=>({name:'Requirement '+i,desc:text})),resources:Array.from({length:4},(_,i)=>({name:'Resource '+i,desc:text})),formal:text,risks:Array(4).fill('Availability of resources must be verified before committing.'),startingAdvice:'Generic advice about service planning.'};
const reality={headline:'Evaluate the business plan',summary:'Generic advice about service planning.',findings:Array.from({length:4},(_,i)=>({issue:'Unverified planning assumption '+i,evidence:'The available data are planning estimates.',severity:'medium',action:text})),nextSteps:Array(3).fill(text)};
const opt={headline:'Options for a cautious test',summary:'Generic advice about service planning.',levers:Array.from({length:3},(_,i)=>({change:'Compare an optional process '+i,why:text,test:'Test the proposed option before making a decision.',tradeoff:'Changes require additional time and verification.'})),profitability:'Recalculate the financial assumptions before adopting any option.',constraints:Array(3).fill(text)};
const stepNames=['Collect tool inventory','Check local requirements','Prepare service instructions','Test a sample repair','Document handling process','Measure customer interest'];
const guide={headline:'Practical implementation guide',summary:'Generic advice about service planning.',firstAction:'Check available equipment and document the results.',steps:stepNames.map((title,i)=>({title,how:[
 'List the equipment available for inspection and record any missing items in a written inventory.',
 'Review the applicable registration requirements with a qualified local adviser and note the relevant decisions.',
 'Write clear instructions for the proposed wool repair service, including limitations and handling precautions.',
 'Use a sample garment to evaluate repair methods and record the measured duration and observations.',
 'Prepare a written intake and handover procedure for items, with an explicit confirmation of the condition.',
 'Ask prospective customers about their needs using a short survey and record their responses without promises.'
 ][i],result:['A complete written inventory of confirmed equipment.','A documented list of applicable requirements.','A service instruction sheet with clearly defined limits.','Recorded sample repair observations and time.','A documented garment intake and handover procedure.','A summary of feedback from prospective customers.'][i],dependsOn:i?'Complete step '+i:'No prerequisites'})),checkpoints:['Review resource availability and gaps.','Check measured repair quality and timing.','Confirm that the proposed process is ready for testing.']};
for(const [stage,draft] of Object.entries({launch,reality,optimization:opt,guide})){
 const next=structuredClone(draft);const field=stage==='launch'?'startingAdvice':'summary';next[field]='Check available tools and record the confirmed equipment list before proceeding.';
 let produced=0,revised=0,reviewed=0;
 const result=await compareStage({stage,context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,fetchFn:async(_url,options)=>{
  const prompt=JSON.parse(options.body).contents[0].parts[0].text;produced++;
  const repair=prompt.includes('concrete verification action');
  if(repair){revised++;assert.match(prompt,/Generic advice about service planning/);assert.match(prompt,/missing\.imaginary\.path/);}
  return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(repair?next:draft)}]}}]});
 },judgeOverride:async()=>++reviewed===1?reject:accept});
 assert.equal(revised,1,stage);assert.equal(reviewed,2,stage);assert.equal(result.report[field],next[field]);assert.equal(result.review.judgeVerified,true);pass('Original producer + original stage validator '+stage);
}
// v55: early-stage conservative recovery gets a fresh context, no rejected draft.
for(const lang of ['pl','en'])for(const stage of ['market','model','product','brand']){
 const t=lang==='en'?['Demand is guaranteed without evidence.','Test actual demand by contacting prospective customers before making an investment.']:['Popyt jest gwarantowany bez dowodów.','Zweryfikuj rzeczywisty popyt przez rozmowy z potencjalnymi klientami przed inwestycją.'];
 let produced=0,reviewed=0;
 const result=await superviseStructuredStage({stage,context:{language:lang},validate:()=>{},produce:async(feedback,previous)=>{
  produced++;if(produced===3){assert.match(feedback,/FRESH CONSERVATIVE RECOVERY/);assert.equal(previous,null);return {report:{summary:t[1]}};}
  return {report:{summary:t[0]}};
 },review:async()=>({...((++reviewed===1)?reject:accept),judgeVerified:true})});
 assert.equal(produced,3);assert.equal(reviewed,2);assert.equal(result.report.summary,t[1]);assert.ok(result.review.corrections.some(a=>a.type==='conservative_recovery'));pass('Fresh conservative recovery '+lang+' '+stage);
}
// All ordinary stages using the real deep normalizers and Gemini transport.
for(const [stage,draft] of Object.entries({launch,reality,optimization:opt,guide})){
 const next=structuredClone(draft);const field=stage==='launch'?'startingAdvice':'summary';next[field]='Check available tools and record the confirmed equipment list before proceeding.';
 let fresh=0,reviewed=0,ordinary=0;
 const result=await compareStage({stage,context:ctx,apiKey:'fixture',primaryModel:'stub',reserve:()=>true,fetchFn:async(_url,options)=>{
  const prompt=JSON.parse(options.body).contents[0].parts[0].text;
  const recovering=prompt.includes('FRESH CONSERVATIVE RECOVERY');
  if(recovering){fresh++;assert.ok(!prompt.includes('Generic advice about service planning.'));}
  else if(prompt.includes('missing.imaginary.path'))ordinary++;
  return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(recovering?next:draft)}]}}]});
 },judgeOverride:async()=>++reviewed===1?reject:accept});
 assert.equal(fresh,1,stage);assert.equal(ordinary,1,stage);assert.equal(reviewed,2,stage);assert.equal(result.report[field],next[field]);assert.equal(result.review.judgeVerified,true);pass('Fresh recovery through original normalizer '+stage);
}
// Recovery remains a validation path, not a way around failed reviews.
let recoveryReviews=0,recoveryCalls=0;
await assert.rejects(superviseStructuredStage({stage:'model',context:{language:'en'},validate:()=>{},produce:async()=>({report:{summary:'The same unsupported claim.'}}),review:async()=>{recoveryReviews++;return{...reject,judgeVerified:true};}}),/AI_LOOP_NO_PROGRESS/);
assert.equal(recoveryReviews,1);pass('Repeated draft is never charged a second review');
await assert.rejects(superviseStructuredStage({stage:'model',context:{language:'en'},validate:()=>{},produce:async()=>{recoveryCalls++;return{report:{summary:'A different draft '+recoveryCalls}};},review:async()=>({...reject,judgeVerified:true})}),/did not approve/);
assert.equal(recoveryCalls,4);pass('Persistent critical rejection still fails closed after one fresh attempt');
// Marketing and finance use real producer transport in TESTY_PROVIDENCE_SLOT8 and TESTY_FINANCE_SERVICE_INCREMENTAL.
let tries=0;
await assert.rejects(superviseStructuredStage({stage:'idea',context:ctx,maxCorrections:2,validate:()=>{},produce:async()=>({report:{done:false,questions:[{prompt:'Repeated generic question?'}]}}),review:async()=>{tries++;return{...reject,judgeVerified:true};}}),/AI_LOOP_NO_PROGRESS/);
assert.equal(tries,1);pass('No progress still stops the loop; no unapproved report');
console.log(`PASS all ${n} stage protocol checks.`);
