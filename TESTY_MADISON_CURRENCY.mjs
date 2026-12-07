import assert from 'node:assert/strict';
import {getContext,makePrompt} from './quality.mjs';
import {currencyMismatches} from './currency_policy.mjs';
import {buildJudgeEvidence} from './independent_review.mjs';
import {shouldRecheckDiscoveryCurrency,discoveryCurrencyRecheckContext,recheckDiscoveryCurrencyVerdict} from './idea_currency_guard.mjs';
import {superviseIdeaBatch} from './supervision_engine.mjs';
const questions=[
 {id:'idea_business_type',prompt:'What sort of business?',status:'answered'},
 {id:'idea_industry',prompt:'What industry?',status:'answered'},
 {id:'idea_maturity',prompt:'How developed is the idea?',status:'answered'},
 {id:'idea_description',prompt:'Describe the idea.',status:'answered'},
 {id:'starting_budget',prompt:'What is your startup budget?',status:'answered'},
 {id:'cash_reserve',prompt:'How much money must remain protected?',status:'answered'}
];
const answers={idea_business_type:{value:'Local repair service'},idea_industry:{value:'Ceramic repair'},idea_maturity:{value:'Planning'},idea_description:{value:'I will repair broken ceramics in Madison.'},starting_budget:{value:'1500 USD'},cash_reserve:{value:'500 USD protected cash reserve'}};
let n=0;
const check=(condition,message)=>{assert.ok(condition,message);n++};
const context=getContext({questions,answers,language:'en',aiTargetCount:20,budgetRequired:true});
check(context.currency==='USD','idea currency anchored to confirmed budget');
check(context.confirmedStartupBudget.amount===1500&&context.confirmedStartupBudget.currency==='USD','typed startup budget');
const prompt=JSON.parse(makePrompt(context));
check(prompt.project_currency==='USD'&&prompt.confirmed_startup_budget.amount===1500,'producer sees typed currency/budget');
const evidence=buildJudgeEvidence(context);
check(evidence.currency==='USD'&&evidence.confirmedStartupBudget.amount===1500,'judge evidence includes budget currency');
check(evidence.founderAnswers.find(a=>a.source==='cash_reserve')?.statement.includes('500 USD'),'judge receives reserve answer');
check(!currencyMismatches({summary:'Budget: 1500 USD. Cash reserve: 500 USD. Never use GBP; not PLN.'},'USD').length,'two amounts same currency and explicit prohibitions are allowed');
check(!currencyMismatches({summary:'USD only, not GBP.'},'USD').length,'negative foreign currency mention allowed');
check(currencyMismatches({summary:'Spend 500 GBP on equipment.'},'USD').length===1,'wrong foreign currency monetary amount rejected');
check(currencyMismatches({summary:'Price all services in GBP.'},'USD').length===1,'wrong affirmative currency rejected');
check(currencyMismatches({currency:'GBP'},'USD').length===1,'wrong typed ISO field rejected');
check(currencyMismatches({summary:'£500 startup cost.'},'USD').length===1,'wrong money symbol rejected');
const badVerdict={judgeVerified:true,decision:'revise',critical:true,reason:'Inconsistent currency between USD budget and USD reserve',corrections:[{path:'questions.0.prompt',issue:'Currency mismatch: 1500 USD budget vs 500 USD reserve',evidence:'cash reserve'}]};
check(shouldRecheckDiscoveryCurrency(context,badVerdict,{questions:[{prompt:'What equipment do you need?'}]}),'unsupported currency allegation gets second independent review');
check(!shouldRecheckDiscoveryCurrency(context,badVerdict,{summary:'Reserve is 500 GBP'}),'real wrong currency is NOT waived');
check(!shouldRecheckDiscoveryCurrency(context,{...badVerdict,corrections:[...badVerdict.corrections,{path:'questions.1.prompt',issue:'Duplicate question'}]},{questions:[]}), 'other substantive errors are not waived');
check(discoveryCurrencyRecheckContext(context).__dlCurrencyAdjudication.budget.amount===1500,'recheck has typed budget source');
let followUpCalls=0;
const correctedVerdict=await recheckDiscoveryCurrencyVerdict(context,{questions:[{prompt:'What is your customer segment?'}]},badVerdict,async anchored=>{
 followUpCalls++;
 check(anchored.__dlCurrencyAdjudication.budget.amount===1500,'second reviewer sees currency proof');
 return {judgeVerified:true,decision:'accept',critical:false,corrections:[],reason:'Confirmed both are USD'};
});
check(followUpCalls===1&&correctedVerdict.judgeVerified&&correctedVerdict.decision==='accept','exactly one genuine independent re-review can accept');
const unresolved=await recheckDiscoveryCurrencyVerdict(context,{questions:[{prompt:'Who is the customer?'}]},badVerdict,async()=>({judgeVerified:true,decision:'revise',critical:true,reason:'Other substantiated issue',corrections:[{path:'questions.0.prompt',issue:'Unclear question'}]}));
check(unresolved.decision==='revise','second rejection is NOT auto-approved');
let unexpected=false;
const realForeign=await recheckDiscoveryCurrencyVerdict(context,{summary:'Use £500 for costs'},badVerdict,async()=>{unexpected=true;return {};});
check(!unexpected&&realForeign===badVerdict,'actual wrong-currency amount never causes bypass re-review');
const modelAnswer={questions:[{id:'marketing_channel',prompt:'Which channels will reach your first customers?',type:'open',options:[],dependsOn:[],kind:'ai',status:'open'}],done:false,understandingScore:55,explanation:'Market entry information is needed.'};
let judgeCalls=0;
const result=await superviseIdeaBatch({context,produce:async()=>modelAnswer,review:async()=>{judgeCalls++;return {judgeVerified:true,decision:'accept',critical:false,reason:'Reviewed full confirmed answers',judgeProvider:'test'};}});
check(result.review.judgeVerified&&judgeCalls===1,'Idea Discovery still requires independent acceptance');
console.log(`MADISON CURRENCY QA: ${n} passed`);
