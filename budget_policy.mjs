/** Explicit financial-capital answer policy for IDEA DISCOVERY. Zero is a valid budget. */
export function parseStartupBudget(value){
 const text=String(value??'').trim().replace(/\u00a0|\u202f/g,' ');
 if(!text||/^(?:do ustalenia|jeszcze nie wiem|nie wiem|brak danych|not sure|unknown|tbd|to be determined|undecided|n\/a)(?:[.!?])?$/i.test(text))return null;
 // A specific number with a currency, rather than a vague range or future expected revenue.
 const m=text.match(/^\s*(?:(PLN|USD|EUR|GBP|zł|€|\$|£)\s*)?(\d+(?:(?:[ \u00a0\u202f]\d{3})*|(?:[.,]\d{3})*)?(?:[.,]\d{1,2})?)\s*(PLN|USD|EUR|GBP|zł|€|\$|£)?\s*$/i);
 if(!m || (!m[1]&&!m[3]))return null;
 const currencyAlias={pln:'PLN','zł':'PLN',usd:'USD','$':'USD',eur:'EUR','€':'EUR',gbp:'GBP','£':'GBP'};
 const first=currencyAlias[(m[1]||'').toLowerCase()],last=currencyAlias[(m[3]||'').toLowerCase()];
 if(first&&last&&first!==last)return null;
 let raw=m[2].replace(/\s/g,'');
 if(/[.,]/.test(raw)){
  const sep=raw.match(/[.,]/g)||[];
  if(sep.length>1){
   if(!/^(?:\d{1,3}[.,])+\d{3}$/.test(raw))return null;
   raw=raw.replace(/[.,]/g,'');
  } else {
   const idx=Math.max(raw.lastIndexOf('.'),raw.lastIndexOf(','));
   const trailing=raw.length-idx-1;
   if(trailing===3&&idx>0)raw=raw.replace(/[.,]/g,'');
   else raw=raw.replace(',','.');
  }
 }
 const amount=Number(raw);
 if(!Number.isFinite(amount)||amount<0||amount>1e12)return null;
 return {amount,currency:first||last};
}
export function parseBudgetEstimate(value){
 const match=String(value??'').trim().match(/^ESTIMATE_(MINIMUM|OPTIMAL|REQUIRED)\s+(PLN|USD|GBP|EUR)$/i);
 if(!match)return null;
 // Historical ESTIMATE_REQUIRED projects remain readable as the minimum option.
 return {mode:match[1].toUpperCase()==='OPTIMAL'?'optimal':'minimum',currency:match[2].toUpperCase(),amount:null,legacy:match[1].toUpperCase()==='REQUIRED'};
}
export function parseBudgetSelection(value){
 const estimate=parseBudgetEstimate(value);
 return estimate||(()=>{const known=parseStartupBudget(value);return known?{mode:'known',...known}:null;})();
}
export const isValidStartupBudget=value=>parseBudgetSelection(value)!==null;
