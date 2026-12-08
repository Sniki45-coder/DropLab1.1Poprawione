import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {reconcileConfirmedFinance,reviseFinalFinance} from './final_finance_repair.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {auditScenarioCapacity,auditFinanceArithmetic} from './final_quality.mjs';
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
 // The final judge finds a remaining S10 prose inconsistency after corrected finance.
 const originalText=lang==='en'?'Compare 450 USD including reserve against 450 USD spendable.':'Porównaj 450 PLN z rezerwą do 450 PLN dostępnych.';
 const corrected=lang==='en'?'Compare 450 USD including the protected reserve against the total budget of 600 USD.':'Porównaj 450 PLN z uwzględnieniem rezerwy do całego budżetu 600 PLN.';
 const working=structuredClone(next);working.deepStages.optimization.report.profitability=originalText;
 const state=snapshotWithProjectMemory(working,{previous:next});const frozen=structuredClone(state);
 const verdict={approved:false,decision:'revise',issues:[{stage:10,path:'S10',reason:'The calculation compares capital including the protected reserve against funds excluding that same reserve.',evidence:'Use one consistent basis.'}]};
 let calls=0,reviews=0;const diag=[];
 const repaired=await runFinalStageRepair({snapshot:state,verdict,financeRepair:()=>{throw Error('must not change finance')},produce:async prompt=>{
  const p=JSON.parse(prompt);assert.equal(p.stage,'S10');assert.equal(p.facts.language,lang);assert.equal(p.facts.finance.budgetComparison.totalBudget,600);assert.equal(p.facts.finance.budgetComparison.spendableBudget,450);assert.equal(p.facts.finance.budgetComparison.scenarios.realistic.capitalExcludingProtectedReserve,300);assert.equal(p.facts.finance.budgetComparison.scenarios.realistic.capitalIncludingProtectedReserve,450);
  assert.ok(Buffer.byteLength(prompt)<=26000);if(++calls===1)throw Error('Nieprawidłowy JSON.');assert.ok(p.formatRetry);
  const row=p.sections.find(r=>r.section==='profitability');assert.ok(row);return {changes:[{id:row.id,text:corrected}]};},review:async(candidate,gate)=>{reviews++;assert.equal(gate.blocked,false);assert.equal(candidate.deepStages.optimization.report.profitability,corrected);assert.equal(candidate.deepStages.optimization.report.summary,state.deepStages.optimization.report.summary);assert.deepEqual(candidate.answers,state.answers);assert.deepEqual(candidate.financialPlanning,state.financialPlanning);return {pdf:Buffer.from('fixture'),verdict:ok}},onDiagnostic:d=>diag.push(d)});
 assert.equal(repaired.approved,true,JSON.stringify(diag));assert.equal(calls,2);assert.equal(reviews,1);assert.equal(diag.filter(d=>d.code==='FINAL_REPAIR_FORMAT_RETRY').length,1);assert.deepEqual(state,frozen);
 for(const [failure,expected] of [['Nieprawidłowy JSON.',2],['HTTP 429',1],['HTTP 402',1],['HTTP 503',1]]){let count=0;const stopped=await runFinalStageRepair({snapshot:state,verdict,financeRepair:()=>{},produce:async()=>{count++;throw Error(failure)},review:()=>{throw Error('must not review')}});assert.equal(stopped.approved,false);assert.equal(count,expected);}
 let count=0;const invalid=await runFinalStageRepair({snapshot:state,verdict,financeRepair:()=>{},produce:async()=>{count++;return {changes:[{id:999,text:'invalid'}]}},review:()=>{throw Error('must not review')}});assert.equal(invalid.approved,false);assert.equal(count,2);
 count=0;const empty=await runFinalStageRepair({snapshot:state,verdict,financeRepair:()=>{},produce:async()=>{count++;return {changes:[]}},review:()=>{throw Error('must not review')}});assert.equal(empty.approved,false);assert.equal(count,1);
 console.log('PASS',lang,'Eugene finance basis, invalid JSON -> sparse correction -> independent review, preserved confirmed facts, bounded retry, no retry for transport/credit/quota');
}
const rows=[{text:'original A'},{text:'original B'}];assert.deepEqual(expandStageRepairResponse(rows,{changes:[{id:2,text:'new B'}]}),{texts:['original A','new B']});for(const changes of [[{id:0,text:'bad'}],[{id:3,text:'bad'}],[{id:1,text:'A'},{id:1,text:'B'}],[{id:1,text:12}]])assert.throws(()=>expandStageRepairResponse(rows,{changes}),/FINAL_REPAIR_RESPONSE_SHAPE/);
console.log('PASS sparse ID validation');
