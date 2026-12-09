// v5.26.66 stage A: issuance only after a clean FULL audit of the exact issued
// version; critical issues found during quality attempts return to critical repair;
// scores come from every full audit and are capped by open critical issues.
// Mock AI only (no paid calls). Scenario mirrors the Portland production log:
// the judge misses a gross-budget/reserve instruction in S08 during the critical
// phase and only reports it during the third quality attempt.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {prepareStableFinal} from './stable_final_export.mjs';
import {runFinalJudgeV2,validV2Response,V2_SCHEMAS,V2_SYSTEM} from './final_judge_v2.mjs';
import {finalJudgeThinkingLevel} from './comparative_ai.mjs';
import {PROVENANCE_STAGES} from './provenance_map.mjs';
import {stableResultHash} from './ai_loop_guard.mjs';
function fixture(lang){
 const en=lang==='en',currency=en?'USD':'PLN',x=syntheticCompletedProject();
 const a={idea_description:{value:en?'I mend wool sweaters by hand. One small hole repair costs 45 USD and takes 75 minutes. At most 5 hours of repairs and 2 hours of admin each week.\n\nProtected cash reserve: 150 USD. It is included in my starting budget and must not be spent.':'Naprawiam swetry. Naprawa kosztuje 45 PLN i trwa 75 minut. Maksymalnie 5 godzin napraw i 2 godziny administracji tygodniowo.\n\nRezerwa gotówkowa: 150 PLN. Jest częścią budżetu startowego i nie wolno jej wydawać.',informationStatus:'confirmed'},starting_budget:{value:`600 ${currency}`,informationStatus:'confirmed'}};
 const base={startup:[[en?'Marketing setup':'Marketing',150],[en?'Yarn purchases':'Włóczka',100],[en?'Location confirmation':'Ustalenie miejsca',50]],fixed:[[en?'Transport':'Transport',50],[en?'Email setup':'Poczta',20],[en?'Receipt forms':'Formularze',30]],unit:'repair',price:45,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:0,other:5},initialUnits:10,growth:.10,firstSaleWeek:1,monthsBeforeFirstSale:0,cashReserve:150,cashReserveFloor:150,confirmedProtectedReserve:{confirmed:true,amount:150,currency,source:'customer.answers.Legacy question wording'}};
 const factors={pessimistic:{quantity:.7,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.55,growth:1}};
 const scenarios=Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])]));
 return snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[{id:'idea_description',prompt:en?'Business idea':'Pomysł'},{id:'starting_budget',prompt:en?'Budget':'Budżet'}],answers:a,businessCountry:en?'United States':'Polska',finalizedAt:x.meta.generatedAt,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:`600 ${currency}`,team:'Solo'},productDevelopment:{approved:true,draft:{name:'Wool sweater repair',description:'Single hole repair'}},brandDevelopment:{...x.brand,name:'Fixture',approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios,financialGuard:{budget:600,budgetMode:'known',protectedReserve:150},assumptions:[],checks:[],rationale:en?'Verify demand.':'Sprawdź popyt.'}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:1}},deepStages:{...x.deepStages,guide:{report:{...x.deepStages.guide.report}}}});
}
const scores=(over={})=>Array.from({length:11},(_,i)=>({stage:i+1,score:over[i+1]??(i===10?5:i===9?6:i===8?7:8),feedback:'Improve actionable detail.'}));
const stageRoot=(s,n)=>PROVENANCE_STAGES[n-1].path.split('.').reduce((x,k)=>x[k],s);
const versionHash=s=>stableResultHash(PROVENANCE_STAGES.map(r=>r.path.split('.').reduce((x,k)=>x?.[k],s)));
const candidate=(s,stage,fn)=>{const next=structuredClone(s);fn(stageRoot(next,stage));return snapshotWithProjectMemory(next,{previous:s});};
// Page layout mirrors chapter starts; S08 and S11 pages carry the real saved text.
function read(src){const chapters=Object.fromEntries(Array.from({length:11},(_,i)=>['chapter-'+(i+1),i+2]));chapters['chapter-A']=13;
 const pages=[{page:1,text:'Complete business report'},...Array.from({length:11},(_,i)=>({page:i+2,text:i===0?'Venue not decided':i===7?(src.launch.plan.weeks||[]).flatMap(w=>w.tasks||[]).join(' ')||'Launch plan':i===10?src.deepStages.guide.report.summary:`Section ${i+1} content for review.`})),{page:13,text:'Appendix and references'}];return {chapters,pages};}
for(const lang of ['en','pl']){
 const en=lang==='en',cur=en?'USD':'PLN';
 // 1. Portland path: critical found only during a quality attempt, in an UNCHANGED stage.
 {
  const s=fixture(lang);
  const badSpend=en?'Buy the complete initial stock now with the whole 600 USD, including the protected reserve if needed.':'Kup teraz cały początkowy zapas za całe 600 PLN, w razie potrzeby także z chronionej rezerwy.';
  const fixed=en?'Buy initial stock only within the 450 USD spendable budget; never touch the protected reserve.':'Kupuj zapas wyłącznie w ramach dostępnych 450 PLN; nigdy nie naruszaj chronionej rezerwy.';
  s.businessLaunch.plan.weeks=[{week:2,title:en?'Procurement':'Zakupy',objective:en?'Stock':'Zapas',tasks:[badSpend],deliverable:en?'Stock':'Zapas',dependency:en?'Budget':'Budżet'}];
  const prep=prepareStableFinal(s);assert.equal(prep.blocked,false,JSON.stringify(prep.verdict.issues));
  const saved=prep.snapshot.businessLaunch.plan.weeks[0].tasks[0];assert.ok(saved.length>=18);
  const finding={stage:8,reason:en?'Purchase instruction spends the gross budget and the protected reserve.':'Polecenie zakupu wydaje budżet brutto i chronioną rezerwę.',evidence:saved,reference:`Spendable budget before startup (excluding reserve) = 450 ${cur}`};
  const trace=[];let qualityCalls=0;
  const ask=async({phase,stage,prompt,validation})=>{const p=JSON.parse(prompt);trace.push(phase);
   if(phase==='initial')return {overall:9,chapters:scores(),critical:[]}; // judge misses it
   if(phase==='quality'){qualityCalls++;return qualityCalls===1?{chapter:{stage,score:9,feedback:'Better.'},critical:[finding]}:{chapter:{stage,score:9,feedback:'Better.'},critical:[]};}
   assert.equal(validation,p.reviewScope?'critical':'criticalFull');
   const closing=p.previousIssues.filter(i=>i.stage===8);
   return {overall:8,chapters:scores(),critical:[],dismissed:[],resolved:closing.map(i=>({issueId:i.issueId,reason:'Purchase now limited to spendable cash.',evidence:fixed}))};
  };
  const repairs=[];
  const repair=async(snap,stage,issues,{quality})=>{repairs.push([stage,quality]);return candidate(snap,stage,r=>{if(quality)r.summary=(en?'Concrete next step ':'Konkretny krok ')+repairs.length+'.';else{assert.equal(stage,8);r.weeks[0].tasks[0]=fixed;}});};
  const result=await runFinalJudgeV2({initial:prep,render:async x=>x,read:async x=>read(x),ask,repair,crossCheck:true});
  assert.equal(result.verdict.approved,true);
  assert.equal(result.snapshot.businessLaunch.plan.weeks[0].tasks[0],fixed,'pre-existing critical must be repaired before issue');
  assert.ok(result.audit.notes.some(n=>n.kind==='quality-found-existing-critical'));
  assert.ok(repairs.some(([st,q])=>st===8&&q===false));
  assert.equal(result.audit.cleanAuditHash,versionHash(result.snapshot));
  assert.equal(trace.at(-1),'critical','issued version received a final full audit');
  assert.deepEqual(result.snapshot.answers,prep.snapshot.answers);assert.deepEqual(result.snapshot.financialPlanning,prep.snapshot.financialPlanning);
  console.log('PASS',lang,'Portland path: critical found in a quality attempt returns to critical repair; issued version fully re-audited');
 }
 // 2. An accepted quality change that the final full audit finds critical is reverted.
 {
  const prep=prepareStableFinal(fixture(lang));const original=prep.snapshot.deepStages.guide.report.summary;
  const unsafe=en?'Zero risk guaranteed: the venue is already confirmed and insured.':'Zero ryzyka gwarantowane: lokal jest już potwierdzony i ubezpieczony.';
  let attempt=0;const trace=[];
  const result=await runFinalJudgeV2({initial:prep,render:async x=>x,read:async x=>read(x),
   ask:async({phase,stage})=>{trace.push(phase);if(phase==='initial')return {overall:8,chapters:scores(),critical:[]};if(phase==='quality')return {chapter:{stage,score:9,feedback:'Looks better.'},critical:[]};
    return {overall:7,chapters:scores(),critical:[{stage:11,reason:en?'Unsupported guarantee and false venue confirmation.':'Niepoparta gwarancja i fałszywe potwierdzenie lokalu.',evidence:unsafe,reference:'Venue not decided'}],dismissed:[],resolved:[]};},
   repair:async(snap,stage)=>++attempt===1?candidate(snap,stage,r=>{r.summary=unsafe;}):snap});
  assert.equal(result.verdict.approved,true);assert.equal(result.snapshot.deepStages.guide.report.summary,original);
  assert.ok(result.audit.notes.some(n=>n.kind==='quality-change-reverted'));assert.deepEqual(trace,['initial','quality','critical']);
  assert.equal(result.audit.cleanAuditHash,versionHash(result.snapshot));
  console.log('PASS',lang,'quality change introducing a critical issue is reverted to the last clean audited version');
 }
}
// 3. Scores: a chapter with an open critical issue is capped at 6 and so is overall.
{
 const s=fixture('en');s.deepStages.guide.report.summary='The venue is already confirmed for every booking.';
 const prep=prepareStableFinal(s);const first=[];
 const issue={stage:11,reason:'Unconfirmed venue presented as confirmed.',evidence:'The venue is already confirmed for every booking.',reference:'Venue not decided'};
 const result=await runFinalJudgeV2({initial:prep,render:async x=>x,read:async x=>read(x),onCheckpoint:c=>first.push(structuredClone({chapters:c.chapters,overall:c.overall})),
  ask:async({phase,prompt,stage})=>{const p=JSON.parse(prompt);if(phase==='initial')return {overall:10,chapters:scores({11:10}),critical:[issue]};if(phase==='quality')return {chapter:{stage,score:9,feedback:'ok'},critical:[]};return {overall:8.2,chapters:scores({11:8}),critical:[],dismissed:[],resolved:p.previousIssues.map(i=>({issueId:i.issueId,reason:'Fixed.',evidence:'Confirm the venue in writing before any booking.'}))};},
  repair:async(snap,stage,issues,{quality})=>quality?snap:candidate(snap,stage,r=>{r.summary='Confirm the venue in writing before any booking.';})});
 assert.equal(first[0].chapters.find(c=>c.stage===11).score,6);assert.equal(first[0].overall,6);
 assert.equal(result.audit.initialOverall,10);assert.equal(result.audit.finalOverall,8.2);assert.equal(result.audit.chapters.find(c=>c.stage===11).score,8);
 assert.ok(result.audit.notes.some(n=>n.kind==='score-capped-critical'));
 console.log('PASS score cap 6 for chapters with open critical issues; full audits refresh all scores');
}
// 4. No execution budget left for the final audit: issue the last clean audited version, never an unaudited one.
{
 const prep=prepareStableFinal(fixture('en'));const original=prep.snapshot.deepStages.guide.report.summary;let asks=0;
 const result=await runFinalJudgeV2({initial:prep,render:async x=>x,read:async x=>read(x),canContinue:()=>asks<2,
  ask:async({phase,stage})=>{asks++;return phase==='initial'?{overall:8,chapters:scores(),critical:[]}:{chapter:{stage,score:9,feedback:'ok'},critical:[]};},
  repair:async(snap,stage)=>candidate(snap,stage,r=>{r.summary='An improved but not fully audited summary.';})});
 assert.equal(result.snapshot.deepStages.guide.report.summary,original);assert.ok(result.audit.notes.some(n=>n.kind==='reverted-to-last-clean-audit'));assert.equal(result.audit.cleanAuditHash,versionHash(result.snapshot));
 console.log('PASS budget exhausted after accepted quality: last clean audited version issued');
}
// 5. Contracts: scored full audit schema, judge thinking level, server wiring.
assert.equal(validV2Response('criticalFull',{overall:8,chapters:scores(),critical:[],dismissed:[],resolved:[]}),true);
assert.equal(validV2Response('criticalFull',{critical:[],dismissed:[],resolved:[]}),false);
assert.equal(validV2Response('critical',{critical:[],dismissed:[],resolved:[]}),true);
assert.deepEqual(V2_SCHEMAS.criticalFull.required,['overall','chapters','critical','dismissed','resolved']);
assert.match(V2_SYSTEM.criticalFull,/FULL scored audit/);assert.match(V2_SYSTEM.initial,/SCORING SCALE/);assert.match(V2_SYSTEM.quality,/pre-existing problems/);
assert.equal(finalJudgeThinkingLevel(undefined),'medium');assert.equal(finalJudgeThinkingLevel('HIGH'),'high');assert.equal(finalJudgeThinkingLevel('bogus'),'medium');
const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
assert.match(server,/validation=phase(?:,validator=null)?\}\)=>\{/);assert.match(server,/validV2Response\(validation,r,stage\)/);assert.match(server,/immutable-v66-final-judge-v2/);
console.log('PASS scored full-audit schema, configurable judge thinking level, server validation wiring');
