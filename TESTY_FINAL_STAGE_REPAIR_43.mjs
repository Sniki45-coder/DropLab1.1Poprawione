import assert from 'node:assert/strict';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {runFinalStageRepair,runFinalStageQuality,finalIssueStage} from './final_stage_repair.mjs';
import {auditFinalPacket,finalAuditPacket,deterministicFinalGate} from './final_pdf_judge.mjs';
const accepted={version:1,approved:true,decision:'accept',issues:[],hash:'test'};
const rejected=issues=>({approved:false,decision:'revise',issues});
function fixture(lang){const x=syntheticCompletedProject();for(const sc of Object.values(x.finance.plan.scenarios)){sc.monthly=sc.monthly.map((m,i)=>({...m,cashVariable:m.variable,cashFlow:m.operating,cumulative:-1200+(i+1)*125}));sc.cumulative=300;}x.deepStages.guide.report.summary='Resolve the calculated funding gap of 350 USD before first sale.';
 return snapshotWithProjectMemory({language:lang,businessCountry:x.meta.businessCountry,finalizedAt:x.meta.generatedAt,stageApproved:true,questions:x.idea.questions,answers:x.idea.answers,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true},productDevelopment:{...x.product,approved:true},brandDevelopment:{...x.brand,approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{...x.finance,completed:true},businessLaunch:{...x.launch,completed:true},deepStages:x.deepStages});}
for(const lang of ['en','pl']){
 const s=fixture(lang),original=structuredClone(s),after=lang==='pl'?'Najpierw zweryfikuj zainteresowanie klientów.':'Verify demand before investing.';
 const issues=[{path:'S06',stage:6,reason:'Clarify acquisition.',evidence:'Not an exact quotation'},{path:'S04',stage:4,reason:'Clarify scope.',evidence:'No exact match'}];
 const diag=[];let calls=0,reviews=0;
 const produce=async prompt=>{calls++;const p=JSON.parse(prompt);assert.equal(p.facts.language,lang);assert.ok(Buffer.byteLength(prompt)<=26000);assert.ok(p.issues.length);return {texts:p.sections.map(x=>['acquisition','description'].includes(x.section)?after:x.text)};};
 const review=async(candidate,gate)=>{reviews++;assert.equal(gate.blocked,false);assert.ok(gate.pending.length);assert.equal(candidate.marketingStrategy.plan.acquisition,after);assert.equal(candidate.productDevelopment.draft.description,after);return {verdict:accepted,pdf:Buffer.from('fixture')};};
 const result=await runFinalStageRepair({snapshot:s,verdict:rejected(issues),produce,review,onDiagnostic:d=>diag.push(d)});assert.equal(result.approved,true);assert.equal(calls,2);assert.equal(reviews,1);assert.deepEqual(result.snapshot.answers,s.answers);assert.deepEqual(result.snapshot.financialPlanning,s.financialPlanning);assert.equal(result.snapshot.brandDevelopment.name,s.brandDevelopment.name);assert.deepEqual(s,original);assert.equal(result.snapshot.projectProvenance.pendingImpacts.length,0);assert.ok(diag.some(x=>x.code==='FINAL_REPAIR_REVIEW'));
 for(const path of ['S01','S07','FRONT','S99']){const blocked=await runFinalStageRepair({snapshot:s,verdict:rejected([{path,reason:'Critical',evidence:'not exact'}]),produce:()=>{throw Error('must not call')},review:()=>{throw Error('must not review')}});assert.equal(blocked.approved,false);}
 const single=rejected([issues[0]]);let count=0;
 for(const mode of ['unsafe','shape','nochange']){const blocked=await runFinalStageRepair({snapshot:s,verdict:single,produce:async input=>{const p=JSON.parse(input);return {texts:mode==='shape'?[]:p.sections.map((x,i)=>mode==='unsafe'&&i===0?'99999 USD':x.text)};},review:()=>{throw Error('must not review')}});assert.equal(blocked.approved,false);}
 const repeat=await runFinalStageRepair({snapshot:s,verdict:single,produce:async p=>{count++;return produce(p)},review:async()=>({verdict:single})});assert.equal(repeat.approved,false);assert.equal(count,1);
 const initial={approved:true,snapshot:s,verdict:accepted,pdf:Buffer.from('original')};let requests=0;
 const quality=await runFinalStageQuality({initial,reserve:async()=>true,request:async()=>({winner:'A',decision:'revise',critical:false,corrections:[{path:'S06',issue:'Clarify',evidence:'paraphrase'}]}),produce,review:async()=>{requests++;return {verdict:single}}});assert.equal(quality,initial);assert.equal(requests,1);
 const packet=finalAuditPacket(s,deterministicFinalGate(s),{chapters:{'chapter-6':1},pages:[{page:1,text:'Narrative with nonexact evidence'}]});
 const verdict=await auditFinalPacket(s,packet,async()=>({winner:'A',decision:'revise',critical:true,reason:'Needs revision',corrections:[{path:'S06',issue:'Clarify',evidence:'Paraphrased evidence'}]}));assert.equal(verdict.issues[0].path,'S06');assert.equal(finalIssueStage(verdict.issues[0]),6);
 console.log('PASS',lang,'stage-only correction, unrelated data lock, dependency review, no-match evidence, unsafe/empty/duplicate rejection, optional rollback');
}
