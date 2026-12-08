/** Actual Duluth incident: approved server reply, browser reserve parsing fails.
 * No network, AI calls, credit changes or production DB writes. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import './financial_contract.js';
import './capacity_engine.js';
import {financeContext} from './finance_ai.mjs';
import {buildJudgeEvidence} from './independent_review.mjs';
const contract=globalThis.DLFinancialContract;
const en='I know how to scan and check slides and already own a scanner and computer, but I have never started a business. I want to help families in Duluth, Minnesota. One service: scanning one batch of up to 50 mounted 35 mm slides to JPEG for 70 USD, 90 minutes of hands-on work per batch. I can work up to 6 production hours and 2 separate admin hours weekly, with a hard cap of 4 batches per week. Local appointment-only drop-off and pickup. No shipping, rush jobs, retouching or paid ads before five paying customers. I have 900 USD total, including a protected 250 USD reserve, so at most 650 USD is spendable. I have no customers yet.';
const pl='Znam skanowanie slajdów i mam własny skaner oraz komputer. Chcę świadczyć lokalną usługę skanowania partii 50 slajdów za 70 PLN. Każda partia zajmuje 90 minut. Mogę pracować 6 godzin tygodniowo przy skanowaniu i 2 godziny administracyjnie. Maksymalnie 4 partie tygodniowo. '+('Nie uruchomiłem jeszcze działalności. Nie wysyłam slajdów pocztą. '.repeat(7))+'Mam 900 PLN budżetu, w tym 250 PLN chronionej rezerwy, do wydania pozostaje 650 PLN.';
const ctxFor=(value,currency='USD',question='What is your idea?')=>({project:{currency,answers:{idea_description:{value,informationStatus:'confirmed'}},questionTexts:{idea_description:question}}});
for(const [v,c,a] of [[en,'USD',250],[pl,'PLN',250],['Protected cash reserve: 150 USD.','USD',150],['I have 900 USD total and a reserve of 250 USD; I can spend 650 USD.','USD',250],['Mam 1 500 PLN, rezerwa wynosi 500 PLN, reszta jest dostępna.','PLN',500],['GBP 900 total including GBP 250 as a protected reserve.','GBP',250],['I want to keep $250 untouched and can spend $650.','USD',250],['Rezerwa gotówkowa: 148,75 EUR.','EUR',148.75],['Protected reserve $250, $900 total.','USD',250],['Naprawa 45 PLN. Rezerwa gotówkowa: 150 PLN.','PLN',150]])assert.equal(contract.confirmedReserve(ctxFor(v,c))?.amount,a,v);
assert.throws(()=>contract.confirmedReserve(ctxFor('Cash reserve: $250 or $300.')),/PROTECTED_RESERVE_CONFLICT/);
assert.throws(()=>contract.confirmedReserve(ctxFor('Cash reserve: 250 GBP.')),/CURRENCY_CONFLICT/);
assert.throws(()=>contract.confirmedReserve(ctxFor('Reserve is $250. Protected reserve is $300.')),/PROTECTED_RESERVE_CONFLICT/);
assert.equal(contract.confirmedReserve(ctxFor('I have $900 in total and no reserve.')),null);
assert.equal(contract.confirmedReserve(ctxFor('Service fee $70.')),null);
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const source=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
// Reproduce real cached finance report inputs, not fabricated approval.
const rawBase={unit:'batch',fixed:[['Local Travel & Public Meeting Spot Costs',40],['Software & Digital Storage Subscriptions',15],['Small Equipment Maintenance Fund',10]],price:70,growth:.15,startup:[['Maintenance Supplies (Gloves, Compressed Air, Cloths)',85],['Marketing Materials (Premium Flyers & Logbook)',60],['Local Travel & Meeting Expenses (Initial Phase)',50],['Professional Intake & Storage Containers',45]],unitCost:6.5,inventory:{streamNames:null,initialUnits:20,startupItems:['Maintenance Supplies (Gloves, Compressed Air, Cloths)'],initialStockCost:85,variableCostShare:.4,unitCostDifferenceExplanation:'Startup supplies cover the first 20 batches.'},cashReserve:250,initialUnits:4,serviceMinutes:90,unitCostBreakdown:{other:5,purchase:0,shipping:0,packaging:1.5,platformFees:0},monthsBeforeFirstSale:1};
const scenarioFactors={realistic:{growth:1,quantity:1,description:'Base demand hypothesis'},optimistic:{growth:1.2,quantity:1.5,description:'High demand hypothesis'},pessimistic:{growth:.5,quantity:.5,description:'Low demand hypothesis'}};
for(const [lang,currency,idea] of [['en','USD',en],['pl','PLN',pl]]){
 const answers={idea_description:{value:idea,informationStatus:'confirmed'},starting_budget:{value:`900 ${currency}`,informationStatus:'confirmed'}};
 const questionTexts={idea_description:'Na czym ma polegać Twój biznes?',starting_budget:'Jaki budżet masz na start?'};
 const input={language:lang,project:{currency,answers,questionTexts},product:{approved:true,draft:{name:'Slide scanning',description:'Scan 50 slides'}},brand:{approved:true,name:'Slide Studio'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}},model:{sections:{}}};
 const c=financeContext(input);
 assert.equal(c.answers.find(x=>x.question===questionTexts.idea_description).answer.length,550);
 assert.equal(c.confirmedProtectedReserve.amount,250);
 assert.equal(contract.confirmedReserve(c).amount,250);
 assert.equal(buildJudgeEvidence(c).confirmedProtectedReserve.amount,250);
 assert.equal(contract.lockReserve({...rawBase,cashReserve:900},c).cashReserve,250);
 const data={answers,questions:Object.entries(questionTexts).map(([id,prompt])=>({id,prompt})),operationalCapacity:{confirmed:true,minutesPerWeek:360,unitsPerMonth:16}};
 const v=vm.createContext({console,Math,Number,Array,Object,Intl,Date,JSON,data,fpScenarios:scenarioFactors,getAnswer:id=>answers[id]?.value||'',budgetParts:()=>({amount:900,mode:'known'}),projectCurrency:()=>currency,projectLanguage:()=>lang,getModel:()=>({assets:'Scanner and computer',budget:'900 '+currency,capacity:null})});
 for(const mod of ['financial_contract.js','capacity_engine.js'])vm.runInContext(fs.readFileSync(new URL('./'+mod,import.meta.url),'utf8'),v);
 vm.runInContext(source('function fpCompute(base,scenario,override=null){','function fpBuildDemo()'),v);
 vm.runInContext(source('function fpMakePlan(report){','let fpApiBusy='),v);
 const report={version:2,currency,base:structuredClone(rawBase),scenarioFactors};
 const plan=v.fpMakePlan(report);
 assert.equal(plan.base.cashReserve,250);assert.equal(plan.base.cashReserveFloor,250);assert.equal(plan.base.price,70);assert.equal(plan.base.serviceMinutes,90);
 assert.equal(plan.financialGuard.availableAfterReserve,650);
 assert.equal(Object.values(plan.scenarios).length,3);
 for(const sc of Object.values(plan.scenarios)){assert.equal(sc.monthly.length,12);assert.ok(sc.monthly.every(m=>Number.isFinite(m.revenue)&&Number.isFinite(m.cashFlow)&&m.units<=16));}
 assert.equal(report.base.cashReserve,250);assert.equal(report.base.cashReserveFloor,undefined);
 console.log('PASS',lang,'full answer reserve, compact server context, judge evidence and real browser fpMakePlan on Duluth cached finance inputs (36 rows).');
}
assert.match(html,/if\(data\.activeStage!==5\+i\)\{data\.activeStage=5\+i;persist\(\);\}/);
assert.match(fs.readFileSync(new URL('./render.yaml',import.meta.url),'utf8'),/key: DROP_LAB_FINAL_JUDGE_V2\s+value: "1"/);
// Require a cache-busted module from the reserve fix or any newer release.
assert.ok(Number(html.match(/financial_contract\.js\?v=(\d+)/)?.[1])>=52656);
console.log('PASS explicit reserve binding USD/PLN/GBP/EUR, true conflict and currency block, stage retry avoids unnecessary write, final Judge enabled.');
