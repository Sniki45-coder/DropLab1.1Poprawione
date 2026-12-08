import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {createReportHTML} from './report_print.mjs';
import {generateDirectPDF} from './report_pdf.mjs';
import {auditFinalPacket,finalAuditPacket,readRenderedPDF,tagAuditPages,reportSourceFromSnapshot} from './final_pdf_judge.mjs';
import {costLedger,newSpendingLimit,verifyMixedCostFinding,auditIncrementalSpending,clarifyNewSpending,financeTotalsLabels} from './final_funding_facts.mjs';
import {auditFinanceArithmetic} from './final_quality.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {runFinalStageRepair} from './final_stage_repair.mjs';
const accept={winner:'A',decision:'accept',critical:false,reason:'Synthetic acceptance',corrections:[]};
for(const lang of ['en','pl']){
 const en=lang==='en',currency=en?'USD':'PLN',m=n=>`${n} ${currency}`,x=syntheticCompletedProject();
 const base={startup:[[en?'Marketing setup':'Przygotowanie marketingu',150],[en?'Yarn purchases':'Zakup włóczki',100],[en?'Location confirmation':'Ustalenie miejsca',50]],fixed:[[en?'Transport':'Transport',50],[en?'Email setup':'Poczta firmowa',20],[en?'Receipt forms':'Formularze',30]],unit:'repair',price:45,unitCost:10,initialUnits:10,growth:0,cashReserve:150,cashReserveFloor:150};
 const scenarios=Object.fromEntries(['pessimistic','realistic','optimistic'].map(k=>[k,computeFinanceScenario(base,k,{quantity:1,growth:1})]));
 const plan={...x.finance.plan,currency,base,scenarios,financialGuard:{currency,budget:600,protectedReserve:150,availableAfterReserve:450,scenarios:Object.fromEntries(Object.keys(scenarios).map(k=>[k,{requiredCapital:450,fundingGap:0}]))}};
 const falseBudget=en?`Requires upfront capital from the ${m(450)} available budget and adds a small inventory management task.`:`Wymaga kapitału z dostępnego budżetu ${m(450)} i dodatkowej obsługi zapasów.`;
 const actualCost=en?`Spend ${m(450)} on new inventory.`:`Wydaj ${m(450)} na nowe zapasy.`;
 const correctCost=en?`The proposed inventory costs ${m(450)} and requires additional funding; do not purchase until confirmed.`:`Nowe zapasy kosztują ${m(450)} i wymagają dodatkowego finansowania; nie kupuj przed potwierdzeniem.`;
 const s=snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[],answers:{starting_budget:{value:m(600),informationStatus:'confirmed'}},marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:m(600)},productDevelopment:{...x.product,approved:true},brandDevelopment:{...x.brand,approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan},businessLaunch:{...x.launch,completed:true},deepStages:{...x.deepStages,optimization:{report:{...x.deepStages.optimization.report,constraints:[],levers:[{change:'Test an add-on',tradeoff:falseBudget}]}},guide:{report:{...x.deepStages.guide.report,summary:actualCost}}}});
 assert.equal(costLedger(plan).oneTimeStartup.total,300);assert.equal(costLedger(plan).monthlyFixed.total,100);assert.equal(newSpendingLimit(plan),150);assert.equal(newSpendingLimit({...plan,financialGuard:{...plan.financialGuard,budgetMode:'estimate'}}),null);
 const checks=auditIncrementalSpending(s);assert.deepEqual(checks.map(i=>i.path),['optimization.levers.0.tradeoff','guide.summary']);
 const pre=clarifyNewSpending(s);assert.deepEqual(pre.paths,['optimization.levers.0.tradeoff']);assert.match(pre.snapshot.deepStages.optimization.report.levers[0].tradeoff,/150/);assert.equal(pre.snapshot.deepStages.guide.report.summary,actualCost);assert.deepEqual(pre.snapshot.financialPlanning,s.financialPlanning);assert.deepEqual(pre.snapshot.answers,s.answers);
 assert.deepEqual(auditIncrementalSpending(pre.snapshot).map(i=>i.path),['guide.summary']);
 const clean=structuredClone(pre.snapshot);clean.deepStages.guide.report.summary=correctCost;assert.equal(auditIncrementalSpending(clean).length,0);assert.equal(clarifyNewSpending(clean).snapshot,clean);
 for(const val of [en?`The ${m(450)} spendable budget is before startup.`:`Dostępny budżet ${m(450)} jest przed kosztami startowymi.`,en?`Inventory already included in startup costs: ${m(450)}.`:`Zapasy już uwzględnione w kosztach startowych: ${m(450)}.`]){const n=structuredClone(clean);n.deepStages.guide.report.summary=val;assert.equal(auditIncrementalSpending(n).length,0);}
 const html=createReportHTML(reportSourceFromSnapshot(clean)),labels=financeTotalsLabels(lang);assert.ok(html.includes(labels.start));assert.ok(html.includes(labels.fixed));assert.ok(html.indexOf(labels.start)<html.indexOf(labels.fixed));
 // Real Chromium render -> the production pdftotext -layout extraction.
 const pdf=await generateDirectPDF(reportSourceFromSnapshot(clean));if(process.env.DL48_TEST_PDF_DIR)writeFileSync(`${process.env.DL48_TEST_PDF_DIR}/${lang}.pdf`,pdf);
 const rendered=await readRenderedPDF(pdf),pages=tagAuditPages(rendered),financeText=pages.filter(x=>x.stages.includes('S07')).map(x=>x.text).join('\n');
 assert.ok(financeText.includes(labels.start),financeText);assert.ok(financeText.includes(labels.fixed));assert.ok(financeText.indexOf(labels.start)<financeText.indexOf(labels.fixed));
 const mixed={stage:7,reason:en?`Startup expense total mismatch; itemised costs sum to ${m(400)} but total declared ${m(300)}, causing a budget overrun.`:`Niezgodność sumy kosztów startowych: pozycje dają ${m(400)}, a suma to ${m(300)}.`,evidence:en?'Itemised cost tables':'Pozycje tabel kosztów'};
 assert.equal(verifyMixedCostFinding(clean,mixed,pages),true);assert.equal(verifyMixedCostFinding(clean,{...mixed,reason:'Startup expense total mismatch'},pages),false);assert.equal(verifyMixedCostFinding(clean,mixed,[{stages:['S07'],text:'No table evidence'}]),false);
 // A mixed cost allegation bundled with a separate cash-flow concern is NOT dismissed.
 assert.equal(verifyMixedCostFinding(clean,{...mixed,evidence:mixed.evidence+(en?' and cash-flow reserve is unaccounted for.':' oraz brak rezerwy w przepływach gotówkowych.')},pages),false);
 const overrun=structuredClone(clean);overrun.financialPlanning.plan.financialGuard.scenarios.pessimistic.fundingGap=50;
 assert.equal(verifyMixedCostFinding(overrun,{...mixed,reason:mixed.reason+(en?' Funding shortfall.':' Niedobór finansowania.')},pages),false);
 const badRender=pages.map(x=>({...x,text:x.text.replace(en?/Marketing setup\s+US\$150/:/Przygotowanie marketingu\s+150\s*zł/,en?'Marketing setup US$250':'Przygotowanie marketingu 250 zł')}));
 assert.notDeepEqual(badRender,pages);assert.equal(verifyMixedCostFinding(clean,mixed,badRender),false);
 const invalid=structuredClone(clean);invalid.financialPlanning.plan.scenarios.realistic.start=400;assert.equal(verifyMixedCostFinding(invalid,mixed,pages),false);assert.ok(auditFinanceArithmetic(invalid).some(i=>i.code==='B_FINANCE_COST_TOTAL_MISMATCH'));
 const packet=finalAuditPacket(clean,{issues:[]},rendered);assert.ok(packet.parts.every(p=>Buffer.byteLength(p.prompt)<=22000));const fp=packet.parts.map(p=>JSON.parse(p.prompt)).find(p=>p.costLedger?.oneTimeStartup?.total===300);assert.equal(fp.costLedger.monthlyFixed.total,100);assert.equal(fp.finance.maxNewSpendingAfterStartup,150);
 let calls=0,adjudications=0;const ask=async()=>++calls===1?{winner:'A',decision:'revise',critical:true,reason:'Cost table mismatch',corrections:[{path:'S07',issue:mixed.reason,evidence:mixed.evidence}]}:accept;
 assert.equal((await auditFinalPacket(clean,packet,ask,{onAdjudication:()=>adjudications++})).approved,true);assert.equal(adjudications,1);assert.equal(calls,packet.parts.length);
 calls=0;const other=await auditFinalPacket(clean,packet,async()=>++calls===1?{winner:'A',decision:'revise',critical:true,reason:'Mixed',corrections:[{path:'S07',issue:mixed.reason,evidence:mixed.evidence},{path:'S11',issue:'A separate actual problem',evidence:'Observed contradiction'}]}:accept);assert.equal(other.approved,false);assert.equal(other.issues.length,1);assert.equal(other.issues[0].stage,11);
 let repairs=0,reviews=0;
 const working=snapshotWithProjectMemory(pre.snapshot,{previous:s});
 const repaired=await runFinalStageRepair({snapshot:working,verdict:{approved:false,issues:auditIncrementalSpending(working)},financeRepair:()=>{throw Error('no finance provider for a text issue')},produce:async prompt=>{repairs++;const data=JSON.parse(prompt);assert.equal(data.stage,'S11');assert.equal(data.facts.finance.maxNewSpendingAfterStartup,150);assert.deepEqual(data.sections.map(x=>x.section),['summary']);return {changes:[{id:1,text:correctCost}]};},review:async(candidate,gate)=>{reviews++;assert.equal(gate.blocked,false,JSON.stringify(gate.issues));assert.deepEqual(candidate.answers,s.answers);assert.deepEqual(candidate.financialPlanning,s.financialPlanning);assert.equal(candidate.deepStages.guide.report.summary,correctCost);return {pdf,verdict:{version:1,approved:true,decision:'accept',issues:[],hash:'simulated'}};}});
 assert.equal(repaired.approved,true);assert.equal(repairs,1);assert.equal(reviews,1);
 console.log('PASS',lang,'separate real PDF tables, extracted totals, structured ledger, verified arithmetic adjudication, independent other findings preserved, joint S10/S11 funding checks');
}
