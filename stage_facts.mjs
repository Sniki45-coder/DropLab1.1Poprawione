/** Unified confirmed budget contract for all 11 stages. */
import {readCustomerBudget,budgetSelectionText} from './budget_policy.mjs';
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function resolveConfirmedBudget(context,source=null){return readCustomerBudget(context,source).selection;}
export function withConfirmedStageFacts(context,source=null){
 if(!isObject(context))return context;
 const {present,selection:budget}=readCustomerBudget(context,source);
 const rawText=budgetSelectionText(budget);
 const isBudget=x=>x?.id==='starting_budget'||x?.question==='starting_budget';
 // Keep the compact answer list consistent with the canonical selection.
 let answers=context.answers;
 if(Array.isArray(answers))answers=answers.flatMap(row=>isBudget(row)?budget?[{...row,...(Object.hasOwn(row,'value')?{value:rawText}:{}),...(Object.hasOwn(row,'answer')?{answer:rawText}:{}),status:'confirmed',...(Object.hasOwn(row,'informationStatus')?{informationStatus:'confirmed'}:{})}]:[]:[row]);
 else if(isObject(answers)&&Object.hasOwn(answers,'starting_budget')){answers={...answers};if(budget){const old=answers.starting_budget;answers.starting_budget=isObject(old)?{...old,value:rawText,informationStatus:'confirmed'}:rawText;}else delete answers.starting_budget;}
 const answerPatch=Object.hasOwn(context,'answers')?{answers}:{};
 if(context.answerStates&&Object.hasOwn(context.answerStates,'starting_budget'))answerPatch.answerStates={...context.answerStates,starting_budget:budget?'confirmed':'to_be_determined'};
 if(!present)return context;
 if(!budget){
  // Clear stale typed facts, without inventing fields on legacy inputs.
  const {confirmedStartupBudget,currency,__dlBudgetSelection,budgetEstimateRequested,budgetEstimateMode,budget:oldBudget,...clean}=context;
  return {...clean,...answerPatch};
 }
 const currency=budget.currency;
 const confirmedStartupBudget=budget.mode==='known'?{amount:budget.amount,currency,source:'answers.starting_budget',confirmed:true}:null;
 return {...context,...answerPatch,currency,confirmedStartupBudget,
  ...(Object.hasOwn(context,'budget')?{budget:budgetSelectionText(budget)}:{}),
  ...(Object.hasOwn(context,'budgetEstimateRequested')?{budgetEstimateRequested:budget.mode!=='known',budgetEstimateMode:budget.mode==='known'?null:budget.mode}:{}),
  __dlBudgetSelection:{mode:budget.mode,amount:budget.amount,currency,source:'answers.starting_budget'}};
}
