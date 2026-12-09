// v5.26.67 stage B: Final Judge v3 — one full scored audit type over editable rows with ids.
// Mock AI only (no paid calls). PL and EN. Covers: Portland path (critical found during a
// quality audit on an unchanged row returns to repair), candidate side effects, a judge that
// forgets an open issue, invalid row ids, score cap, resume, client checklist and wiring.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {prepareStableFinal} from './stable_final_export.mjs';
import {runFinalJudgeV3,makeV3Packet,validV3Audit,V3_SCHEMA,V3_SYSTEM,clientChecklist} from './final_judge_v3.mjs';
import {PROVENANCE_STAGES} from './provenance_map.mjs';
import {stableResultHash} from './ai_loop_guard.mjs';

function fixture(lang,s08Task){
 const en=lang==='en',currency=en?'USD':'PLN',x=syntheticCompletedProject();
 const a={idea_description:{value:en?'I mend wool sweaters by hand. One small hole repair costs 45 USD and takes 75 minutes. At most 5 hours of repairs and 2 hours of admin each week.\n\nProtected cash reserve: 150 USD. It is included in my starting budget and must not be spent.':'Naprawiam swetry. Naprawa kosztuje 45 PLN i trwa 75 minut. Maksymalnie 5 godzin napraw i 2 godziny administracji tygodniowo.\n\nRezerwa gotówkowa: 150 PLN. Jest częścią budżetu startowego i nie wolno jej wydawać.',informationStatus:'confirmed'},starting_budget:{value:`600 ${currency}`,informationStatus:'confirmed'}};
 const base={startup:[[en?'Marketing setup':'Marketing',150],[en?'Yarn purchases':'Włóczka',100],[en?'Location confirmation':'Ustalenie miejsca',50]],fixed:[[en?'Transport':'Transport',50],[en?'Email setup':'Poczta',20],[en?'Receipt forms':'Formularze',30]],unit:'repair',price:45,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:0,other:5},initialUnits:10,growth:.10,firstSaleWeek:1,monthsBeforeFirstSale:0,cashReserve:150,cashReserveFloor:150,confirmedProtectedReserve:{confirmed:true,amount:150,currency,source:'customer.answers.Legacy question wording'}};
 const factors={pessimistic:{quantity:.7,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.55,growth:1}};
 const scenarios=Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])]));
 const s=snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[{id:'idea_description',prompt:en?'Business idea':'Pomysł'},{id:'starting_budget',prompt:en?'Budget':'Budżet'}],answers:a,businessCountry:en?'United States':'Polska',finalizedAt:x.meta.generatedAt,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:`600 ${currency}`,team:'Solo'},productDevelopment:{approved:true,draft:{name:'Wool sweater repair',description:'Single hole repair'}},brandDevelopment:{...x.brand,name:'Fixture',approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios,financialGuard:{budget:600,budgetMode:'known',protectedReserve:150},assumptions:[],checks:[],rationale:en?'Verify demand.':'Sprawdź popyt.'}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:1,weeks:[{week:2,title:en?'Procurement':'Zakupy',objective:en?'Stock':'Zapas',tasks:[s08Task,en?'Book the venue for drop-off days.':'Zarezerwuj miejsce na dni przyjmowania.'],deliverable:en?'Stock':'Zapas',dependency:en?'Budget':'Budżet'}]}},deepStages:{...x.deepStages,guide:{report:{...x.deepStages.guide.report}}}});
 const prep=prepareStableFinal(s);assert.equal(prep.blocked,false,JSON.stringify(prep.verdict.issues));return prep;
}
const at=(s,p)=>p.split('.').reduce((x,k)=>x?.[k],s);
const versionHash=s=>stableResultHash(PROVENANCE_STAGES.map(r=>at(s,r.path)));
const stageRoot=(s,n)=>at(s,PROVENANCE_STAGES[n-1].path);
const edit=(s,stage,fn)=>{const next=structuredClone(s);fn(stageRoot(next,stage));return snapshotWithProjectMemory(next,{previous:s});};
const scores=(over={})=>Array.from({length:11},(_,i)=>({stage:i+1,score:over[i+1]??(i===10?5:i===9?6:i===8?7:8),feedback:'Improve actionable detail.',targetId:''}));
const rows=p=>p.chapters.flatMap(c=>c.editable);
const rowId=(p,needle)=>rows(p).find(r=>r.text.includes(needle))?.id;
const verdict=(over={},critical=[],resolved=[])=>({overall:8,chapters:scores(over),critical,resolved});

for(const lang of ['en','pl']){
 const en=lang==='en',cur=en?'USD':'PLN';
 const badSpend=en?'Buy the complete initial stock now with the whole 600 USD.':'Kup teraz cały początkowy zapas za całe 600 PLN.';
 const fixedSpend=en?'Buy initial stock only within the 450 USD spendable budget; never touch the protected reserve.':'Kupuj zapas wyłącznie w ramach dostępnych 450 PLN; nigdy nie naruszaj chronionej rezerwy.';
 const reason=en?'Spends the gross budget including the protected reserve.':'Wydaje budżet brutto razem z chronioną rezerwą.';

 // 0. Deterministic checklist and hints: values, and the Portland row is flagged.
 {
  const prep=fixture(lang,badSpend),p=makeV3Packet(prep.snapshot,{maxBytes:Infinity}),ref=JSON.parse(p.prompt).reference;
  const c=Object.fromEntries(clientChecklist(prep.snapshot).map(i=>[i.key,i.value]));
  assert.equal(c.totalBudget,600);assert.equal(c.protectedReserve,150);assert.equal(c.spendableBeforeStartup,450);assert.equal(c.currency,cur);assert.equal(c.price,45);
  const id=p.rows.find(r=>r.text===badSpend).id;assert.match(id,/^S08\.\d+$/);
  assert.ok(ref.suspectRows.some(x=>x.id===id),'gross-budget spending row is a suspect hint');
  assert.ok(!ref.suspectRows.some(x=>p.byId.get(x.id).text.includes(en?'venue':'miejsce')));
  assert.equal(JSON.parse(p.prompt).pages,undefined);assert.ok(p.rows.every(r=>r.stage>=2&&r.stage<=11));
  console.log('PASS',lang,'client checklist values and suspect hint on the gross-budget S08 row');
 }

 // 1. Portland path: the initial audit misses the S08 reserve error; the audit of a quality
 // candidate for S11 reports it on an UNCHANGED row; it returns to critical repair and is
 // fixed before issue. The issued version has a clean full audit.
 {
  const prep=fixture(lang,badSpend),trace=[],repairs=[];let s11=0;
  const ask=async({phase,stage,prompt,validator})=>{
   const p=JSON.parse(prompt);trace.push([phase,stage]);
   const bad=rowId(p,badSpend);
   let out;
   if(phase==='initial')out=verdict();
   else if(phase==='quality'){const improved={[stage]:9};out=bad?verdict(improved,[{id:bad,reason,conflictsWith:'clientChecklist.spendableBeforeStartup=450'}]):verdict(improved);}
   else out=verdict({},bad?[{id:bad,reason,conflictsWith:'spendable 450'}]:[],p.previousIssues.filter(i=>!i.currentText.includes(badSpend)).map(i=>({issueId:i.issueId,reason:'Row now uses the spendable budget.'})));
   assert.equal(validator(out),true);return out;
  };
  const repair=async(s,stage,issues,{quality,strategy})=>{
   repairs.push({stage,quality,strategy,issues});
   if(!quality&&stage===8){assert.deepEqual(issues[0].locatedPaths,['weeks.0.tasks.0']);assert.equal(issues[0].evidence,badSpend);return edit(s,8,r=>{r.weeks[0].tasks[0]=fixedSpend;});}
   if(quality)return edit(s,stage,r=>{r.summary=`${r.summary||''} ${en?'Concrete next step':'Konkretny następny krok'} ${++s11}.`;});
   return s;
  };
  const out=await runFinalJudgeV3({initial:prep,ask,repair,maxBytes:512000});
  assert.equal(out.snapshot.businessLaunch.plan.weeks[0].tasks[0],fixedSpend);
  assert.deepEqual(out.snapshot.answers,prep.snapshot.answers);
  assert.deepEqual(trace,[['initial',null],['quality',11],['critical',null],['quality',11],['quality',10]]);
  assert.ok(out.audit.notes.some(n=>n.kind==='quality-found-existing-critical'));
  assert.ok(out.audit.notes.some(n=>n.kind==='critical-row-corrected'&&n.path==='weeks.0.tasks.0'));
  assert.equal(out.audit.cleanAuditHash,versionHash(out.snapshot));assert.equal(out.audit.engine,'v3');
  assert.equal(out.audit.qualityCreditsUsed,3);assert.equal(out.audit.qualityAccepted,2);assert.equal(out.audit.judgeCalls,5);assert.equal(out.verdict.method,'final-judge-v2');
  assert.ok(repairs.filter(r=>r.quality).every(r=>/Quality attempt [123]\/3/.test(r.issues[0].reason)));
  console.log('PASS',lang,'Portland path: critical found in a quality audit on an unchanged row is repaired before issue');
 }

 // 2. A quality candidate that introduces a critical issue in the changed row is rejected;
 // the identical candidate is not sent to the judge again; the issued version is unchanged.
 {
  const prep=fixture(lang,fixedSpend),trace=[];const promise=en?'Every repair is guaranteed to last forever.':'Każda naprawa ma gwarancję trwałości na zawsze.';
  const ask=async({phase,stage,prompt})=>{const p=JSON.parse(prompt);trace.push(phase);const bad=rowId(p,promise);return bad?verdict({11:9},[{id:bad,reason:'Unsupported durability promise.',conflictsWith:'domain rule'}]):verdict();};
  const repair=async(s,stage,issues,{quality})=>quality?edit(s,stage,r=>{r.summary=promise;}):s;
  const out=await runFinalJudgeV3({initial:prep,ask,repair,maxBytes:512000});
  assert.equal(out.snapshot.deepStages.guide.report.summary,prep.snapshot.deepStages.guide.report.summary);
  assert.deepEqual(trace,['initial','quality']);assert.equal(out.audit.qualityAccepted,0);
  assert.ok(!out.audit.notes.some(n=>n.kind==='quality-found-existing-critical'));
  assert.ok(out.audit.notes.some(n=>n.kind==='quality-identical-rejected'));
  assert.equal(out.audit.cleanAuditHash,versionHash(out.snapshot));
  console.log('PASS',lang,'quality candidate introducing a critical issue is rejected; issued version keeps its clean audit');
 }

 // 3. A judge that forgets to answer an open issue does not close it: the unchanged row is
 // carried, attempts are bounded and the export stops without issuing.
 {
  const prep=fixture(lang,badSpend);let calls=0,first=true;
  const ask=async({prompt})=>{calls++;const p=JSON.parse(prompt);if(first){first=false;return verdict({},[{id:rowId(p,badSpend),reason,conflictsWith:'spendable 450'}]);}return verdict();};
  let n=0;const repair=async(s,stage,issues,{quality})=>quality?s:edit(s,8,r=>{r.weeks[0].tasks[1]=`${r.weeks[0].tasks[1]} (${++n})`;});
  await assert.rejects(runFinalJudgeV3({initial:prep,ask,repair,maxBytes:512000}),e=>e.code==='FINAL_V2_CRITICAL_NO_PROGRESS'&&e.issues.some(i=>i.path==='weeks.0.tasks.0'));
  assert.equal(calls,3);
  // An explicit resolution with a reason closes it.
  first=true;let closedCalls=0;
  const ask2=async({prompt})=>{closedCalls++;const p=JSON.parse(prompt);if(first){first=false;return verdict({},[{id:rowId(p,badSpend),reason,conflictsWith:'spendable 450'}]);}return verdict({},[],p.previousIssues.map(i=>({issueId:i.issueId,reason:'False alarm: amount is the total budget only as a reference.'})));};
  const out=await runFinalJudgeV3({initial:prep,ask:ask2,repair,maxBytes:512000});
  assert.ok(out.audit.notes.some(n=>n.kind==='critical-resolved'));assert.equal(out.audit.cleanAuditHash,versionHash(out.snapshot));
  console.log('PASS',lang,'unanswered open issue is carried and bounded; explicit resolution closes it');
 }

 // 4. Unknown row id: one retry with the invalid ids named, then fail closed.
 {
  const prep=fixture(lang,fixedSpend),systems=[];let k=0;
  const ask=async({system})=>{systems.push(system);return k++===0?verdict({},[{id:'S99.1',reason:'x',conflictsWith:''}]):verdict();};
  const out=await runFinalJudgeV3({initial:prep,ask,repair:async s=>s,maxBytes:512000});
  assert.match(systems[1],/S99\.1/);assert.ok(out.audit.notes.some(n=>n.kind==='judge-format-retry'));
  await assert.rejects(runFinalJudgeV3({initial:prep,ask:async()=>verdict({},[{id:'S99.1',reason:'x',conflictsWith:''}]),repair:async s=>s,maxBytes:512000}),e=>(e.code||e.message)==='FINAL_V2_INVALID_REVIEW');
  console.log('PASS',lang,'unknown row id gets one named retry, then fails closed');
 }

 // 5. Score cap and resume: a chapter with an open critical issue scores at most 6; an
 // interrupted run resumes from the checkpoint without repeating the initial audit.
 {
  const prep=fixture(lang,badSpend);let saved=null,stop=false;const trace=[];
  const ask=async({phase,prompt})=>{trace.push(phase);const p=JSON.parse(prompt),bad=rowId(p,badSpend);return verdict({8:9},bad?[{id:bad,reason,conflictsWith:'spendable 450'}]:[],p.previousIssues.map(i=>({issueId:i.issueId,reason:'Fixed.'})));};
  const repair=async(s,stage,issues,{quality})=>quality?s:edit(s,8,r=>{r.weeks[0].tasks[0]=fixedSpend;});
  await assert.rejects(runFinalJudgeV3({initial:prep,ask,repair:async(...a)=>{stop=true;throw Error('FINAL_V2_EXECUTION_BUDGET');},canContinue:()=>!stop,maxBytes:512000,onCheckpoint:s=>{saved=structuredClone(s);}}),/EXECUTION_BUDGET/);
  assert.equal(saved.version,3);assert.equal(saved.issues.length,1);
  assert.equal(saved.chapters.find(c=>c.stage===8).score,6);assert.ok(saved.overall<=6);
  trace.length=0;
  const out=await runFinalJudgeV3({initial:prep,ask,repair,maxBytes:512000,resume:saved});
  assert.equal(trace[0],'critical');assert.ok(!trace.includes('initial'));
  assert.equal(out.snapshot.businessLaunch.plan.weeks[0].tasks[0],fixedSpend);assert.equal(out.audit.initialOverall,8);
  assert.ok(out.audit.notes.some(n=>n.kind==='checkpoint-resumed'));
  console.log('PASS',lang,'score cap 6 with an open critical issue; interrupted run resumes without a new initial audit');
 }
}

// 7. Real repair producer (repairV2Stage → reviseOneFinalStage) with a mock model: the row id
// cited by the judge reaches the producer as exactly one targeted section.
{
 const {repairV2Stage}=await import('./final_judge_v2.mjs');
 for(const lang of ['en','pl']){
  const en=lang==='en',badSpend=en?'Buy the complete initial stock now with the whole 600 USD.':'Kup teraz cały początkowy zapas za całe 600 PLN.';
  const fixedText=en?'Buy initial stock only within the spendable budget after funding is confirmed; never touch the protected reserve.':'Kupuj zapas tylko w ramach dostępnego budżetu po potwierdzeniu finansowania; nigdy nie naruszaj chronionej rezerwy.';
  const prep=fixture(lang,badSpend),sent=[];
  const produce=async(prompt)=>{const r=JSON.parse(prompt);sent.push(r.sections.map(x=>x.section));return {changes:r.sections.filter(x=>x.text===badSpend).map(x=>({id:x.id,text:fixedText}))};};
  const ask=async({prompt})=>{const p=JSON.parse(prompt),bad=rowId(p,badSpend);return verdict({},bad?[{id:bad,reason:'Spends the protected reserve.',conflictsWith:'clientChecklist.protectedReserve=150'}]:[],[]);};
  const out=await runFinalJudgeV3({initial:prep,ask,repair:(s,stage,issues,o)=>repairV2Stage(s,stage,issues,produce,o),maxBytes:512000});
  assert.equal(out.snapshot.businessLaunch.plan.weeks[0].tasks[0],fixedText);
  assert.deepEqual(sent[0],['weeks.0.tasks.0'],'critical repair receives only the cited row');
  assert.equal(out.audit.cleanAuditHash,versionHash(out.snapshot));
  console.log('PASS',lang,'real repair producer edits exactly the row cited by id');
 }
}

// 6. Contracts: schema, validator, prompt, server wiring and v2 fallback.
{
 assert.deepEqual(Object.keys(V3_SCHEMA.properties),['overall','chapters','critical','resolved']);
 assert.deepEqual(V3_SCHEMA.properties.critical.items.required,['id','reason','conflictsWith']);
 assert.match(V3_SYSTEM,/clientChecklist/);assert.match(V3_SYSTEM,/SCORING SCALE/);assert.match(V3_SYSTEM,/exactly one of critical or resolved/);
 const p=makeV3Packet(fixture('en','Buy stock.').snapshot,{maxBytes:Infinity});
 assert.equal(validV3Audit({overall:8,chapters:scores(),critical:[],resolved:[]},p),true);
 assert.equal(validV3Audit({overall:8,chapters:scores().slice(1),critical:[],resolved:[]},p),false);
 assert.equal(validV3Audit({overall:8,chapters:scores(),critical:[],resolved:[{issueId:'P1',reason:'x'}]},p),false);
 assert.throws(()=>makeV3Packet(fixture('en','Buy stock.').snapshot,{maxBytes:1000}),e=>e.code==='FINAL_V2_INPUT_LIMIT');
 const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 assert.match(server,/import \{runFinalJudgeV3\} from '\.\/final_judge_v3\.mjs'/);
 assert.match(server,/DROP_LAB_FINAL_JUDGE_ENGINE/);assert.match(server,/immutable-v67-final-judge-v3/);assert.match(server,/immutable-v66-final-judge-v2/);
 assert.match(server,/responseValidator:validator\|\|/);
 console.log('PASS v3 schema, validator, prompt, server wiring and v2 fallback');
}
