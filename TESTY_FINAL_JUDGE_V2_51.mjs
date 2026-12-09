import assert from 'node:assert/strict';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {prepareStableFinal} from './stable_final_export.mjs';
import {readRenderedPDF} from './final_pdf_judge.mjs';
import {generateDirectPDF} from './report_pdf.mjs';
import {runFinalJudgeV2,makeV2Packet,validV2Response,repairV2Stage,V2_SCHEMAS,finalV2InputBudget,finalV2FailureCodeFromFingerprint} from './final_judge_v2.mjs';
import {queryCerebrasJudge,resetCerebrasJudgeForTests} from './cerebras_judge.mjs';
import {PROVENANCE_STAGES} from './provenance_map.mjs';
import {stableResultHash,normalizedFailure} from './ai_loop_guard.mjs';
import {readFileSync} from 'node:fs';
function fixture(lang){
 const en=lang==='en',currency=en?'USD':'PLN',x=syntheticCompletedProject();
 const a={idea_description:{value:en?'I have mended wool sweaters by hand for five years but have never run a business. In Eugene, Oregon, I want to mend one small hole in an everyday wool sweater for 45 USD. It takes about 75 minutes of hands-on work. I own my tools, can spend at most 5 hours on repairs and 2 hours on admin each week, and want local drop-off by appointment only. No shipping or rush orders. I have not launched.\n\nProtected cash reserve: 150 USD. It is included in my starting budget and must not be spent.':'Chcę naprawiać jedną małą dziurę w wełnianym swetrze za 45 PLN. Naprawa trwa 75 minut. Mam własne narzędzia, mogę poświęcić maksymalnie 5 godzin na naprawy i 2 godziny na administrację w tygodniu.\n\nRezerwa gotówkowa: 150 PLN. Jest częścią budżetu startowego i nie wolno jej wydawać.',informationStatus:'confirmed'},starting_budget:{value:`600 ${currency}`,informationStatus:'confirmed'}};
 const base={startup:[[en?'Marketing setup':'Marketing',150],[en?'Yarn purchases':'Włóczka',100],[en?'Location confirmation':'Ustalenie miejsca',50]],fixed:[[en?'Transport':'Transport',50],[en?'Email setup':'Poczta',20],[en?'Receipt forms':'Formularze',30]],unit:'repair',price:45,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:0,other:5},initialUnits:10,growth:.10,firstSaleWeek:1,monthsBeforeFirstSale:0,cashReserve:150,cashReserveFloor:150,confirmedProtectedReserve:{confirmed:true,amount:150,currency,source:'customer.answers.Legacy question wording'}};
 const factors={pessimistic:{quantity:.7,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.55,growth:1}};
 const scenarios=Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])]));
 const oldProfit=scenarios.realistic.operating;
 return snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[{id:'idea_description',prompt:en?'Business idea':'Pomysł'},{id:'starting_budget',prompt:en?'Budget':'Budżet'}],answers:a,businessCountry:en?'United States':'Polska',finalizedAt:x.meta.generatedAt,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:`600 ${currency}`,team:'Solo'},productDevelopment:{approved:true,draft:{name:'Wool sweater repair',description:'Single hole repair'}},brandDevelopment:{...x.brand,name:'Eugene fixture',approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios,financialGuard:{budget:600,budgetMode:'known',protectedReserve:150},assumptions:[],checks:[],rationale:en?`Annual operating result: ${oldProfit} ${currency}. Verify demand.`:`Roczny wynik operacyjny: ${oldProfit} ${currency}. Sprawdź popyt.`}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:1}},deepStages:{...x.deepStages,optimization:{report:{...x.deepStages.optimization.report,profitability:en?`Estimated annual operating result is ${oldProfit} ${currency}.`:`Szacowany roczny wynik operacyjny to ${oldProfit} ${currency}.`,constraints:[],levers:[{change:'Test an add-on',tradeoff:en?`Requires upfront capital from the 450 ${currency} available budget and adds a small inventory management task.`:`Wymaga kapitału z dostępnego budżetu 450 ${currency} i dodatkowej obsługi zapasów.`}]}},guide:{report:{...x.deepStages.guide.report}}}});
}
const scores=()=>Array.from({length:11},(_,i)=>({stage:i+1,score:i===10?5:i===9?6:i===8?7:8,feedback:'Improve actionable detail.'}));
const initialReview=critical=>({overall:8,chapters:scores(),critical});
// v5.26.66: a full critical review is a scored audit. Mocks that predate it get the same scores as the initial review.
const scoredAsk=ask=>async args=>{const r=await ask(args);return args.validation==='criticalFull'&&r&&!r.chapters?{overall:8,chapters:scores(),...r}:r;};
const runV2=o=>runFinalJudgeV2({...o,...(o.ask?{ask:scoredAsk(o.ask)}:{})});
const stageRoot=(s,n)=>PROVENANCE_STAGES[n-1].path.split('.').reduce((x,k)=>x[k],s);
const problem={stage:11,reason:'The guide asserts an unconfirmed venue is already confirmed.',evidence:'The venue is already confirmed.',reference:'Venue not decided'};
const falseProblem={stage:7,reason:'Vague profit mismatch',evidence:'',reference:''};
function testRendered(s){const chapters=Object.fromEntries(Array.from({length:11},(_,i)=>['chapter-'+(i+1),i+2]));chapters['chapter-A']=13;const pages=[{page:1,text:'Complete business report'},...Array.from({length:11},(_,i)=>({page:i+2,text:i===0?'Venue not decided':i===10?s.deepStages.guide.report.summary:`Section ${i+1} content for review.`})),{page:13,text:'Appendix and references'}];return {chapters,pages};}
const candidate=(s,stage,fn)=>{const next=structuredClone(s);fn(stageRoot(next,stage));return snapshotWithProjectMemory(next,{previous:s});};
for(const lang of ['en','pl']){
 let source=fixture(lang);source.deepStages.guide.report.summary=problem.evidence;
 const prepared=prepareStableFinal(source);assert.equal(prepared.blocked,false);
 const trace=[],repairs=[];let qualityCount=0;
 const result=await runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async ({phase,stage,prompt})=>{trace.push([phase,stage]);const p=JSON.parse(prompt);if(phase==='initial'){assert.equal(p.pages.length,13);return initialReview([problem,falseProblem]);}if(phase==='critical'&&qualityCount)return {overall:8.5,chapters:scores().map(c=>({...c,score:9})),critical:[],dismissed:[],resolved:[]};if(phase==='critical')return {critical:[],dismissed:p.previousIssues.filter(i=>!i.evidence).map(i=>({issueId:i.issueId,reason:'No actual conflicting financial evidence.'})),resolved:p.previousIssues.filter(i=>i.evidence===problem.evidence).map(i=>({issueId:i.issueId,reason:'The prior claim was replaced with a prerequisite.',evidence:'Choose and confirm the venue before booking.'}))};qualityCount++;return {chapter:{stage,score:9,feedback:'More specific.'},critical:[]};},repair:async(s,stage,issues,{quality})=>{repairs.push([stage,quality]);return candidate(s,stage,root=>{if(stage===11)root.summary=quality?'Choose a venue and obtain permission. Then document the approved location.':'Choose and confirm the venue before booking.';else root.summary='More useful instructions with a measurable outcome.';});}});
 assert.equal(result.verdict.approved,true);assert.equal(result.verdict.method,'final-judge-v2');assert.equal(result.audit.qualityCreditsUsed,3);assert.equal(qualityCount,3);assert.deepEqual(trace,[['initial',null],['critical',null],['quality',11],['quality',10],['quality',9],['critical',null]]);assert.equal(result.audit.initialOverall,8);assert.equal(result.audit.finalOverall,8.5);assert.equal(result.audit.chapters.find(x=>x.stage===11).score,9);assert.equal(result.audit.cleanAuditHash,stableResultHash(PROVENANCE_STAGES.map(r=>r.path.split('.').reduce((x,k)=>x?.[k],result.snapshot))));assert.deepEqual(result.snapshot.answers,source.answers);assert.deepEqual(result.snapshot.questions,source.questions);assert.equal(result.snapshot.financialPlanning.plan.base.cashReserve,150);assert.equal(repairs.filter(x=>x[1]).length,3);assert.ok(result.audit.notes.some(x=>x.kind==='unsubstantiated'));
 console.log('PASS',lang,'initial global score, critical-only review, three dynamic weakest-stage quality credits, no final judge call, protected inputs');
 const noProgress=await assert.rejects(runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async ({phase})=>phase==='initial'?initialReview([problem]):{critical:[problem],dismissed:[],resolved:[]},repair:async s=>s}),e=>e.code==='FINAL_V2_CRITICAL_NO_PROGRESS');
 let repeats=0;const unsupported=await runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async ({phase,prompt})=>{repeats++;return phase==='initial'?initialReview([falseProblem]):{critical:[],dismissed:JSON.parse(prompt).previousIssues.map(i=>({issueId:i.issueId,reason:'No actual evidence of a contradiction.'})),resolved:[]};},repair:async s=>s});assert.equal(unsupported.verdict.approved,true);assert.equal(repeats,3);assert.equal(unsupported.audit.qualityCreditsUsed,3);assert.equal(unsupported.audit.judgeCalls,3);// v66: closure in a focused review still needs one full audit of the issued version
 const bad=structuredClone(source);delete bad.deepStages.guide;await assert.rejects(runV2({initial:prepareStableFinal(bad),render:()=>{throw Error('must not render');},ask:()=>{throw Error('must not call');},repair:()=>{throw Error('must not repair');}}),e=>e.code==='FINAL_V2_DETERMINISTIC_BLOCK');
 // Actual PDF extraction: full coverage, no byte truncation.
 const pdf=await generateDirectPDF(prepared.source);const rendered=await readRenderedPDF(pdf);const packet=makeV2Packet(prepared.snapshot,rendered);assert.equal(packet.pages.length,rendered.pages.length);assert.equal(new Set(packet.pages.map(p=>p.page)).size,rendered.pages.length);assert.throws(()=>makeV2Packet(prepared.snapshot,rendered,{maxBytes:100}),e=>e.code==='FINAL_V2_INPUT_LIMIT');
 console.log('PASS',lang,'unsubstantiated claim cannot veto; proven no-progress blocks; missing stage rejected; real PDF',rendered.pages.length,'pages',packet.bytes,'bytes');
}
assert.equal(validV2Response('initial',initialReview([])),true);assert.equal(validV2Response('initial',{...initialReview([]),chapters:scores().slice(1)}),false);assert.equal(validV2Response('quality',{chapter:scores()[0],critical:[]},11),false);
resetCerebrasJudgeForTests();let calls=0;const r=await queryCerebrasJudge({apiKey:'fixture',system:'test',prompt:'test',phase:'final-v2-initial',responseSchema:V2_SCHEMAS.initial,responseValidator:r=>validV2Response('initial',r),fetchFn:async(_,opts)=>{calls++;assert.deepEqual(JSON.parse(opts.body).response_format.json_schema.schema,V2_SCHEMAS.initial);return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(initialReview([]))}}]});}});assert.equal(r.overall,8);assert.equal(calls,1);
// Real producer adapter only edits the named chapter; immutable inputs and financial tables do not change.
const prep=prepareStableFinal(fixture('en'));const next=await repairV2Stage(prep.snapshot,11,[{stage:11,reason:'Make summary more specific.',evidence:'',reference:''}],async prompt=>{const p=JSON.parse(prompt);const target=p.sections.find(x=>x.section==='summary');return {changes:target?[{id:target.id,text:'Confirm permission before scheduling collection. Review the results before expansion.'}]:[]};},{quality:true});assert.notEqual(stableResultHash(next.deepStages.guide.report),stableResultHash(prep.snapshot.deepStages.guide.report));assert.deepEqual(next.financialPlanning,prep.snapshot.financialPlanning);assert.deepEqual(next.answers,prep.snapshot.answers);
const ui=readFileSync(new URL('./index.html',import.meta.url),'utf8'),server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');assert.match(ui,/download\.hidden=true;retry\.hidden=true/);assert.match(ui,/finalV2Ready=true;[\s\S]*download\.hidden=false/);assert.match(server,/const finalJudgeV2Enabled=process\.env\.DROP_LAB_FINAL_JUDGE_V2==='1'/);assert.match(server,/if\(finalJudgeV2Enabled\)\{/);
console.log('PASS independent schema transport, scoped producer adapter and UI feature flag');
// A chapter can legitimately remain weakest after a small improvement; selection
// is recomputed from the stored score ledger, not a preselected list.
for(const lang of ['en','pl']){
 const prepared=prepareStableFinal(fixture(lang));const selected=[];let ordinal=0,finalAudits=0;
 const result=await runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async({phase,stage,prompt})=>{
  if(phase==='initial')return initialReview([]);
  if(phase==='critical'){finalAudits++;return {overall:8.4,chapters:scores().map(c=>({...c,score:c.stage>=10?9:c.score})),critical:[],dismissed:[],resolved:[]};}
  assert.equal(phase,'quality');selected.push(stage);const packet=JSON.parse(prompt);assert.ok(packet.pages.every(p=>p.stages.includes('S'+String(stage).padStart(2,'0'))));
  return {chapter:{stage,score:++ordinal===1?5.5:ordinal===2?9:9,feedback:'Try a different useful improvement.'},critical:[]};
 },repair:async(s,stage)=>candidate(s,stage,root=>{root.summary='Concrete implementation details. '+(ordinal===0?'First improvement.':ordinal===1?'Second improvement.':'Third improvement.');})});
 assert.deepEqual(selected,[11,11,10]);assert.equal(result.audit.qualityAccepted,3);assert.equal(result.audit.judgeCalls,5);assert.equal(finalAudits,1);assert.equal(result.audit.finalOverall,8.4);assert.equal(result.audit.chapters.find(c=>c.stage===11).score,9);
 const trace=[];const rejected=await runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async({phase,stage,prompt})=>{trace.push(phase);if(phase==='critical')return {critical:[],dismissed:JSON.parse(prompt).previousIssues.map(i=>({issueId:i.issueId,reason:'Quoted text does not exist in the current report.'})),resolved:[]};return phase==='initial'?initialReview([]):{chapter:{stage,score:9,feedback:'Invalid improvement.'},critical:[problem]};},repair:async(s,stage)=>candidate(s,stage,root=>{root.summary='Unsafe recommendation that must be rejected.';})});
 assert.equal(rejected.audit.qualityCreditsUsed,3);assert.equal(rejected.audit.qualityAccepted,0);assert.equal(rejected.audit.chapters.find(c=>c.stage===11).score,5);assert.equal(rejected.snapshot.deepStages.guide.report.summary,prepared.snapshot.deepStages.guide.report.summary);assert.equal(trace.filter(x=>x==='initial').length,1);assert.deepEqual(trace,['initial','quality','critical']);// identical rejected candidates do not repeat the judge call; the unlocated critical gets one focused reviewassert.ok(rejected.audit.notes.some(n=>n.kind==='quality-found-existing-critical'));assert.equal(rejected.audit.cleanAuditHash,stableResultHash(PROVENANCE_STAGES.map(r=>r.path.split('.').reduce((x,k)=>x?.[k],rejected.snapshot))));
 console.log('PASS',lang,'same weakest chapter can be chosen again; unsafe quality candidate is discarded; unlocated critical is re-verified before issue (v66)');
}

// Regression: full report exceeded the old 78 KB limit before the first model call.
for(const lang of ['en','pl']){
 const prepared=prepareStableFinal(fixture(lang));const rendered=testRendered(prepared.snapshot);
 for(const page of rendered.pages)page.text+=' '+Array.from({length:110},(_,i)=>`${lang==='pl'?'Szczegółowe czynności przygotowawcze i potwierdzanie warunków':'Detailed implementation steps and verification of prerequisites'} ${page.page}-${i}.`).join(' ');
 const cap=finalV2InputBudget('gemini','gemini-3-flash-preview');
 assert.equal(cap,512000);assert.equal(finalV2InputBudget('cerebras','gpt-oss-120b'),78000);assert.equal(finalV2InputBudget('gemini','unknown'),78000);
 assert.throws(()=>makeV2Packet(prepared.snapshot,rendered),e=>e.code==='FINAL_V2_INPUT_LIMIT'&&e.bytes>78000&&e.maxBytes===78000&&e.pages===rendered.pages.length);
 let calls=0;
 const result=await runV2({initial:prepared,render:async()=>rendered,read:async x=>x,maxBytes:cap,ask:async({phase,prompt})=>{calls++;assert.equal(phase,'initial');const p=JSON.parse(prompt);assert.equal(p.pages.length,rendered.pages.length);for(const page of rendered.pages)assert.equal(p.pages.find(q=>q.page===page.page).text,page.text.replace(/\s+/gu,' ').trim());return initialReview([]);},repair:async s=>s});
 assert.equal(calls,1);assert.equal(result.audit.chapters.length,11);assert.equal(result.verdict.approved,true);
 assert.throws(()=>makeV2Packet(prepared.snapshot,rendered,{maxBytes:cap,previousIssues:[{reason:'x'.repeat(cap)}]}),e=>e.code==='FINAL_V2_INPUT_LIMIT'&&e.maxBytes===cap);
 console.log('PASS',lang,'large report >78 KB reviewed in one call, all pages retained; over-budget report still fails explicitly');
}
assert.equal(finalV2FailureCodeFromFingerprint(normalizedFailure('FINAL_V2_INPUT_LIMIT')),'FINAL_V2_INPUT_LIMIT');
assert.equal(finalV2FailureCodeFromFingerprint(normalizedFailure('UPSTREAM_HTTP_429')),'UPSTREAM_HTTP_429');
assert.equal(finalV2FailureCodeFromFingerprint('unknown'),null);
// Regression: a second verdict cannot silently forget a grounded finding.
{
 const s=fixture('en');s.deepStages.guide.report.summary=problem.evidence;
 const prepared=prepareStableFinal(s);let calls=0;
 await assert.rejects(runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async({phase,prompt})=>{calls++;return phase==='initial'?initialReview([problem]):{critical:[],dismissed:JSON.parse(prompt).previousIssues.map(i=>({issueId:i.issueId,reason:'Omitted by reviewer'})),resolved:[]};},repair:async x=>x}),e=>e.code==='FINAL_V2_CRITICAL_NO_PROGRESS');assert.equal(calls,2);
 await assert.rejects(runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async({phase})=>phase==='initial'?initialReview([falseProblem]):{critical:[],dismissed:[],resolved:[]},repair:async x=>x}),e=>e.code==='FINAL_V2_CRITICAL_NO_PROGRESS');
 const early=structuredClone(prepared.snapshot);early.productDevelopment.draft.description='An unapproved additional twenty minutes of labor.';
 const fixed=await repairV2Stage(early,4,[{stage:4,reason:'Remove unapproved additional service time.',evidence:early.productDevelopment.draft.description,reference:'75 minutes'}],async prompt=>{const p=JSON.parse(prompt);return {changes:p.sections.filter(r=>r.section==='description').map(r=>({id:r.id,text:'Perform only the approved service within the confirmed duration.'}))};});
 assert.match(fixed.productDevelopment.draft.description,/approved service/);assert.deepEqual(fixed.answers,early.answers);assert.equal(fixed.productDevelopment.draft.name,early.productDevelopment.draft.name);
 console.log('PASS v62.1: forgotten confirmed issue blocks, forgotten unsupported issue blocks, stage 4 targeted prose repair preserves customer answers');
}

// v63: one schema retry of the same packet, no regeneration or provider fallback.
{
 const prepared=prepareStableFinal(fixture('en'));let calls=0,firstPrompt;
 const result=await runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async({phase,prompt})=>{assert.equal(phase,'initial');if(++calls===1){firstPrompt=prompt;throw Error('JUDGE_INVALID_JSON');}assert.equal(prompt,firstPrompt);return initialReview([]);},repair:async x=>x});
 assert.equal(calls,2);assert.equal(result.audit.judgeCalls,2);assert.equal(result.verdict.approved,true);assert.ok(result.audit.notes.some(n=>n.kind==='judge-format-retry'));
 console.log('PASS v63: bounded retry of identical review packet');
}

// v63.1 regression from Rochester logs (synthetic data, no live project access).
// An initially unsupported S07 reference becomes grounded on the focused
// verification. S09 needs the distinct second strategy. No repeated full audit.
{
 const s=fixture('en');
 const financeEvidence='The total starting budget is 999 USD.';
 const financeCorrected='The total starting budget is 600 USD, including the protected reserve.';
 const realityEvidence='The venue is already confirmed.';
 const realityCorrected='Confirm the venue before booking customers.';
 s.financialPlanning.plan.rationale=financeEvidence;
 s.deepStages.reality.report.summary=realityEvidence;
 const prepared=prepareStableFinal(s);
 const wrongRef={stage:7,reason:'The narrative uses an incorrect total starting budget.',evidence:financeEvidence,reference:'The budget is different somewhere in discovery.'};
 const rightRef={...wrongRef,reference:'Total starting budget = 600 USD'};
 const reality={stage:9,reason:'The report asserts the unconfirmed venue is already available.',evidence:realityEvidence,reference:'Venue not decided'};
 const trace=[],repairs=[];let checkpoint=null;
 const read=async src=>{const out=testRendered({deepStages:src.deepStages});out.pages.find(x=>x.page===8).text=src.finance.plan.rationale;out.pages.find(x=>x.page===10).text=src.deepStages.reality.report.summary;return out;};
 const ask=async({phase,prompt,stage})=>{const p=JSON.parse(prompt);trace.push([phase,p.reviewScope||'global',p.pages.length]);
  if(phase==='initial')return initialReview([wrongRef,reality]);
  if(phase==='critical'&&p.reviewScope==='existing-issues-only'){
   assert.ok(p.pages.length<13);assert.equal(p.reference.financialFactAnchors[0],'Total starting budget = 600 USD');
   return {critical:[rightRef,reality],dismissed:[],resolved:[]};
  }
  if(phase==='critical')return {critical:[],dismissed:[],resolved:p.previousIssues.map(i=>({issueId:i.issueId,reason:'Replaced false statement with current facts.',evidence:i.stage===7?financeCorrected:realityCorrected}))};
  return {chapter:{stage,score:9,feedback:'Quality fixture.'},critical:[]};
 };
 const repair=async(s,stage,issues,{quality,strategy})=>{if(quality)return s;repairs.push([stage,strategy]);if(stage===9&&strategy==='focused')return s;
  return candidate(s,stage,r=>{if(stage===7)r.rationale=financeCorrected;else if(stage===9)r.summary=realityCorrected;else assert.fail('Unexpected critical target');});};
 const result=await runV2({initial:prepared,render:async src=>src,read,ask,repair,onCheckpoint:x=>{if(x.issues.length&&x.focusedReviewed.length)checkpoint=structuredClone(x);}});
 assert.equal(result.verdict.approved,true);assert.equal(result.snapshot.financialPlanning.plan.rationale,financeCorrected);assert.equal(result.snapshot.deepStages.reality.report.summary,realityCorrected);assert.deepEqual(result.snapshot.answers,s.answers);
 assert.deepEqual(repairs,[[9,'focused'],[7,'focused'],[9,'contextual']]);assert.deepEqual(trace.map(x=>x.slice(0,2)),[['initial','global'],['critical','existing-issues-only'],['critical','global']]);assert.ok(checkpoint);assert.equal(checkpoint.issues.length,2);
 trace.length=0;repairs.length=0;
 const resumed=await runV2({initial:prepared,render:async src=>src,read,ask,repair,resume:checkpoint});
 assert.equal(resumed.verdict.approved,true);assert.deepEqual(repairs,[[7,'focused'],[9,'contextual']]);assert.deepEqual(trace.map(x=>x[0]),['critical']);assert.deepEqual(resumed.snapshot.answers,s.answers);
 console.log('PASS v63.1: S07 reference recovery, S09 alternative repair, one focused adjudication, issue supersession, audited checkpoint resume without new initial model call');
}
{
 const prepared=prepareStableFinal(fixture('en'));const bad=structuredClone(prepared.snapshot);bad.financialPlanning.plan.scenarios.realistic.operating+=1000;
 let calls=0;const next=await repairV2Stage(bad,7,[{stage:7,reason:'Incorrect operating result.',evidence:'Operating result',reference:'Calculated result'}],async()=>{calls++;throw Error('must not call producer');});
 assert.equal(calls,0);assert.equal(next.financialPlanning.plan.scenarios.realistic.operating,prepared.snapshot.financialPlanning.plan.scenarios.realistic.operating);assert.deepEqual(next.answers,bad.answers);
 const {verifyDisclosedFundingRisk,FinalAuditCheckpointCache,finalReference}=await import('./final_v2_recovery.mjs');
 const x={financialPlanning:{plan:{currency:'USD',financialGuard:{budgetMode:'known',budget:1100,protectedReserve:400,availableAfterReserve:700,scenarios:Object.fromEntries(['pessimistic','realistic','optimistic'].map(k=>[k,{requiredCapital:1265,fundingGap:165}]))},scenarios:Object.fromEntries(['pessimistic','realistic','optimistic'].map(k=>[k,{minimumCapital:865}]))}}};
 const risk={stage:9,reason:'The business faces a funding gap of $165 and cannot launch until additional funding is secured.',evidence:'Funding gap: $165',reference:'Funding gap: $165'};const pages=[{stages:['S09'],text:'Funding gap: $165'}];
 assert.ok(verifyDisclosedFundingRisk(x,risk,pages));assert.equal(verifyDisclosedFundingRisk(x,{...risk,reason:risk.reason+' However, the report instructs the customer to spend the reserve.'},pages),false);assert.equal(verifyDisclosedFundingRisk(x,{...risk,evidence:'Funding gap: $160'},[{stages:['S09'],text:'Funding gap: $160'}]),false);
 assert.ok(finalReference('"protectedReserve": 400',{finance:{protectedReserve:400}}));assert.equal(finalReference('"protectedReserve": 401',{finance:{protectedReserve:400}}),false);
 let now=0;const cache=new FinalAuditCheckpointCache({clock:()=>now,ttlMs:100,maxEntries:1});cache.put('owner-A/project-A/rev1',{test:1});assert.equal(cache.get('owner-B/project-A/rev1'),null);assert.deepEqual(cache.get('owner-A/project-A/rev1'),{test:1});now=101;assert.equal(cache.get('owner-A/project-A/rev1'),null);
 const c=globalThis.DLFinancialContract,ctx={project:{currency:'USD',questionTexts:{res:'Protected cash reserve'},answers:{res:{value:'400 USD',informationStatus:'confirmed'}}}};
 assert.equal(c.auditReserveActions({summary:'The funding gap is $165; the protected reserve is $400.'},ctx,'reality').length,0);
 assert.equal(c.auditReserveActions({summary:'The protected reserve is $300.'},ctx,'reality').length,1);
 assert.equal(c.auditReserveActions({summary:'Use the protected reserve to cover missing financing.'},ctx,'reality').length,1);
 console.log('PASS v63.1: calculator-only arithmetic repair, narrow funding-risk disproof, literal reference verification, reserve amount binding and checkpoint isolation');
}

// v64: failed quality attempts do not skip the weakest editable chapter.
for(const lang of ['en','pl']){
 const raw=fixture(lang);raw.marketIntelligence.analysis.sources=[{title:'Synthetic benchmark',url:'https://example.invalid/benchmark',snippet:'A test excerpt, not verified market research.'}];raw.marketIntelligence.analysis.claimReferences=[{claim:'Synthetic benchmark only',sourceUrl:'https://example.invalid/benchmark'}];
 const prepared=prepareStableFinal(raw),selected=[],reviews=[];
 const result=await runV2({initial:prepared,render:async src=>src,read:async src=>testRendered({deepStages:src.deepStages}),ask:async({phase,stage,prompt})=>{
  if(phase==='initial')return {overall:8,chapters:scores().map(c=>({...c,score:c.stage===1?2:c.stage===2?4:c.stage===3?6:8})),critical:[]};
  if(phase==='critical')return {overall:7.5,chapters:scores().map(c=>({...c,score:c.stage===1?2:c.stage===2?7:c.stage===3?6:8})),critical:[],dismissed:[],resolved:[]};
  reviews.push(stage);const packet=JSON.parse(prompt);assert.ok(packet.reference.savedResearch.sources.length===1);const all=[...packet.pages,...packet.reference.upstreamPagesForCriticalChecks,...packet.reference.dependentPagesForCriticalChecks];assert.equal(new Set(all.map(p=>p.page)).size,all.length);assert.equal(all.length,13);
  return {chapter:{stage,score:reviews.length===1?3:7,feedback:'Review local demand without inventing evidence.'},critical:[]};
 },repair:async(s,stage,issues,{quality,strategy})=>{assert.equal(quality,true);selected.push([stage,strategy]);return candidate(s,stage,r=>{r.report.research.summary=selected.length===3?'Validate local demand using a small referral pilot.':'Unhelpful generic market statement.';});}});
 assert.deepEqual(selected,[[2,'focused'],[2,'contextual'],[2,'contextual']]);assert.deepEqual(reviews,[2,2]);assert.equal(result.audit.qualityCreditsUsed,3);assert.equal(result.audit.qualityAccepted,1);assert.equal(result.audit.chapters.find(c=>c.stage===2).score,7);assert.deepEqual(result.snapshot.answers,prepared.snapshot.answers);assert.deepEqual(result.snapshot.marketIntelligence.analysis.sources,prepared.snapshot.marketIntelligence.analysis.sources);assert.deepEqual(result.snapshot.marketIntelligence.analysis.claimReferences,prepared.snapshot.marketIntelligence.analysis.claimReferences);
 console.log('PASS v64',lang,'same weakest after rejection, duplicate candidate no judge call, full unique context, immutable sources');
}
{
 const raw=fixture('en');raw.brandDevelopment.aiPositioning='General repair service.';const p=prepareStableFinal(raw);
 const proposed=await repairV2Stage(p.snapshot,5,[{stage:5,reason:'Make positioning more concrete.'}],async prompt=>{const q=JSON.parse(prompt);assert.ok(q.sections.every(s=>s.section==='aiPositioning'));return {changes:[{id:q.sections[0].id,text:'Appointment-based repair service for local owners.'}]};},{quality:true});
 assert.notEqual(proposed.brandDevelopment.aiPositioning,p.snapshot.brandDevelopment.aiPositioning);assert.equal(proposed.brandDevelopment.name,p.snapshot.brandDevelopment.name);assert.equal(proposed.brandDevelopment.tagline,p.snapshot.brandDevelopment.tagline);
 console.log('PASS v64 brand positioning only; chosen identity unchanged');
}

// v65: the same judge performs a dedicated cross-stage verification before
// quality. Even if the first scored review overlooks an inconsistency, the
// second pass can route the exact bad clause to the correct producer.
for(const lang of ['en','pl']){
 const raw=fixture(lang),currency=lang==='en'?'USD':'PLN';
 const bad=lang==='en'?'Purchase all supplies from the 600 USD budget.':'Kup wszystkie materiały z budżetu 600 PLN.';
 const corrected=lang==='en'?'Verify purchases against the 450 USD spendable budget, excluding the reserve.':'Sprawdź zakupy względem dostępnych 450 PLN, bez chronionej rezerwy.';
 raw.businessModel.sections.costs=bad;
 const prep=prepareStableFinal(raw),trace=[],attempts=[];let lastCheckpoint;
 const render=async src=>src,read=async src=>{const out=testRendered({deepStages:src.deepStages});out.pages[3].text=src.model.sections.costs;return out;};
 const badFinding={stage:7,reason:'Generated cost narrative treats total funds as spendable.',evidence:bad,reference:`Spendable budget before startup (excluding reserve) = 450 ${currency}`};
 const ask=async({phase,prompt})=>{trace.push(phase);const p=JSON.parse(prompt);assert.equal(p.reference.crossStage.spendableBeforeStartup,450);assert.equal(p.reference.crossStage.ledger.oneTimeStartup.total,300);assert.equal(p.reference.crossStage.ledger.monthlyFixed.total,100);assert.ok(p.reference.crossStage.anchors.includes(`Maximum additional spending after planned startup = 150 ${currency}`));
  if(phase==='initial')return initialReview([]);
  assert.equal(phase,'critical');
  if(p.pages.some(x=>x.text.includes(bad)))return {critical:[badFinding],dismissed:[],resolved:[]};
  return {critical:[],dismissed:[],resolved:p.previousIssues.map(i=>({issueId:i.issueId,reason:'Confirmed reserve excluded from purchase instructions.',evidence:corrected}))};};
 const repair=async(s,stage,issues,{quality,strategy})=>{if(quality){attempts.push(stage);return s;}assert.equal(stage,3);assert.equal(issues[0].reportedStage,7);return repairV2Stage(s,stage,issues,async prompt=>{const p=JSON.parse(prompt);assert.equal(p.facts.finance.crossStage.ledger.oneTimeStartup.total,300);assert.ok(p.sections.some(x=>x.text===bad));return {changes:p.sections.filter(x=>x.text===bad).map(x=>({id:x.id,text:corrected}))};},{strategy});};
 const result=await runV2({initial:prep,render,read,ask,repair,crossCheck:true,onCheckpoint:x=>lastCheckpoint=structuredClone(x)});
 assert.equal(result.snapshot.businessModel.sections.costs,corrected);assert.deepEqual(result.snapshot.answers,raw.answers);assert.equal(result.audit.globalCriticalReviewed,true);assert.deepEqual(trace,['initial','critical','critical']);assert.deepEqual(attempts,[11,11,11]);assert.equal(lastCheckpoint.qualityState.credits,3);
 const resumed=await runV2({initial:prep,render,read,ask:async()=>{throw Error('unexpected repeat judge call');},repair:async()=>{throw Error('unexpected repeat repair');},crossCheck:true,resume:lastCheckpoint});
 assert.equal(resumed.audit.qualityCreditsUsed,3);assert.equal(resumed.snapshot.businessModel.sections.costs,corrected);assert.equal(resumed.audit.judgeCalls,0);
 console.log('PASS v65',lang,'dedicated cross-stage review finds overlooked contradiction, exact source routing, shared financial ledger, same weakest stage, quality attempts restored');
}

// v65.2: simple critical classification prompt, bounded quality scope, no extra AI call.
for(const lang of ['en','pl']){
 const raw=fixture(lang),p=prepareStableFinal(raw),s=structuredClone(p.snapshot);
 const slot=i=>({day:i+1,time:'18:00',headline:`Headline ${i}`,script:`Original script number ${i} with generic language.`,caption:`Caption ${i}`,visual:`Visual ${i}`,cta:`CTA ${i}`,timingReason:'Evening',contentType:'Post',topic:`Topic ${i}`});
 s.marketingStrategy.plan.slots=Array.from({length:12},(_,i)=>slot(i));
 let calls=0;
 const result=await repairV2Stage(s,6,[{stage:6,reason:'Improve slots.2.script with a concrete example.',evidence:'',reference:''}],async prompt=>{
  calls++;const q=JSON.parse(prompt);assert.deepEqual(q.sections.map(x=>x.section),['slots.2.script']);
  return {changes:[{id:1,text:'Describe the repair process using a specific before-and-after demonstration.'}]};
 },{quality:true});
 assert.equal(calls,1);assert.notEqual(result.marketingStrategy.plan.slots[2].script,s.marketingStrategy.plan.slots[2].script);assert.deepEqual(result.marketingStrategy.plan.slots[3],s.marketingStrategy.plan.slots[3]);assert.deepEqual(result.answers,s.answers);
 let rowCount=0;await repairV2Stage(s,6,[{stage:6,reason:'Improve scripts.',evidence:'',reference:''}],async prompt=>{const q=JSON.parse(prompt);rowCount+=q.sections.length;assert.ok(q.sections.every(x=>x.section.endsWith('.script')));return {changes:[]};},{quality:true});assert.equal(rowCount,8);
 const q=makeV2Packet(p.snapshot,testRendered(p.snapshot),{phase:'quality',stage:6});assert.ok(Object.values(q.context.finance.scenarios).every(v=>!('monthly' in v)));assert.ok(q.context.crossStage.anchors.length);assert.ok(q.context.dependentPagesForCriticalChecks.length);
 const global=makeV2Packet(p.snapshot,testRendered(p.snapshot));assert.ok(Object.values(global.context.finance.scenarios).every(v=>v.monthly.length===12));
 console.log('PASS v65.2',lang,'exact marketing target, eight-field cap, no duplicate monthly data, full critical facts');
}

// v65.3 Portland: the actual saved field wording and logged compound evidence,
// with a synthetic financial fixture using the reported budget/ledger amounts.
// A heading or an ellipsis is not required to exist inside a saved text field.
{
 const s=fixture('en');
 s.answers.idea_description.value=s.answers.idea_description.value.replaceAll('150 USD','350 USD');s.answers.starting_budget.value='1100 USD';s.businessModel.budget='1100 USD';
 const f=s.financialPlanning.plan;Object.assign(f.base,{startup:[['Materials',850]],fixed:[['Insurance',80]],firstSaleWeek:7,monthsBeforeFirstSale:1,cashReserve:350,cashReserveFloor:350,confirmedProtectedReserve:{confirmed:true,amount:350,currency:'USD',source:'customer.answers.Legacy question wording'}});
 f.financialGuard={budget:1100,budgetMode:'known',protectedReserve:350};s.businessLaunch.plan.firstSaleWeek=7;
 f.scenarios=Object.fromEntries(Object.keys(f.scenarioFactors).map(k=>[k,computeFinanceScenario(f.base,k,f.scenarioFactors[k])]));
 const badMarket=["Haunton House: Charges a cena niepotwierdzona w zebranych źródłach hourly rate with a 3-hour minimum for minor repairs, resulting in a cena niepotwierdzona w zebranych źródłach starting point compared to the project's cena niepotwierdzona w zebranych źródłach corner service.","Rock Top Bindery: Leather restorations start at cena niepotwierdzona w zebranych źródłach, positioning them as a premium alternative to this project's cena niepotwierdzona w zebranych źródłach spine rebuild.","Stanley Book Repair: Offers leather rebinding between cena niepotwierdzona w zebranych źródłach and cena niepotwierdzona w zebranych źródłach with a 3-6 week lead time, significantly slower than the project's local focus."];
 const source1='Current Haunton House 2026 pricing uses a labor rate of $65 per hour with a three-hour minimum. Its examples include minor repair around $200';
 const source2='Most leather bound restorations will start around $175. (for ¼ leather bindings)';
 s.marketIntelligence.analysis.report.research.competition=badMarket;
 s.marketIntelligence.analysis.sources=[{title:'Book binding costs',url:'https://example.com/haunton',snippet:source1+'.'},{title:'Rock Top Bindery',url:'https://example.com/rocktop',snippet:source2},{title:'Stanley Book Repair',url:'https://example.com/stanley',snippet:'New Genuine Leather Binding/Recovering $180 - $300'}];
 const badSpend='Purchase initial bulk stock of archival-grade leather scraps and adhesives using the $1,100 budget';
 s.marketingStrategy.plan.setup=[badSpend+'.'];s.marketingStrategy.plan.calendar=[{day:7,kind:'preparation',title:badSpend+'.',detail:'Complete and verify before publishing.',slotIndex:null}];
 s.businessLaunch.plan.weeks=[{week:3,title:'Material Procurement & Portfolio',objective:'Acquire initial stock and create marketing assets.',tasks:[badSpend],deliverable:'Physical material inventory and digital portfolio of work',dependency:'Budget allocation and tool readiness'}];
 s.deepStages.guide.report.summary="Resolve the calculated 220 USD funding gap before the first paid job; assess conditional optimization alternatives.";
 const prep=prepareStableFinal(s);assert.equal(prep.blocked,false,JSON.stringify(prep.verdict.issues));assert.equal(prep.snapshot.financialPlanning.plan.financialGuard.availableAfterReserve,750);assert.equal(prep.snapshot.financialPlanning.plan.financialGuard.scenarios.realistic.fundingGap,220);
 const marketingText=prep.snapshot.marketingStrategy.plan.calendar[0].title;assert.match(marketingText,/750 USD spendable budget/);
 const findings=[{stage:2,reason:'Correct competitor price placeholders using saved excerpts.',evidence:'Haunton House: Charges a cena niepotwierdzona w zebranych źródłach hourly rate with a 3-hour minimum for minor repairs, resulting in a cena niepotwierdzona w zebranych źródłach starting point... Rock Top Bindery: Leather restorations start at cena niepotwierdzona w zebranych źródłach... Stanley Book Repair: Offers leather rebinding between cena niepotwierdzona w zebranych źródłach',reference:source1+'... '+source2+'... Stanley Book Repair: Offers leather rebinding between $125 and $175'},
 {stage:6,reason:'Purchase omits the pre-sale funding gap.',evidence:'Day 7 Preparation — '+marketingText,reference:'Spendable budget before startup (excluding reserve) = 750 USD; One-time startup expenses = 850 USD; total funding gap = 220 USD'},
 {stage:8,reason:'Purchase incorrectly uses gross budget.',evidence:'WEEK 3 Material Procurement & Portfolio ... '+badSpend,reference:'Spendable budget before startup (excluding reserve) = 750 USD; One-time startup expenses = 850 USD'}];
 const correctedMarket=['Haunton House: Saved pricing excerpt lists 65 USD per hour and minor repairs around USD 200.','Rock Top Bindery: Saved excerpt lists leather restoration starting around 175 USD.','Stanley Book Repair: Saved price excerpt lists new leather binding/recovering at $180 - $300; verify comparable repair pricing.'];
 const correctedSpend='Defer the stock purchase until the 100 USD startup shortfall and 220 USD total funding gap are resolved, or a lower-cost plan is approved and recalculated. Keep the 350 USD protected reserve intact.';
 const read=async src=>{const out=testRendered({deepStages:src.deepStages});out.pages.find(x=>x.page===3).text=src.market.analysis.report.research.competition.join(' ');out.pages.find(x=>x.page===7).text='7 Preparation — '+src.marketing.plan.calendar[0].title;out.pages.find(x=>x.page===9).text='WEEK 3 Material Procurement & Portfolio Acquire initial stock and create marketing assets. '+src.launch.plan.weeks[0].tasks.join(' ');return out;};
 for(const actual of [false,true]){
 const repairStages=[],producers=[],progress=[];
 const result=await runV2({initial:prep,render:actual?generateDirectPDF:async src=>src,read:actual?readRenderedPDF:read,crossCheck:true,maxBytes:512000,onProgress:p=>progress.push(p),ask:async({phase,prompt})=>{const packet=JSON.parse(prompt);if(phase==='initial')return initialReview([]);if(phase==='critical'&&!packet.previousIssues.length)return {critical:findings,dismissed:[],resolved:[]};assert.equal(phase,'critical');return {critical:[],dismissed:[],resolved:packet.previousIssues.map(i=>({issueId:i.issueId,reason:'Checked corrected text and saved financial or source evidence.',evidence:i.stage===2?correctedMarket[0]:correctedSpend}))};},repair:async(snapshot,stage,issues,options)=>{if(options.quality)return snapshot;repairStages.push(stage);assert.ok(issues.every(i=>i.locatedPaths.length));return repairV2Stage(snapshot,stage,issues,async prompt=>{const p=JSON.parse(prompt);producers.push([stage,p.sections.map(x=>x.section)]);if(stage===2){assert.doesNotMatch(p.issues[0].reference,/\$125 and \$175/);return {changes:p.sections.map(x=>({id:x.id,text:correctedMarket[Number(x.section.split('.').at(-1))]}))};}return {changes:p.sections.map(x=>({id:x.id,text:correctedSpend}))};},options);}});
 assert.equal(result.verdict.approved,true);assert.deepEqual(repairStages,[2,6,8]);assert.deepEqual(result.snapshot.marketIntelligence.analysis.report.research.competition,correctedMarket);assert.equal(result.snapshot.marketingStrategy.plan.calendar[0].title,correctedSpend);assert.equal(result.snapshot.businessLaunch.plan.weeks[0].tasks[0],correctedSpend);assert.deepEqual(result.snapshot.answers,prep.snapshot.answers);assert.deepEqual(result.snapshot.marketIntelligence.analysis.sources,prep.snapshot.marketIntelligence.analysis.sources);assert.equal(result.audit.qualityCreditsUsed,3);assert.equal(result.audit.judgeCalls,3);assert.ok(progress.some(p=>p.findings?.some(f=>f.stage===2&&f.located&&!f.grounded)));assert.ok(producers.every(([stage,paths])=>paths.every(p=>stage===2?p.startsWith('report.research.competition.'):stage===6?p==='calendar.0.title'||p==='setup.0':p==='weeks.0.tasks.0')));
 console.log('PASS v65.3 Portland:',actual?'real PDF extraction':'synthetic page layout','three localized critical findings repaired, partial source not trusted, exact PDF verification, no extra audit call or client changes');
 }
 // The saved source is company-specific; Stanley cannot inherit Rock Top's price.
 const rejected=await repairV2Stage(prep.snapshot,2,[{stage:2,reason:'Test unsupported price',evidence:badMarket[2],reference:source2}],async prompt=>({changes:JSON.parse(prompt).sections.map(x=>({id:x.id,text:'Stanley Book Repair: Rebinding starts at $175.'}))}));
 assert.equal(rejected.marketIntelligence.analysis.report.research.competition[2],badMarket[2]);
 const {referenceMatches,evidenceFieldMatch,literalContains}=await import('./final_v2_recovery.mjs');
 assert.equal(referenceMatches('Spendable budget = 750 USD; Startup expenses = 850 USD',{anchors:['Spendable budget = 750 USD','Startup expenses = 850 USD']}).verified,true);
 assert.equal(referenceMatches('Spendable budget = 750 USD; Startup expenses = 851 USD',{anchors:['Spendable budget = 750 USD','Startup expenses = 850 USD']}).verified,false);
 assert.equal(literalContains('Funding gap = 2200 USD','Funding gap = 220 USD'),false);
 assert.equal(evidenceFieldMatch(badSpend,badSpend.replace('1,100','1,101')),false);
 console.log('PASS v65.3 reject changed amounts, unmatched source prices, and wrong literal fields');
 // v65.4: producer replies with the real monetary figures, rather than a
 // number-free substitute. Preserve exact currency/value, not glyphs or separators.
 const realisticMarket=['Haunton House: The saved benchmark is 65 USD per hour with a 3-hour minimum; minor repairs are around USD 200.','Rock Top Bindery: The saved excerpt lists leather restoration starting around 175 USD.'];
 const marketIssues=[{stage:2,reason:'Replace unconfirmed price placeholders.',evidence:badMarket[0],reference:source1,locatedPaths:['report.research.competition.0']},{stage:2,reason:'Replace unconfirmed price placeholder.',evidence:badMarket[1],reference:source2,locatedPaths:['report.research.competition.1']}];
 const produceMarket=async prompt=>{const p=JSON.parse(prompt);assert.equal(p.sections.length,2);assert.ok(p.sections[0].allowedMoney.includes(65));assert.ok(!p.sections[0].allowedMoney.includes(175));return {changes:p.sections.map(x=>({id:x.id,text:realisticMarket[Number(x.section.split('.').at(-1))]}))};};
 const repairedMarket=await repairV2Stage(prep.snapshot,2,marketIssues,produceMarket,{strategy:'contextual'});
 assert.deepEqual(repairedMarket.marketIntelligence.analysis.report.research.competition.slice(0,2),realisticMarket);assert.deepEqual(repairedMarket.marketIntelligence.analysis.sources,prep.snapshot.marketIntelligence.analysis.sources);
 const spending='Defer the purchase until the 100 USD startup shortfall and 220 USD total funding gap are resolved, or a lower-cost plan is recalculated. Of the total USD 1,100, only $750 is spendable before startup; keep the $350 reserve intact.';
 const spendIssue={stage:8,reason:'Do not use the gross budget for purchases.',evidence:badSpend,reference:findings[2].reference,locatedPaths:['weeks.0.tasks.0']};
 const repairedSpend=await repairV2Stage(prep.snapshot,8,[spendIssue],async prompt=>{const p=JSON.parse(prompt);assert.deepEqual(p.sections.map(x=>x.section),['weeks.0.tasks.0']);assert.equal(p.facts.finance.startupExpensesShortfall,100);for(const n of [100,220,750,850,1100,350])assert.ok(p.facts.finance.allowedMoney.includes(n));return {changes:[{id:1,text:spending}]};},{strategy:'contextual'});
 assert.equal(repairedSpend.businessLaunch.plan.weeks[0].tasks[0],spending);assert.deepEqual(repairedSpend.financialPlanning,prep.snapshot.financialPlanning);assert.deepEqual(repairedSpend.answers,prep.snapshot.answers);
 for(const unsafe of ['Purchase stock for $999999.','Purchase stock for £750.','Purchase stock for $750. See https://example.com/new.']){
  const blocked=await repairV2Stage(prep.snapshot,8,[spendIssue],async()=>({changes:[{id:1,text:unsafe}]}));assert.equal(blocked.businessLaunch.plan.weeks[0].tasks[0],badSpend);
 }
 const rejectedPrice=await repairV2Stage(prep.snapshot,2,[marketIssues[0]],async()=>({changes:[{id:1,text:'Haunton House: Saved benchmark is $175 per hour.'}]}));assert.match(rejectedPrice.marketIntelligence.analysis.report.research.competition[0],/\$65 per hour/);assert.doesNotMatch(rejectedPrice.marketIntelligence.analysis.report.research.competition[0],/\$175/);
 console.log('PASS v65.4 real monetary corrections: 65/175/200 source prices, 100/220/750/1100/350 finance amounts, changed formatting, wrong source/currency/price/URL rejected, contextual repair confined to located fields');
 let exhaustedReviews=0,exhaustedRepairs=0;
 await assert.rejects(runV2({initial:prep,render:async src=>src,read,ask:async({phase})=>{exhaustedReviews++;return phase==='initial'?initialReview([findings[2]]):{critical:[findings[2]],dismissed:[],resolved:[]};},repair:async snapshot=>{exhaustedRepairs++;return snapshot;},maxCriticalAttempts:1}),e=>e.code==='FINAL_V2_CRITICAL_NO_PROGRESS');
 assert.equal(exhaustedReviews,1);assert.equal(exhaustedRepairs,1);
 console.log('PASS v65.4 exhausted located finding stops without another paid judge call');


 // v65.5: simulate rejected mixed competitor/client comparisons from the
 // saved Portland fields and a compound marketing quote with a masked email.
 const actualMarket=structuredClone(prep.snapshot);
 actualMarket.marketIntelligence.analysis.sources[0].snippet='# How Much Does Book Binding Cost? ## Repair and Rebinding Prices Many people searching for book-binding prices actually have an existing book falling apart. That is a repair question, not a printing question. '+source1+', moderate repair around $223 to $400, major repair at $423+, new binding at $300+, and leather rebinding from $360+.';
 actualMarket.marketIntelligence.analysis.sources[1].title='The Bindery - The Rocktop Bookshop and Bindery';
 actualMarket.marketIntelligence.analysis.sources[1].snippet='# Rock Top Bindery “Mission Statement” #### General Starting Price Points There are many factors that go into repair or rebinding projects. My prices are not based upon the inherent value of your book. They are simply based upon my hourly rate, plus materials used. Most cloth book restorations will start around $125. '+source2;
 const reg='Register the business as a Sole Proprietorship in Maine and obtain a local Portland business license.';
 const email='Set up a professional business email account (e.g., hello@example.com) and a simple landing page.';
 actualMarket.marketingStrategy.plan.setup=[reg,email];
 actualMarket.marketingStrategy.plan.calendar=[{day:2,kind:'preparation',title:reg,detail:'Complete and verify before publishing.',slotIndex:null},{day:6,kind:'preparation',title:email,detail:'Complete and verify before publishing.',slotIndex:null}];
 const marketPrep=prepareStableFinal(actualMarket);assert.equal(marketPrep.blocked,false);
 const emailFinding={stage:6,reason:'Registration and professional email involve paid commitments before the funding gap is resolved.',evidence:'Day 2 Preparation — '+reg+' ... Day 6 Preparation — '+email.replace('hello@example.com','[email] '),reference:'Spendable budget before startup (excluding reserve) = 750 USD; One-time startup expenses = 850 USD'};
 const trueMarketIssues=marketIssues.map(({locatedPaths,...i})=>i);
 assert.equal(evidenceFieldMatch(email,emailFinding.evidence),true);
 const run=await runV2({initial:marketPrep,render:generateDirectPDF,read:readRenderedPDF,maxBytes:512000,crossCheck:true,ask:async({phase,prompt,stage})=>{const packet=JSON.parse(prompt);if(phase==='initial')return initialReview([...trueMarketIssues,emailFinding]);if(phase==='quality')return {chapter:{stage,score:9,feedback:'Improve detail.'},critical:[]};if(!packet.previousIssues.length)return {critical:[],dismissed:[],resolved:[]};return {critical:[],dismissed:[],resolved:packet.previousIssues.map(i=>{assert.ok(i.currentFields?.length);if(i.stage===6){assert.equal(i.currentFields.length,4);assert.ok(i.currentFields.every(f=>f.text.includes('before any paid commitment')));}else assert.ok(i.currentFields.every(f=>f.text.includes('Saved pricing excerpt')));return {issueId:i.issueId,reason:'Current replacement checked in PDF and against saved facts.',evidence:i.currentFields[0].text};})};},repair:async(snapshot,stage,issues,options)=>options.quality?snapshot:repairV2Stage(snapshot,stage,issues,async prompt=>{const p=JSON.parse(prompt);if(stage===2)return {changes:p.sections.map(x=>({id:x.id,text:x.section.endsWith('.0')?'Haunton House: $65 per hour, minor repairs $200, compared to our $45.':'Rock Top Bindery: $175 restoration, compared to our $135.'}))};assert.equal(stage,6);assert.equal(p.sections.length,4);return {changes:[]};},options)});
 assert.equal(run.verdict.approved,true);assert.equal(run.audit.qualityCreditsUsed,3);assert.equal(run.snapshot.marketIntelligence.analysis.report.research.competition[0].includes('$45'),false);assert.equal(run.snapshot.marketIntelligence.analysis.report.research.competition[1].includes('$135'),false);assert.deepEqual(run.snapshot.financialPlanning,marketPrep.snapshot.financialPlanning);assert.deepEqual(run.snapshot.answers,marketPrep.snapshot.answers);assert.ok(run.snapshot.marketingStrategy.plan.setup.every(t=>t.includes('before any paid commitment')));assert.ok(run.snapshot.marketingStrategy.plan.calendar.every(t=>t.title.includes('before any paid commitment')));
 console.log('PASS v65.5 production-like rejected mixed prices, redacted compound marketing quote, four fields gated, real PDF explicit closure');
 const {auditMarketReport}=await import('./market_ai.mjs');
 const report=structuredClone(actualMarket.marketIntelligence.analysis.report);report.limitations||=[];report.research.competition=['Haunton House: 65 USD per hour; $200 minor repair.','Rock Top Bindery: 175 USD leather restoration.','Stanley Book Repair: $175 for leather rebinding.'];
 const audited=auditMarketReport(report,{hasEvidence:true,evidence:actualMarket.marketIntelligence.analysis.sources,language:'en'});assert.match(audited.research.competition[0],/65 USD per hour; \$200/);assert.match(audited.research.competition[1],/175 USD/);assert.match(audited.research.competition[2],/price not confirmed/);
 console.log('PASS v65.5 upstream market source parser handles currency prefixes and prevents cross-competitor price copying');

}
