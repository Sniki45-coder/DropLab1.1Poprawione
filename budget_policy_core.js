/** DROP LAB v5.26.62 — identical, locale-safe budget parsing in Node/browser. */
(function(root){
 'use strict';
 const alias={pln:'PLN','zł':'PLN',usd:'USD','$':'USD',eur:'EUR','€':'EUR',gbp:'GBP','£':'GBP'};
 function parseStartupBudget(value){
  const text=String(value??'').trim().replace(/[\u00a0\u202f]/g,' ');
  const m=text.match(/^(?:(PLN|USD|EUR|GBP|zł|€|\$|£)\s*)?(\d[\d .,]*?)\s*(PLN|USD|EUR|GBP|zł|€|\$|£)?$/i);
  if(!m||(!m[1]&&!m[3]))return null;
  const first=alias[(m[1]||'').toLowerCase()],last=alias[(m[3]||'').toLowerCase()];
  if(first&&last&&first!==last)return null;
  const raw=m[2].trim();
  let normalized;
  // Group separators must be consistent. A final separator with 1–2 digits
  // is decimal; three digits after a single separator are thousands.
  const decimal=raw.match(/([.,])(\d{1,2})$/);
  const integer=decimal?raw.slice(0,decimal.index):raw;
  if(/^\d+$/.test(integer))normalized=integer;
  else if(/^\d{1,3}(?: \d{3})+$/.test(integer))normalized=integer.replace(/ /g,'');
  else if(/^\d{1,3}(?:,\d{3})+$/.test(integer)&&decimal?.[1]!==',')normalized=integer.replace(/,/g,'');
  else if(/^\d{1,3}(?:\.\d{3})+$/.test(integer)&&decimal?.[1]!=='.')normalized=integer.replace(/\./g,'');
  else return null;
  const amount=Number(normalized+(decimal?'.'+decimal[2]:''));
  if(!Number.isFinite(amount)||amount<0||amount>1e12)return null;
  return {amount,currency:first||last};
 }
 function parseBudgetEstimate(value){
  const m=String(value??'').trim().match(/^ESTIMATE_(MINIMUM|OPTIMAL|REQUIRED)\s+(PLN|USD|GBP|EUR)$/i);
  if(!m)return null;
  return {mode:m[1].toUpperCase()==='OPTIMAL'?'optimal':'minimum',currency:m[2].toUpperCase(),amount:null,legacy:m[1].toUpperCase()==='REQUIRED'};
 }
 function parseBudgetSelection(value){
  if(value&&typeof value==='object'&&!Array.isArray(value)){
   const currency=String(value.currency||'').toUpperCase();
   if(!['PLN','USD','GBP','EUR'].includes(currency))return null;
   if(['minimum','optimal'].includes(value.mode)&&(value.amount===null||value.amount===undefined))return {mode:value.mode,currency,amount:null};
   if(value.mode!==undefined&&value.mode!=='known')return null;
   if(typeof value.amount==='number'&&Number.isFinite(value.amount)&&value.amount>=0&&value.amount<=1e12)return {mode:'known',amount:value.amount,currency};
   if(typeof value.amount==='string'&&/^\d+(?:[.,]\d{1,2})?$/.test(value.amount.trim())){const known=parseStartupBudget(value.amount+' '+currency);return known?{mode:'known',...known}:null;}
   return null;
  }
  const estimate=parseBudgetEstimate(value);if(estimate)return estimate;
  const known=parseStartupBudget(value);return known?{mode:'known',...known}:null;
 }
 function readCustomerBudget(context,source=null){
  for(const root of [source,context].filter(Boolean))for(const holder of [root.project,root,root.idea]){
   if(!holder)continue;
   const records=holder.answers;
   const row=Array.isArray(records)?records.find(x=>x?.id==='starting_budget'||x?.question==='starting_budget'):records?.starting_budget;
   const present=Array.isArray(records)?row!==undefined:!!records&&Object.hasOwn(records,'starting_budget');
   if(!present)continue;
   const status=holder.answerStates?.starting_budget??row?.informationStatus??row?.status;
   if(status&&!/^(?:confirmed|confirmed_by_user|customer_confirmed|approved|potwierdzon[eya]?|zatwierdzon[eya]?)$/i.test(String(status)))return {present:true,selection:null};
   const value=row&&typeof row==='object'?(row.value??row.answer):row;
   return {present:true,selection:parseBudgetSelection(value)};
  }
  return {present:false,selection:null};
 }
 function budgetSelectionText(selection){
  if(!selection)return null;
  return selection.mode==='known'?`${selection.amount} ${selection.currency}`:`ESTIMATE_${selection.mode.toUpperCase()} ${selection.currency}`;
 }
 root.DLBudgetPolicy=Object.freeze({parseStartupBudget,parseBudgetEstimate,parseBudgetSelection,readCustomerBudget,budgetSelectionText});
})(globalThis);
