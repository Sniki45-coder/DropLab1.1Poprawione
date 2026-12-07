/** Unified confirmed budget contract for all 11 stages, including legacy projects.
 * Never derive CUSTOMER facts from AI prose or from business-model guesses.
 */
import {parseBudgetSelection} from './budget_policy.mjs';
import {SUPPORTED_CURRENCIES} from './currency_policy.mjs';
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function rowFor(answers){
 if(Array.isArray(answers))return answers.find(x=>x?.id==='starting_budget'||x?.question==='starting_budget')??null;
 return isObject(answers)?answers.starting_budget??null:null;
}
function decodeRow(row){
 if(row===null||row===undefined)return null;
 if(isObject(row)){
  const status=String(row.informationStatus||row.status||'confirmed');
  if(/^(?:to_be_determined|unknown|unconfirmed|needs_review|ai_assumption)$/i.test(status))return null;
  return row.value??row.answer??null;
 }
 return row;
}
export function resolveConfirmedBudget(context,source=null){
 const alternatives=[context?.project?.answers,context?.answers,context?.idea?.answers,
  source?.answers,source?.project?.answers,source?.idea?.answers];
 for(const records of alternatives){const row=rowFor(records);if(row===null)continue;
  const decoded=decodeRow(row);if(decoded===null)continue;
  let budget=typeof decoded==='string'?parseBudgetSelection(decoded):null;
  if(!budget&&isObject(decoded)&&SUPPORTED_CURRENCIES.includes(String(decoded.currency||'').toUpperCase())){
   const currency=String(decoded.currency).toUpperCase();
   const amount=decoded.amount===null||decoded.amount===undefined?null:Number(decoded.amount);
   const estimate=amount===null&&['minimum','optimal'].includes(decoded.mode);
   if(estimate)budget={mode:decoded.mode,amount:null,currency};
   else if(Number.isFinite(amount)&&amount>=0&&amount<=1e12)budget={mode:'known',amount,currency};
  }
  if(budget)return budget;
  // An explicit but invalid answer must not be replaced with AI model data.
  return null;
 }
 return null;
}
export function withConfirmedStageFacts(context,source=null){
 if(!isObject(context))return context;
 const budget=resolveConfirmedBudget(context,source);
 if(!budget)return context;
 const currency=budget.currency;
 const confirmedStartupBudget=budget.mode==='known'?
  {amount:budget.amount,currency,source:'answers.starting_budget',confirmed:true}:null;
 return {...context,currency,confirmedStartupBudget,
  __dlBudgetSelection:{mode:budget.mode,amount:budget.amount,currency,source:'answers.starting_budget'}};
}
