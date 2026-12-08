/** Pittsburgh production incident; no live AI calls or DB writes. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import './financial_contract.js';
import {financeContext} from './finance_ai.mjs';
import {buildJudgeEvidence} from './independent_review.mjs';
const idea='I have five years of stained glass craft experience, own my bench and tools, and have never run a business. In Pittsburgh, Pennsylvania, I want to repair small customer-owned decorative stained glass pieces by local appointment. I am launching exactly two distinct services, both from day one: (A) Reattach a hanging loop on a small suncatcher, $45 USD and 30 minutes of bench time; (B) Replace one cracked glass piece in a small removable panel, $150 USD and 150 minutes of bench time. I plan on roughly an even mix. I can work up to 6 bench hours per week plus 2 separate hours of admin. No structural windows, on-site work, shipping, employees, leases or paid ads before five paying customers. I have $1,200 USD total, including one protected $350 USD cash reserve that must never be spent.';
const answers={idea_description:{value:idea,informationStatus:'confirmed'},starting_budget:{value:'1200 USD',informationStatus:'confirmed'}};
const questionTexts={idea_description:'What is your business idea?',starting_budget:'What is your startup budget?'};
const project={currency:'USD',answers,questionTexts};
const input={language:'en',project,product:{approved:true,draft:{name:'Stained glass repair',description:idea}},brand:{approved:true,name:'Test Studio'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}},model:{sections:{}}};
const ctx=financeContext(input,{answers,questions:Object.entries(questionTexts).map(([id,prompt])=>({id,prompt}))});
assert.equal(ctx.confirmedProtectedReserve.amount,350);
assert.equal(buildJudgeEvidence(ctx).confirmedProtectedReserve.amount,350);
assert.equal(DLFinancialContract.lockReserve({cashReserve:0},ctx).cashReserveFloor,350);
const browser=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('./financial_contract.js',import.meta.url),'utf8'),browser);
for(const c of [DLFinancialContract,browser.DLFinancialContract]){
 const get=(value,currency='USD')=>c.confirmedReserve({currency,answers:{idea_description:value}});
 assert.equal(c.confirmedReserve({project}).amount,350);
 for(const [text,iso,amount] of [
 ['Budget $1,200 USD; protected reserve $350 USD; spendable $850 USD.','USD',350],
 ['I have £1,200 GBP including one protected £350 GBP cash reserve.','GBP',350],
 ['Mam 1 200 PLN, w tym 350 PLN chronionej rezerwy.','PLN',350],
 ['Budget €1.200 EUR; €350 EUR as a cash reserve.','EUR',350],
 ['Budget USD 1200, USD 350 USD as protected reserve.','USD',350],
 ['My price is $45 USD. I have $350 USD as protected reserve.','USD',350],
 ['Total $1200 USD and no reserve.','USD',null],
 ]) assert.equal(get(text,iso)?.amount??null,amount,text);
 for(const text of ['Cash reserve: $350 USD or $450 USD.','Reserve $350 USD. Reserve $450 USD.'])assert.throws(()=>get(text),/PROTECTED_RESERVE_CONFLICT/);
 assert.throws(()=>get('Cash reserve: $350 GBP.'),/PROTECTED_RESERVE_CURRENCY_CONFLICT/);
 assert.throws(()=>get('Cash reserve: £350 GBP.'),/PROTECTED_RESERVE_CURRENCY_CONFLICT/);
 assert.equal(c.fundingGaps({budget:1200,capital:850,protectedReserve:350}).totalFundingShortfall,0);
}
const yaml=fs.readFileSync(new URL('./render.yaml',import.meta.url),'utf8');
assert.match(yaml,/key: DROP_LAB_JUDGE_PROVIDER\s+value: gemini/);
assert.match(yaml,/key: DROP_LAB_FINAL_JUDGE_V2\s+value: "1"/);
assert.match(yaml,/key: GEMINI_JUDGE_MODEL\s+value: gemini-3-flash-preview/);
console.log('PASS Pittsburgh actual full discovery text, server context and evidence, browser reserve lock, redundant currency labels, real conflicts, deployment judge defaults.');
