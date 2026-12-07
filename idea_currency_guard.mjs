/** Recheck potentially spurious AI currency accusations in IDEA DISCOVERY.
 * Never suppresses a validated wrong-currency amount or auto-approves a stage.
 * At most one independent fresh review; a second unresolved rejection fails closed.
 */
import {currencyMismatches} from './currency_policy.mjs';
const currencyClaim=/(?:\b(?:currency|currencies|monetary|money unit|walut\w*|mismatch|niezgodn\w*|inconsistent)\b|\b(?:USD|GBP|EUR|PLN)\b[^.]{0,75}\b(?:wrong|conflict|inconsistent|different|niezgodn\w*)\b)/i;
const onlyCurrencyIssue=issue=>currencyClaim.test(String(issue?.issue||'')+' '+String(issue?.evidence||''));
export function shouldRecheckDiscoveryCurrency(context,verdict,report){
 const budget=context?.confirmedStartupBudget;
 if(!budget || typeof budget!=='object' || budget.currency!==context?.currency || !Number.isFinite(budget.amount) || budget.amount<0)return false;
 if(!verdict?.judgeVerified||verdict.decision==='accept'||!currencyClaim.test(String(verdict.reason||'')+' '+(verdict.corrections||[]).map(c=>c.issue).join(' ')))return false;
 // A real foreign-currency claim is not a false positive, even if the budget is USD.
 if(currencyMismatches(report,budget.currency).length || currencyMismatches(context?.answers||{},budget.currency).length)return false;
 // Other substantive judge objections still need normal targeted corrections.
 if((verdict.corrections||[]).some(issue=>!onlyCurrencyIssue(issue)))return false;
 return true;
}
export function discoveryCurrencyRecheckContext(context){
 return {...context,__dlCurrencyAdjudication:{
  source:'customer-confirmed starting_budget',
  budget:context.confirmedStartupBudget,
  distinction:'A cash reserve is a subset of funding, not another currency. Different amounts are not evidence of different currencies. Do not allege a currency mismatch unless an actual foreign-currency amount is present. If other substantive errors exist, report them accurately. Independent approval is still mandatory.'
 }};
}

/** The model must perform another REAL review; never transform a rejection into
 * acceptance by dropping judge findings from a payload. */
export async function recheckDiscoveryCurrencyVerdict(context,report,firstVerdict,reviewAgain){
 if(!shouldRecheckDiscoveryCurrency(context,firstVerdict,report))return firstVerdict;
 return reviewAgain(discoveryCurrencyRecheckContext(context));
}

/** Currency-allegation rechecks are unique to Idea Discovery. Other stages
 * must never be routed through a validator that expects discovery-only facts.
 * Returning the untouched verdict preserves independent judge decisions.
 */
export function reviewStageCurrencyVerdict(stage,context,report,verdict,reviewAgain){
 if(stage!=='idea')return verdict;
 return recheckDiscoveryCurrencyVerdict(context,report,verdict,reviewAgain);
}
