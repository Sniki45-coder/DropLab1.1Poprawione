import assert from 'node:assert/strict';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {reconcileConfirmedFinance,reviseFinalFinance,FINAL_FINANCE_REPAIR_SYSTEM} from './final_finance_repair.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {runFinalStageRepair,FINAL_STAGE_REPAIR_SYSTEM} from './final_stage_repair.mjs';
// v5.26.49 — Eugene log v48: S07 "Financial profit figure inconsistent with the supplied finance baseline".
// Recalculation changes nothing, so the issue must reach S07 prose (never tables or calculations).
const en='I have mended wool sweaters by hand for five years but have never run a business. In Eugene, Oregon, I want to mend one small hole in an everyday wool sweater for 45 USD. It takes about 75 minutes of hands-on work. I own my tools, can spend at most 5 hours on repairs and 2 hours on admin each week, and want local drop-off by appointment only. No shipping or rush orders. I have not launched.\n\nProtected cash reserve: 150 USD. It is included in my starting budget and must not be spent.';
const pl='Chcę naprawiać jedną małą dziurę w wełnianym swetrze za 45 PLN. Naprawa trwa 75 minut. Mam własne narzędzia, mogę poświęcić maksymalnie 5 godzin na naprawy i 2 godziny na administrację w tygodniu.\n\nRezerwa gotówkowa: 150 PLN. Jest częścią budżetu startowego i nie wolno jej wydawać.';
const factors={pessimistic:{quantity:.7,growth:.7,description:'Conservative hypothetical demand'},realistic:{quantity:1,growth:1,description:'Baseline hypothetical demand'},optimistic:{quantity:1.55,growth:1,description:'Higher hypothetical demand'}};
function eugene(lang){
 const currency=lang==='en'?'USD':'PLN',a={idea_description:{value:lang==='en'?en:pl,informationStatus:'confirmed'},starting_budget:{value:`600 ${currency}`,informationStatus:'confirmed'}};
 const base={startup:[['Marketing setup',150],['Yarn purchases',100],['Location confirmation',50]],fixed:[['Transport',50],['Email setup',20],['Receipt forms',30]],unit:'repair',price:45,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:0,other:5},initialUnits:10,growth:.10,firstSaleWeek:1,monthsBeforeFirstSale:0,cashReserve:150,cashReserveFloor:150,confirmedProtectedReserve:{confirmed:true,amount:150,currency,source:'customer.answers.Legacy question wording'}};
 const x=syntheticCompletedProject();const s=snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[],answers:a,businessCountry:lang==='en'?'United States':'Polska',marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:`600 ${currency}`,team:'Solo'},productDevelopment:{approved:true,draft:{name:'Wool sweater repair',description:'Single hole repair'}},brandDevelopment:{...x.brand,approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios:Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])])),financialGuard:{budget:600,budgetMode:'known',protectedReserve:150},assumptions:['Cost figures require supplier validation.','Local demand is not verified yet.','Opening date depends on operational readiness.','All sales volumes are demand estimates.'],checks:['Verify materials with local supplier quotes.','Check local registration and insurance rules.','Measure actual hands-on repair duration.','Confirm payment method and local handoff.'],rationale:'These financial figures are illustrative estimates that require verification.'}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:1}},deepStages:structuredClone(x.deepStages)});
 return reconcileConfirmedFinance(s);
}
const ok={version:1,approved:true,decision:'accept',issues:[],hash:'simulated'};
for(const lang of ['en','pl']){
 const s=eugene(lang),p=s.financialPlanning.plan,op=p.scenarios.realistic.operating;assert.ok(Number.isInteger(op));
 const money=n=>lang==='en'?'$'+n:n+' PLN';
 const stale=lang==='en'?`The base case shows an annual operating profit of ${money(9999)}, an estimate that requires verification.`:`Scenariusz bazowy daje roczny wynik operacyjny ${money(9999)}; szacunek wymaga weryfikacji.`;
 const fixed=lang==='en'?`The base case shows an annual operating profit of ${money(op)}, an estimate that requires verification.`:`Scenariusz bazowy daje roczny wynik operacyjny ${money(op)}; szacunek wymaga weryfikacji.`;
 const snap=structuredClone(s);snap.financialPlanning.plan.rationale=stale;
 const issue={stage:7,path:'S07',reason:'Financial profit figure inconsistent with the supplied finance baseline',evidence:`Rationale states ${money(9999)} operating profit; baseline realistic operating is ${op}.`};
 const run=async(answer)=>{const diag=[],sections=[];let financeCalls=0,reviews=0;
  const produce=async(prompt,system=FINAL_STAGE_REPAIR_SYSTEM)=>{const q=JSON.parse(prompt);
   if(system===FINAL_FINANCE_REPAIR_SYSTEM){financeCalls++;return {changes:[]};}
   assert.equal(q.stage,'S07');assert.match(q.facts.finance.proseRule,/stale figure/);sections.push(...q.sections.map(x=>x.section));
   return {changes:q.sections.filter(x=>x.text.includes('9999')).map(x=>({id:x.id,text:answer}))};};
  const review=async(candidate,gate)=>{reviews++;return {verdict:candidate.financialPlanning.plan.rationale.includes('9999')?{approved:false,decision:'revise',issues:[issue]}:ok,pdf:Buffer.from('x')};};
  const result=await runFinalStageRepair({snapshot:snap,verdict:{approved:false,decision:'revise',issues:[issue]},produce,review,onDiagnostic:d=>diag.push(d),financeRepair:reviseFinalFinance});
  return {result,diag,sections,financeCalls,reviews};};
 const good=await run(fixed);
 assert.equal(good.result.approved,true);assert.equal(good.financeCalls,1);assert.equal(good.reviews,1);
 assert.equal(good.result.snapshot.financialPlanning.plan.rationale,fixed);
 assert.deepEqual(good.result.snapshot.financialPlanning.plan.scenarios,snap.financialPlanning.plan.scenarios);
 assert.deepEqual(good.result.snapshot.financialPlanning.plan.base.startup,snap.financialPlanning.plan.base.startup);
 assert.deepEqual(good.result.snapshot.answers,snap.answers);
 assert.ok(good.sections.length&&good.sections.every(x=>/^(?:rationale|assumptions\.\d+|checks\.\d+|base\.assetAdvice)$/.test(x)),good.sections.join(','));
 assert.ok(good.diag.some(d=>d.code==='FINAL_REPAIR_FINANCE_RECALCULATED'&&d.changed===false));
 assert.ok(good.diag.some(d=>d.code==='FINAL_REPAIR_FINANCE_PROSE'&&d.issues[0].evidence.includes('9999')));
 // An invented figure is rejected: nothing changes, report stays blocked.
 const bad=await run(fixed.replace(String(op),'12345'));
 assert.equal(bad.result.approved,false);assert.equal(bad.reviews,0);
 assert.ok(bad.diag.some(d=>d.code==='FINAL_REPAIR_STAGE_PROCESSED'&&d.stage===7&&d.unsafeChanges===1&&d.acceptedChanges===0));
 assert.equal(snap.financialPlanning.plan.rationale,stale);
 console.log('PASS',lang,'S07 stale profit in prose repaired after unchanged recalculation; tables locked; invented figure rejected; evidence logged');
}
