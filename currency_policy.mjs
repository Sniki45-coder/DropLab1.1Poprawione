/** DROP LAB financial currency policy. Currency follows the client's explicit budget, never UI language. */
import {parseStartupBudget,parseBudgetSelection} from './budget_policy.mjs';
export const SUPPORTED_CURRENCIES=Object.freeze(['PLN','USD','GBP','EUR']);
export function projectBudget(value){return parseStartupBudget(typeof value==='object'&&value?value.value:value);}
export function selectedBudget(value){return parseBudgetSelection(typeof value==='object'&&value?value.value:value);}
export function budgetForSnapshot(snapshot){
 const value=snapshot?.answers?.starting_budget?.value??snapshot?.idea?.answers?.starting_budget?.value??snapshot?.project?.answers?.starting_budget?.value??snapshot?.model?.budget??snapshot?.businessModel?.budget;
 return projectBudget(value);
}
export function currencyForContext(context){
 const value=context?.project?.answers?.starting_budget?.value??context?.answers?.find?.(row=>row.question==='starting_budget'||/budget|budżet/i.test(row.question||''))?.answer??context?.model?.budget??context?.budget;
 return selectedBudget(value)?.currency??context?.project?.currency??context?.currency??null;
}
export function requireCurrencyForContext(context){
 const currency=currencyForContext(context);
 if(!SUPPORTED_CURRENCIES.includes(currency))throw Error('Missing or unsupported financial currency. Choose PLN, USD, GBP or EUR in the startup budget.');
 return currency;
}
export function assertCurrencyMatchesBudget(plan,snapshot){
 const raw=snapshot?.answers?.starting_budget?.value??snapshot?.idea?.answers?.starting_budget?.value;
 const budget=selectedBudget(raw);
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

/** All output text must use the active project currency, not just numeric JSON fields.
 * Symbols are checked only for explicit GBP/EUR/PLN or £/€; $ is reserved for
 * USD in supported currencies. ISO identifiers in URLs are not proof of money.
 */
export function currencyMismatches(output,currency){
 if(!SUPPORTED_CURRENCIES.includes(currency)||!output)return [];
 const issues=[];
 const tokens={GBP:/\bGBP\b|£(?=\s*\d)/i,USD:/\bUSD\b|\$(?=\s*\d)/i,PLN:/\bPLN\b|\bz\u0142\b/i,EUR:/\bEUR\b|€(?=\s*\d)/i};
 function visit(value,path='',depth=0){
  if(depth>8||issues.length>=12)return;
  if(typeof value==='string'){
   if(/(?:https?:\/\/|\b(?:sourceurl|uri)\b)/i.test(path))return;
   for(const [code,re] of Object.entries(tokens))if(code!==currency&&re.test(value))issues.push({code:'B016_AI_TEXT_CURRENCY',path,currency:code,expected:currency});
  }else if(Array.isArray(value))value.forEach((v,i)=>visit(v,`${path}[${i}]`,depth+1));
  else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))if(!['sources','urls','sourceEvidence','metadata'].includes(k))visit(v,path?path+'.'+k:k,depth+1);
 }
 visit(output);return issues;
}
