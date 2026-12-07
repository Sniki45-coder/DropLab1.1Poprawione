import assert from 'node:assert/strict';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {applyFinalPatches,repairGate,acceptedRepair,runTargetedRepair,runQualityRequests,qualityIssue} from './targeted_repair.mjs';
const x=syntheticCompletedProject();
for(const sc of Object.values(x.finance.plan.scenarios)){sc.monthly=sc.monthly.map((m,i)=>({...m,cashVariable:m.variable,cashFlow:m.operating,cumulative:-1200+(i+1)*125}));sc.cumulative=300;}
x.deepStages.guide.report.summary="Resolve the calculated funding gap of 350 USD before first sale.";
const s=snapshotWithProjectMemory({language:'en',businessCountry:x.meta.businessCountry,finalizedAt:x.meta.generatedAt,stageApproved:true,questions:x.idea.questions,answers:x.idea.answers,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true},productDevelopment:{...x.product,approved:true},brandDevelopment:{...x.brand,approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{...x.finance,completed:true},businessLaunch:{...x.launch,completed:true},deepStages:x.deepStages});
const path='productDevelopment.draft.description',before=s.productDevelopment.draft.description,after='Repair services for household ceramics, subject to inspection.';
const issues=[{path,reason:'Clarify scope',evidence:'Local ceramic repair service'}],proposal={patches:[{path,before,after}]};
const candidate=applyFinalPatches(s,issues,proposal);assert.equal(candidate.productDevelopment.draft.description,after);assert.equal(s.productDevelopment.draft.description,before);assert.deepEqual(candidate.answers,s.answers);assert.deepEqual(candidate.financialPlanning,s.financialPlanning);assert.ok(candidate.projectProvenance.pendingImpacts.length);
for(const p of [{path:'answers.starting_budget.value',before:'1500 USD',after:'5000 USD'},{path:'brandDevelopment.name',before:'Madison Mended',after:'New Brand'},{path,before,after:'100 USD repair'},{path,before:'stale',after},{path:'productDevelopment.draft.__proto__.evil',before:'x',after:'y'}])assert.throws(()=>applyFinalPatches(s,[{path:p.path}],{patches:[p]}));
assert.throws(()=>applyFinalPatches(s,[],proposal));
const gate=repairGate(candidate);console.log('fixture blocking codes',gate.issues.filter(i=>i.severity==='blocking').map(i=>i.code));
assert.equal(gate.blocked,false);assert.ok(gate.pending.length);
const accepted={version:1,approved:true,decision:'accept',issues:[],hash:'test'};assert.throws(()=>acceptedRepair(candidate,{approved:false},gate));
assert.equal(acceptedRepair(candidate,accepted,gate).projectProvenance.pendingImpacts.length,0);
const verdict={approved:false,issues,decision:'revise'};let calls=0;
const result=await runTargetedRepair({snapshot:s,verdict,produce:async()=>{calls++;return proposal},review:async()=>({pdf:Buffer.from('fixture'),verdict:accepted})});assert.equal(result.approved,true);assert.equal(calls,1);
calls=0;const repeat=await runTargetedRepair({snapshot:s,verdict,produce:async()=>{calls++;return proposal},review:async()=>({verdict})});assert.equal(repeat.approved,false);assert.equal(calls,1);
console.log('PASS repair isolation, protected facts/finance/name, dependency re-review, approval and repeated error stop');

const qualityRaw={winner:'A',decision:'revise',critical:false,corrections:[{path,issue:'Clarify scope',evidence:'Local ceramic repair service'}]};
assert.equal(qualityIssue(qualityRaw).path,path);assert.equal(qualityIssue({...qualityRaw,critical:true}),null);
let reserved=0;let requests=0;const initial={approved:true,snapshot:s,verdict:accepted,pdf:Buffer.from('original')};
const improved=await runQualityRequests({initial,reserve:async()=>++reserved<=3,request:async()=>{requests++;return qualityRaw;},produce:async()=>proposal,review:async()=>({pdf:Buffer.from('improved'),verdict:accepted})});
assert.equal(improved.snapshot.productDevelopment.draft.description,after);assert.equal(requests,2);assert.equal(reserved,2); // repeat path stopped
const unchanged=await runQualityRequests({initial,reserve:async()=>false,request:async()=>{throw Error('must not call')},produce:async()=>proposal,review:async()=>({verdict:accepted})});assert.equal(unchanged,initial);
const failed=await runQualityRequests({initial,reserve:async()=>true,request:async()=>qualityRaw,produce:async()=>proposal,review:async()=>({verdict})});assert.equal(failed,initial);
const paths=['productDevelopment.draft.description','productDevelopment.draft.delivery','productDevelopment.draft.resources'];let q=0;
const capped=await runQualityRequests({initial,reserve:async()=>true,request:async()=>({...qualityRaw,corrections:[{...qualityRaw.corrections[0],path:paths[q++]}]}),produce:async(input)=>{const t=JSON.parse(input).targets[0];return {patches:[{path:t.path,before:t.before,after:t.before+' (verify before launch)'}]};},review:async()=>({verdict:accepted,pdf:Buffer.from('quality')})});assert.equal(q,3);assert.notEqual(capped.snapshot,s);
console.log('PASS optional quality quota, duplicate target, rollback, critical separation, three-request cap');
