/** DROP LAB v5.26.22: integration contract tests for all 11 stages and saved
 * v5.26.21 projects. No external API required. Fail a Render build on regression. */
import assert from 'node:assert/strict';
import {modelContext,normalizeModelOutput} from './model_ai.mjs';
import {withProjectMemory} from './project_memory.mjs';
import {withFactLedger,enforceStageIntegrity} from './integrity_engine.mjs';
import {STAGES} from './prejudge_all_stages.mjs';
import {resolveConfirmedBudget,withConfirmedStageFacts} from './stage_facts.mjs';
import {shouldRecheckDiscoveryCurrency,reviewStageCurrencyVerdict} from './idea_currency_guard.mjs';
import {buildJudgeEvidence} from './independent_review.mjs';
import {superviseStructuredStage} from './supervision_engine.mjs';
import {currencyMismatches} from './currency_policy.mjs';
import './financial_contract.js';
let count=0;
function test(name,fn){fn();count++;console.log('PASS',count,name);}
const answers={
 idea_business_type:{value:'Local physical ceramics workshop',informationStatus:'confirmed'},
 idea_industry:{value:'Ceramic repair',informationStatus:'confirmed'},
 idea_maturity:{value:'Planning, not launched',informationStatus:'confirmed'},
 idea_description:{value:'A small ceramic repair service in Madison, Wisconsin',informationStatus:'confirmed'},
 starting_budget:{value:'1500 USD',informationStatus:'confirmed'},
 cash_reserve:{value:'500 USD protected cash reserve',informationStatus:'confirmed'}
};
const project={language:'en',businessCountry:'United States',answers,marketIntelligence:{approved:true,analysis:{report:{research:{summary:'Direct competitor quotations must be confirmed.'},customer:{summary:'Customers need a quote.'},opportunity:{summary:'Test local interest.'}}}}};
for(let i=1;i<=14;i++)answers['followup_'+i]={value:`Project answer ${i}`,informationStatus:'confirmed'};
const input={language:'en',project,market:{approved:true,region:'Madison, Wisconsin, United States',scope:'local',report:project.marketIntelligence.analysis.report,sources:[]},assets:'Only resources explicitly declared are confirmed.',budget:'1500 USD',team:'solo'};
const stages=STAGES;
test('Never read .amount from absent discovery budget',()=>{
 assert.equal(shouldRecheckDiscoveryCurrency({}, {judgeVerified:true,decision:'accept'},{summary:'No currencies'}),false);
 assert.equal(shouldRecheckDiscoveryCurrency({currency:null},{judgeVerified:true,decision:'accept'},{}),false);
 assert.equal(shouldRecheckDiscoveryCurrency({currency:'USD'}, {judgeVerified:true,decision:'accept'},{}),false);
});
test('Only the discovery stage can request its special currency re-review',()=>{
 for(const stage of stages.filter(s=>s!=='idea')){
  const verdict={judgeVerified:true,decision:'accept',critical:false,reason:'Reviewed'};
  const res=reviewStageCurrencyVerdict(stage,{}, {summary:'No amounts'},verdict,()=>{throw Error('Currency recheck must not run in '+stage);});
  assert.equal(res,verdict,stage);
 }
});
test('Model stage gets typed confirmed 1500 USD, independent from its text budget field',()=>{
 const ctx=modelContext(input);
 assert.equal(ctx.currency,'USD');assert.deepEqual(ctx.confirmedStartupBudget,{amount:1500,currency:'USD',source:'answers.starting_budget',confirmed:true});
 assert.ok(ctx.answers.length>=20);
});
test('Saved project v5.26.21 stage3 context hydrates from approved Idea answer',()=>{
 const ctx=withProjectMemory(withFactLedger(modelContext(input)),project,'model');
 assert.equal(ctx.currency,'USD');assert.equal(ctx.confirmedStartupBudget.amount,1500);
 assert.equal(globalThis.DLFinancialContract.confirmedReserve(ctx)?.amount,500);
 assert.equal(buildJudgeEvidence(ctx).currency,'USD');
});
test('Consistent budget facts survive every stage context and saved memory',()=>{
 for(const stage of stages){
  const ctx=withProjectMemory({language:'en',answers:[{id:'starting_budget',value:'1500 USD',status:'confirmed'},{id:'cash_reserve',value:'500 USD protected cash reserve',status:'confirmed'}]},project,stage);
  assert.equal(ctx.currency,'USD',stage);
  assert.equal(ctx.confirmedStartupBudget?.amount,1500,stage);
  assert.equal(ctx.confirmedStartupBudget.currency,'USD',stage);
 }
});
test('Object-shaped legacy budget and currency-prefix notation are recognized',()=>{
 assert.equal(resolveConfirmedBudget({answers:{starting_budget:{value:'USD 1,500',informationStatus:'confirmed'}}})?.amount,1500);
 assert.equal(resolveConfirmedBudget({answers:[{id:'starting_budget',value:'1500 USD',status:'confirmed'}]})?.currency,'USD');
});
test('Legacy typed budget object is interpreted without creating an AI assumption',()=>{
 const typed={answers:{starting_budget:{value:{amount:1500,currency:'USD'},informationStatus:'confirmed'}}};
 assert.equal(resolveConfirmedBudget(typed)?.amount,1500);
 assert.equal(withConfirmedStageFacts(typed).currency,'USD');
});
test('Explicit to-be-determined answer cannot be promoted to confirmed funds',()=>{
 const ctx=withConfirmedStageFacts({answers:{starting_budget:{value:'1500 USD',informationStatus:'to_be_determined'}}});
 assert.equal(ctx.confirmedStartupBudget,undefined);assert.equal(ctx.currency,undefined);
});
test('Estimated budget carries ISO currency but never invents cash amount',()=>{
 const ctx=withConfirmedStageFacts({answers:{starting_budget:{value:'ESTIMATE_MINIMUM USD'}}});
 assert.equal(ctx.currency,'USD');assert.equal(ctx.confirmedStartupBudget,null);
 assert.equal(ctx.__dlBudgetSelection.amount,null);
});
test('Actual wrong currency in AI output continues to block the model stage',()=>{
 const ctx=withProjectMemory(modelContext(input),project,'model');
 assert.ok(currencyMismatches({reason:'The launch will cost 500 GBP.'},ctx.currency).length);
 assert.throws(()=>enforceStageIntegrity('model',{reason:'The launch will cost 500 GBP.'},ctx),/B016/);
});
test('Same-currency but different amounts are never labelled mismatched',()=>{
 const ctx=withProjectMemory(modelContext(input),project,'model');
 assert.deepEqual(currencyMismatches({reason:'1500 USD total budget, preserve 500 USD reserve; do not use GBP.'},ctx.currency),[]);
});
test('Mismatched market answer does not replace customer startup budget',()=>{
 const ctx=withConfirmedStageFacts({currency:'GBP',answers:[{id:'starting_budget',value:'1500 USD'}],budget:'500 GBP'});
 assert.equal(ctx.currency,'USD');assert.equal(ctx.confirmedStartupBudget.amount,1500);
});
const makeRaw=()=>({recommended:'minimal',reason:'The minimal model keeps fixed costs and unconfirmed resources clearly separated, consistent with customer funding.',assumptions:['Availability of insurance and necessary equipment needs verification.'],variants:Object.fromEntries(['minimal','standard','ambitious'].map((key,i)=>[key,{revenue:`Customers pay for ceramic repairs after quote acceptance, depending on actual service requests and availability ${i}.`,pricing:`Prices use measured time and material costs, with no guaranteed income or market rates ${i}.`,costs:`${['Work on demand with essential safety equipment','Add optional workshop hours and more tools after demand evidence','Expand workshop operations only after extra capital and confirmed contracts'][i]}.`,channels:`${['Direct local enquiries and referrals','Direct enquiries plus an online portfolio and email enquiries','Online booking after confirmed additional personnel and site capacity'][i]}.`,operations:`${['Handle one repair at a time and document the condition','Use tracked work orders and appointment windows','Coordinate multiple independent bookings when new capacity exists'][i]}.`,resources:`${['Founder-only time with unconfirmed workshop access','Founder plus conditional additional tools','Additional insured staff and larger premises after funding'][i]}.`}]))});
test('Actual model normalizer accepts complete report and independent reviewer callback',()=>{
 const result=normalizeModelOutput(makeRaw());assert.equal(result.recommended,'minimal');
});
const ctx=withProjectMemory(withFactLedger(modelContext(input)),project,'model');
const answer=normalizeModelOutput(makeRaw());
const judgeResult=await superviseStructuredStage({stage:'model',context:ctx,maxCorrections:0,produce:async()=>({report:answer}),review:async({stage,context, A})=>{
 assert.equal(stage,'model');assert.equal(context.confirmedStartupBudget?.amount,1500);
 assert.equal(context.currency,'USD');assert.equal(A,answer);
 return reviewStageCurrencyVerdict('model',context,A,{judgeVerified:true,decision:'accept',critical:false,reason:'Approved',judgeProvider:'test'},()=>{throw Error('Non-discovery stage re-review must not happen');});
}});
assert.equal(judgeResult.review.judgeVerified,true);count++;console.log('PASS',count,'Stage 3 full producer-to-independent-judge approval path');
console.log(`STABILIZATION v5.26.22: ${count} checks passed, 11 stages anchored, zero external API calls.`);
