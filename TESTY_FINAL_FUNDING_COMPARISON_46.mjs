import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {reconcileConfirmedFinance,reviseFinalFinance} from './final_finance_repair.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {auditScenarioCapacity,auditFinanceArithmetic,auditFundingComparisonBasis} from './final_quality.mjs';
import {auditFinanceSemantics} from './finance_semantics.mjs';
import {runFinalStageRepair,expandStageRepairResponse} from './final_stage_repair.mjs';
import {repairGate} from './targeted_repair.mjs';
import {buildServiceContract} from './service_contract.mjs';
const ok={version:1,approved:true,decision:'accept',issues:[],hash:'simulated'};
const en='I have mended wool sweaters by hand for five years but have never run a business. In Eugene, Oregon, I want to mend one small hole in an everyday wool sweater for 45 USD. It takes about 75 minutes of hands-on work. I own my tools, can spend at most 5 hours on repairs and 2 hours on admin each week, and want local drop-off by appointment only. No shipping or rush orders. I have not launched.\n\nProtected cash reserve: 150 USD. It is included in my starting budget and must not be spent.';
const pl='Chcę naprawiać jedną małą dziurę w wełnianym swetrze za 45 PLN. Naprawa trwa 75 minut. Mam własne narzędzia, mogę poświęcić maksymalnie 5 godzin na naprawy i 2 godziny na administrację w tygodniu.\n\nRezerwa gotówkowa: 150 PLN. Jest częścią budżetu startowego i nie wolno jej wydawać.';
const factors={pessimistic:{quantity:.7,growth:.7,description:'Conservative hypothetical demand'},realistic:{quantity:1,growth:1,description:'Baseline hypothetical demand'},optimistic:{quantity:1.55,growth:1,description:'Higher hypothetical demand'}};
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');const fpSource=html.slice(html.indexOf('function fpCompute('),html.indexOf('function fpBuildDemo('));
const v=vm.createContext({globalThis:{DLCapacity:globalThis.DLCapacity},fpScenarios:factors});vm.runInContext(fpSource,v);
for(const lang of ['en','pl']){
 const currency=lang==='en'?'USD':'PLN',a={idea_description:{value:lang==='en'?en:pl,informationStatus:'confirmed'},starting_budget:{value:`600 ${currency}`,informationStatus:'confirmed'}};
 const base={startup:[['Marketing setup',150],['Yarn purchases',100],['Location confirmation',50]],fixed:[['Transport',50],['Email setup',20],['Receipt forms',30]],unit:'repair',price:45,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:0,other:5},initialUnits:10,growth:.10,firstSaleWeek:1,monthsBeforeFirstSale:0,cashReserve:150,cashReserveFloor:150,confirmedProtectedReserve:{confirmed:true,amount:150,currency,source:'customer.answers.Legacy question wording'}};
 const x=syntheticCompletedProject();const s=snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[],answers:a,businessCountry:lang==='en'?'United States':'Polska',marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:`600 ${currency}`,team:'Solo'},productDevelopment:{approved:true,draft:{name:'Wool sweater repair',description:'Single hole repair'}},brandDevelopment:{...x.brand,approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios:Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])])),financialGuard:{budget:600,budgetMode:'known',protectedReserve:150},assumptions:['Cost figures require supplier validation.','Local demand is not verified yet.','Opening date depends on operational readiness.','All sales volumes are demand estimates.'],checks:['Verify materials with local supplier quotes.','Check local registration and insurance rules.','Measure actual hands-on repair duration.','Confirm payment method and local handoff.'],rationale:'These financial figures are illustrative estimates that require verification.'}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:1}},deepStages:structuredClone(x.deepStages)});
 const original=structuredClone(s);
 const capacity=globalThis.DLCapacity.capacityFromAnswers(a);assert.equal(capacity.minutesPerWeek,300);assert.equal(capacity.adminMinutesPerWeek,120);
 const one=globalThis.DLCapacity.singleServiceFromAnswers(a,currency);assert.equal(one.price,45);assert.equal(one.serviceMinutes,75);
 const catalog=buildServiceContract({currency,project:{answers:a},product:s.productDevelopment});assert.equal(catalog.services[0].serviceMinutes,75);
 assert.equal(s.financialPlanning.plan.scenarios.optimistic.monthly[11].units,44); // uncapped fixture
 const next=reconcileConfirmedFinance(s),p=next.financialPlanning.plan;
 assert.equal(p.base.confirmedCapacity.minutesPerWeek,300);assert.equal(p.base.confirmedCapacity.adminMinutesPerWeek,120);assert.equal(p.base.serviceMinutes,75);assert.equal(p.base.price,45);assert.equal(p.base.cashReserve,150);assert.deepEqual(p.base.confirmedProtectedReserve,base.confirmedProtectedReserve);
 assert.equal(p.financialGuard.availableAfterReserve,450);assert.equal(p.scenarios.realistic.start,300);assert.equal(p.scenarios.realistic.fixed,100);assert.equal(p.scenarios.optimistic.monthly[11].revenue,720);assert.equal(p.scenarios.optimistic.monthly[11].operating,460);
 for(const [k,sc] of Object.entries(p.scenarios)){assert.ok(sc.monthly.every(m=>m.units<=16&&m.capacity.usedMinutes<=1200&&m.capacity.weeklySchedule.every(w=>w.usedMinutes<=300)));assert.deepEqual(JSON.parse(JSON.stringify(v.fpCompute(p.base,k,factors[k]))),sc);}
 assert.equal(auditScenarioCapacity(next).filter(i=>i.severity==='blocking').length,0);assert.equal(auditFinanceArithmetic(next).filter(i=>i.severity==='blocking').length,0);assert.deepEqual(auditFinanceSemantics(p),[]);assert.deepEqual(s,original);assert.deepEqual(next.answers,s.answers);assert.equal(reconcileConfirmedFinance(next),next);

 const m=n=>`${n} ${currency}`;
 const report=next.deepStages.optimization.report;
 const single=lang==='en'?'Requires upfront capital from the $450 available budget and adds a small inventory management task to the admin hours.':'Wymaga kapitału z dostępnego budżetu 450 PLN i dodatkowej obsługi zapasów.';
 const wrong=lang==='en'?`Required capital including reserve is ${m(450)} versus ${m(450)} available after reserve.`:`Wymagany kapitał z rezerwą to ${m(450)} wobec dostępnych ${m(450)}.`;
 const correct=lang==='en'?`Capital including protected reserve requires ${m(450)} versus the total budget of ${m(600)}.`:`Kapitał z rezerwą wynosi ${m(450)} wobec całego budżetu ${m(600)}.`;
 const net=lang==='en'?`Capital excluding reserve requires ${m(300)} versus ${m(450)} available.`:`Kapitał bez rezerwy wymaga ${m(300)} wobec dostępnych ${m(450)}.`;
 const verify=(text,count)=>{const copy=structuredClone(next);copy.deepStages.optimization.report={summary:text};assert.equal(auditFundingComparisonBasis(copy).length,count,text);};
 verify(single,0);verify(wrong,1);verify(correct,0);verify(net,0);
 verify(lang==='en'?`The budget is ${m(600)}. ${wrong}`:`Budżet wynosi ${m(600)}. ${wrong}`,1);
 verify(lang==='en'?`Available budget: ${m(450)}. Required capital including reserve: ${m(450)}.`:`Dostępny budżet: ${m(450)}. Kapitał z rezerwą: ${m(450)}.`,0);
 const candidate=structuredClone(next);candidate.deepStages.optimization.report.summary=wrong;candidate.deepStages.optimization.report.levers=[{change:lang==='en'?'Validate demand before expanding.':'Zweryfikuj popyt przed rozszerzeniem.',tradeoff:wrong}];const originalLever=candidate.deepStages.optimization.report.levers[0].change;
 const state=snapshotWithProjectMemory(candidate,{previous:next});const frozen=structuredClone(state);const checks=auditFundingComparisonBasis(state);assert.equal(checks.length,2);
 const verdict={approved:false,decision:'revise',issues:checks.map(i=>({...i,stage:10,reason:i.message,evidence:i.code}))};let calls=0,reviews=0;const logs=[];
 const result=await runFinalStageRepair({snapshot:state,verdict,financeRepair:()=>{throw Error('must not change finance')},produce:async prompt=>{
  const p=JSON.parse(prompt);calls++;assert.equal(p.stage,'S10');assert.equal(p.issues.length,calls===1?2:1);assert.equal(p.sections.length,calls===1?2:1);assert.equal(p.facts.finance.budgetComparison.totalBudget,600);assert.equal(p.facts.finance.budgetComparison.spendableBudget,450);assert.equal(p.facts.finance.maxNewSpendingAfterStartup,150);
  assert.ok(p.issues.every(i=>i.checkedSection));const row=p.sections.find(r=>r.section===(calls===1?'summary':'levers.0.tradeoff'));assert.ok(row);return {changes:[{id:row.id,text:correct}]};
 },review:async(c,gate)=>{reviews++;assert.equal(gate.blocked,false);assert.equal(c.deepStages.optimization.report.summary,correct);assert.equal(c.deepStages.optimization.report.levers[0].tradeoff,correct);assert.equal(c.deepStages.optimization.report.levers[0].change,originalLever);assert.deepEqual(c.answers,state.answers);assert.deepEqual(c.financialPlanning,state.financialPlanning);return {pdf:Buffer.from('fixture'),verdict:ok}},onDiagnostic:d=>logs.push(d)});
 assert.equal(result.approved,true,JSON.stringify(logs));assert.equal(calls,2);assert.equal(reviews,1);assert.equal(logs.filter(d=>d.code==='FINAL_REPAIR_DETERMINISTIC_BLOCK').length,1);assert.deepEqual(state,frozen);
 console.log('PASS',lang,'one amount is not a comparison; equal distinct amounts; gross/net basis; focused second round; immutable inputs');
}
for(const [currency,full,free,text] of [['USD',1153.4,750,'The requirement is $1,153.40 in capital versus $750 available.'],['PLN',1153.4,750,'Kapitał wynosi 1 153,40 zł wobec dostępnych 750 PLN.'],['GBP',1153.4,750,'Required capital £1,153.40 versus £750 available.'],['EUR',1153.4,750,'Required capital 1.153,40 EUR versus 750 EUR available.']]){
 const p={financialPlanning:{plan:{currency,financialGuard:{budget:1000,protectedReserve:250,availableAfterReserve:free,scenarios:{realistic:{requiredTotalCapital:full}}}}},deepStages:{reality:{report:{summary:text}}}};assert.equal(auditFundingComparisonBasis(p).length,1,currency);
}
console.log('PASS currency placement and grouping for USD PLN GBP EUR');
