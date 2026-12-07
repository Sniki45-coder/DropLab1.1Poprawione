/** Madison Ceramic Repair regression: real market-stage context and review path.
 * This test was added after the false PROTECTED_RESERVE_CURRENCY_CONFLICT
 * on a saved 1,500 USD budget / 500 USD protected reserve.
 */
import assert from 'node:assert/strict';
import {marketContext} from './market_ai.mjs';
import {withFactLedger,enforceStageIntegrity} from './integrity_engine.mjs';
import {withProjectMemory} from './project_memory.mjs';
import {buildJudgeEvidence} from './independent_review.mjs';
import {superviseStructuredStage} from './supervision_engine.mjs';
import {currencyMismatches} from './currency_policy.mjs';
import './financial_contract.js';

let n=0;const check=(condition,message)=>{assert.ok(condition,message);n++;};
const makeProject=(reserve='500 USD protected cash reserve',budget='1500 USD')=>({
 language:'en',businessCountry:'United States',
 questionTexts:{cash_reserve:'What minimum cash reserve must stay untouched?',starting_budget:'Your available starting budget'},
 answers:{
  idea_business_type:{value:'Local ceramic repair service',informationStatus:'confirmed'},
  idea_industry:{value:'Restoration of household ceramics',informationStatus:'confirmed'},
  idea_maturity:{value:'Not operating yet',informationStatus:'confirmed'},
  idea_description:{value:'I want to offer ceramic restoration in Madison, Wisconsin',informationStatus:'confirmed'},
  starting_budget:{value:budget,informationStatus:'confirmed'},
  cash_reserve:{value:reserve,informationStatus:'confirmed'}
 }
});
const project=makeProject();
for(let i=1;i<=14;i++)project.answers['follow_up_'+i]={value:`Confirmed project detail ${i}`,informationStatus:'confirmed'};
const ctx=marketContext(project,'local','Madison, Wisconsin, United States');
check(ctx.answers.length===20,'all twenty saved Discovery answers survive stage 02 context');
check(ctx.currency==='USD','market stage receives trusted USD from startup budget');
check(ctx.confirmedStartupBudget?.amount===1500&&ctx.confirmedStartupBudget?.currency==='USD','typed startup budget is carried forward');
check(globalThis.DLFinancialContract.confirmedReserve(ctx)?.amount===500,'confirmed 500 USD reserve remains available when checked in finance');
const report={
 research:{summary:'Direct competitors and their prices still require verification.',signals:['Demand is a hypothesis pending customer research.','Search results alone do not prove demand.'],competition:['Local restoration workshops may compete.','Provider-specific price claims require a source.']},
 customer:{summary:'Repair customers need estimates and clear terms.',segments:[{name:'Homeowners',need:'A repair quote for household ceramics.'},{name:'Collectors',need:'Assessment of damaged items.'}]},
 opportunity:{summary:'Local convenience is a proposed positioning hypothesis.',directions:['Test demand by collecting enquiries.','Get actual material quotes.']},
 swot:{strengths:['Focused proposed service'],weaknesses:['No verified demand yet'],opportunities:['Potential local restoration requests'],threats:['Demand and costs are unverified']},
 limitations:['Competitor tariffs have not been independently confirmed.']
};
const enriched=withProjectMemory(withFactLedger(ctx),project,'market');
check(enriched.currency==='USD','currency survives fact ledger and Project Memory');
check(buildJudgeEvidence(enriched).currency==='USD','independent judge sees correct currency');
check(enforceStageIntegrity('market',structuredClone(report),enriched).research.summary===report.research.summary,'deterministic market validation does not fabricate reserve mismatch');
let judgeCalled=0;
const audited=await superviseStructuredStage({stage:'market',context:enriched,
 produce:async()=>({report:structuredClone(report)}),
 review:async({context})=>{judgeCalled++;check(context.currency==='USD','live review callback receives USD');return {judgeVerified:true,decision:'accept',critical:false,corrections:[],reason:'No currency mismatch; all figures use USD.',judgeProvider:'test'};}
});
check(audited.review.judgeVerified&&judgeCalled===1,'full market stage reaches judge without reserve conflict');
const wrongReport={...structuredClone(report),research:{...report.research,summary:'Start costs of 200 GBP were confirmed.'}};
check(currencyMismatches(wrongReport,'USD').length>0,'real wrong currency in generated report remains detectable');
assert.throws(()=>enforceStageIntegrity('market',wrongReport,enriched),/B016: AI output contains GBP/);n++;
assert.throws(()=>globalThis.DLFinancialContract.confirmedReserve(marketContext(makeProject('500 GBP'), 'local','Madison')),/PROTECTED_RESERVE_CURRENCY_CONFLICT/);n++;
const unsupported=marketContext(makeProject('500 USD','unknown'), 'local','Madison');
check(unsupported.currency===null,'unknown project budget does not fabricate a USD currency');
check(enforceStageIntegrity('market',structuredClone(report),unsupported)!==null,'legacy incomplete budget cannot trigger false reserve-currency conflict in market stage');
const reserveViolation={...structuredClone(report),recommendation:'Reduce the protected cash reserve to 395 USD.'};
const actionCtx={...enriched};
check(globalThis.DLFinancialContract.auditReserveActions(reserveViolation,actionCtx,'market').length===0,'market stage never invokes reserve-spending audit');
check(globalThis.DLFinancialContract.auditReserveActions({profitability:'Reduce the protected cash reserve to 395 USD.'},actionCtx,'optimization').length===1,'optimization continues to reject actual reserve erosion');
console.log(`MADISON MARKET STAGE 02: ${n} passed`);
