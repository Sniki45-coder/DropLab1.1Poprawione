/** DROP LAB financial currency policy. Currency follows the client's explicit budget, never UI language. */
import {parseStartupBudget,parseBudgetSelection,readCustomerBudget} from './budget_policy.mjs';
export const SUPPORTED_CURRENCIES=Object.freeze(['PLN','USD','GBP','EUR']);
export function projectBudget(value){return parseStartupBudget(typeof value==='object'&&value?value.value:value);}
export function selectedBudget(value){return parseBudgetSelection(typeof value==='object'&&value?value.value:value);}
export function budgetForSnapshot(snapshot){
 const {selection}=readCustomerBudget(snapshot);
 return selection?.mode==='known'?{amount:selection.amount,currency:selection.currency}:null;
}
export function currencyForContext(context){
 const {present,selection}=readCustomerBudget(context);
 if(present)return selection?.currency??null;
 const typed=context?.__dlBudgetSelection;
 if(typed?.source==='answers.starting_budget'&&SUPPORTED_CURRENCIES.includes(typed.currency))return typed.currency;
 // Legacy compact contexts can contain an explicit budget field or currency,
 // but their business-model proposal is not evidence of customer funds.
 return selectedBudget(context?.budget)?.currency??context?.project?.currency??context?.currency??selectedBudget(context?.model?.budget)?.currency??null;
}
export function requireCurrencyForContext(context){
 const currency=currencyForContext(context);
 if(!SUPPORTED_CURRENCIES.includes(currency))throw Error('Missing or unsupported financial currency. Choose PLN, USD, GBP or EUR in the startup budget.');
 return currency;
}
export function assertCurrencyMatchesBudget(plan,snapshot){
 const {selection:budget}=readCustomerBudget(snapshot);
 if(!budget)return {valid:true,legacy:true};
 const currency=String(plan?.currency||'').toUpperCase();
 // Historical PL projects stored no currency; the old engine always computed PLN.
 if(!currency&&budget.currency==='PLN')return {valid:true,legacy:true,budget};
 return currency===budget.currency?{valid:true,budget}:{valid:false,budget,actual:currency||'MISSING'};
}
export function currencyLocale(currency,language='pl'){
 if(currency==='GBP')return 'en-GB';
 if(currency==='USD')return 'en-US';
 if(currency==='EUR')return language==='pl'?'pl-PL':'en-IE';
 return 'pl-PL';
}
export function formatProjectMoney(amount,currency,language='en'){
 if(!SUPPORTED_CURRENCIES.includes(currency))throw Error('Unsupported currency');
 return new Intl.NumberFormat(currencyLocale(currency,language),{style:'currency',currency,maximumFractionDigits:0}).format(Number(amount));
}

/** Currency validation checks actual assertions, not a quoted prohibition.
 * Example: "USD only, not GBP" is correct for a USD project. Numeric foreign
 * amounts, affirmative foreign-currency claims and wrong currency fields fail.
 * The rule is deliberately independent of the UI language.
 */
export function currencyMismatches(output,currency){
 if(!SUPPORTED_CURRENCIES.includes(currency)||!output)return [];
 const issues=[];
 const patterns={GBP:/\bGBP\b|£(?=\s*\d)/gi,USD:/\bUSD\b|\$(?=\s*\d)/gi,PLN:/\bPLN\b|\bzł\b/gi,EUR:/\bEUR\b|€(?=\s*\d)/gi};
 const skipKeys=new Set(['sources','urls','sourceEvidence','metadata','sourceExcerpts','references']);
 const negativeBefore=/(?:\b(?:not|never|avoid|without|rather than|instead of|exclude|wrong|incorrect|nie|bez|zamiast|zakaz|wyklucz|nigdy)\b|\bdo not (?:use|charge|quote|write)\b|\bnie (?:używaj|stosuj|podawaj|wpisuj)\b)[\s:(-]*(?:in\s+|use\s+|using\s+)?$/i;
 const negativeAfter=/^\s*(?:is\s+)?(?:not allowed|is forbidden|is prohibited|must not be used|nie wolno|zakazana|nie jest dozwolona)\b/i;
 const isDisallowedMention=(value,match)=>{
  const before=value.slice(Math.max(0,match.index-65),match.index);
  const after=value.slice(match.index+match[0].length,match.index+match[0].length+45);
  if(negativeBefore.test(before)||negativeAfter.test(after))return false;
  return true;
 };
 function visit(value,path='',depth=0){
  if(depth>8||issues.length>=12)return;
  if(typeof value==='string'){
   if(/(?:https?:\/\/|\b(?:sourceurl|uri)\b)/i.test(path))return;
   if(/(?:^|\.)(?:forbiddenCurrencies|disallowedCurrencies|currencyWarnings)$/i.test(path))return;
   const fieldIsCurrency=/(?:^|\.)(?:currency|currencyCode|moneyCurrency)$/i.test(path);
   for(const [code,re] of Object.entries(patterns)){
    if(code===currency)continue;
    if(fieldIsCurrency&&value.trim().toUpperCase()===code){issues.push({code:'B016_AI_TEXT_CURRENCY',path,currency:code,expected:currency});continue;}
    for(const match of value.matchAll(re))if(isDisallowedMention(value,match)){
     issues.push({code:'B016_AI_TEXT_CURRENCY',path,currency:code,expected:currency});break;
    }
   }
  }else if(Array.isArray(value))value.forEach((v,i)=>visit(v,`${path}[${i}]`,depth+1));
  else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))if(!skipKeys.has(k))visit(v,path?path+'.'+k:k,depth+1);
 }
 visit(output);return issues;
}
