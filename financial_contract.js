/** DROP LAB v5.26.19 — customer-origin protected reserve and funding semantics.
 * Common Node/browser code. Only confirmed customer answers establish a HARD floor.
 * An AI-generated reserve is NEVER promoted to a customer fact.
 */
(function(root){
 'use strict';
 const clean=x=>String(x??'').replace(/\s+/g,' ').trim();
 const norm=x=>clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
 const accepted=status=>!status||/^(confirmed|confirmed_by_user|customer_confirmed|approved)$/i.test(String(status));
 const reserveWord=/(?:\b(?:cash\s+reserve|protected\s+reserve|emergency\s+fund|contingency\s+fund|rainy[ -]day\s+fund|cash\s+buffer|safety\s+net|cushion|set\s+aside|keep\s+(?:back|untouched|aside|[^.!?;]{1,45}\b(?:untouched|aside))|ring[ -]?fenc(?:e|ed)|reserve\s+funds?|reserve\s+of|reserve)\b|\brezerw(?!acj|uj|owa)\w*\b|\bodloz\w*\b|\bnietykaln\w*\b|\bnienaruszaln\w*\s+(?:kwot\w*|sum\w*|srodk\w*)|\bpoduszk\w*\s+(?:finansow\w*|bezpieczenstwa|gotowkow\w*)|\bbufor\w*\s+bezpieczenstwa|\bbezpieczn\w*\s+bufor|\bfundusz\w*\s+(?:awaryjn\w*|rezerwow\w*))/i;
 // v5.26.68.1: adjectives and nouns customers actually use for a protected reserve (PL/EN).
 const RES_MOD='(?:nienaruszaln\\w*|nietykaln\\w*|nieruszan\\w*|chronion\\w*|gotowkow\\w*|pieniezn\\w*|zelazn\\w*|bezpieczenstwa|finansow\\w*|awaryjn\\w*|stal\\w*|osobn\\w*|odrebn\\w*|minimaln\\w*|untouchable|untouched|protected|cash|emergency|safety|hard|fixed|separate|minimum|non-negotiable|ring-?fenced)';
 const RES_NOUN='(?:rezerw(?!acj|uj|owa)\\w*|poduszk\\w*\\s+(?:finansow\\w*|bezpieczenstwa|gotowkow\\w*)|bufor\\w*(?:\\s+bezpieczenstwa)?|fundusz\\w*\\s+(?:awaryjn\\w*|rezerwow\\w*)|reserve|buffer|cushion|safety\\s+net|emergency\\s+fund|contingency\\s+fund|rainy[ -]day\\s+fund)';
 const reserveLabelBefore=new RegExp(`${RES_NOUN}(?:\\s+${RES_MOD}){0,2}\\s*(?:(?:of|is|at|amounts?\\s+to|wynosi|to|w\\s+wysokosci|minimum|at\\s+least|co\\s+najmniej|okolo|about|rzedu)\\s*)?[:=\\u2013-]?\\s*$`,'i');
 const reserveLabelAfter=new RegExp(`^\\s*(?:(?:as|for|in|na|jako|to|stanowi|stanowia|is|are|jest|sa|will\\s+be|be|zostawiam|zostaje|zostana|odkladam|trzymam|keep|kept|leave|left|stays?|remains?|an?|the|my|moja|moj|moje|that|which|ktora|ktore|ktory)\\s+){0,4}(?:${RES_MOD}\\s+){0,3}${RES_NOUN}\\b`,'i');
 const reserveNegated=/(?:\bno (?:cash )?reserve\b|\bwithout (?:a )?reserve\b|\bnie mam (?:zadnej )?rezerw|\bbez rezerw|\bbrak rezerw)/i;
 // Consume redundant currency suffixes (e.g. $350 USD) as part of the same amount.
 const moneyRe=/(?:\b(USD|GBP|PLN|EUR)\s*|([$£€])\s*)(\d{1,9}(?:[ ,.\u00a0]\d{3})*(?:[.,]\d{1,2})?)\b(?:\s*(USD|GBP|PLN|EUR|zł)(?![\p{L}\d_])(?!\s*\d))?|\b(\d{1,9}(?:[ ,.\u00a0]\d{3})*(?:[.,]\d{1,2})?)\s*(USD|GBP|PLN|EUR|zł)(?![\p{L}\d_])/giu;
 function parseMoney(text,currency,bare=false,positions=false){
  const out=[];for(const m of clean(text).matchAll(moneyRe)){
   const sign=m[1]||m[2]||m[6];const c={ '$':'USD','£':'GBP','€':'EUR','ZŁ':'PLN'}[String(sign).toUpperCase()]||String(sign).toUpperCase();
   let raw=String(m[3]||m[5]).replace(/[\s\u00a0]/g,'');
   const last=raw.lastIndexOf('.'),comma=raw.lastIndexOf(',');
   if(last>=0&&comma>=0)raw=comma>last?raw.replace(/\./g,'').replace(',','.'):raw.replace(/,/g,'');
   else if(/[.,]/.test(raw)){const sep=last>=0?'.':',';const bits=raw.split(sep);raw=bits.length===2&&bits[1].length<=2?raw.replace(',','.'):raw.replace(/[.,]/g,'');}
   const amount=Number(raw);if(Number.isFinite(amount)&&amount>=0)out.push({amount,currency:c,...(m[4]&&(m[4].toUpperCase()==='ZŁ'?'PLN':m[4].toUpperCase())!==c?{currencyConflict:true}:{}),...(positions?{start:m.index,end:m.index+m[0].length}:{})});
  }
  if(!out.length&&bare&&/^\d{1,9}(?:[.,]\d{1,2})?$/.test(clean(text))){
   out.push({amount:Number(clean(text).replace(',','.')),currency,...(positions?{start:0,end:clean(text).length}:{})});
  }
  return out;
 }
 function rows(context){
  const sources=[{answers:context?.project?.answers,questions:context?.project?.questionTexts},
   {answers:context?.answers,questions:context?.questionTexts},
   {answers:context?.idea?.answers,questions:context?.idea?.questionTexts}];
  const result=[];
  // Full project answers outrank compact copies; no second interpretation
  // of the same reserve in differently shortened/transformed context.
  const full=sources[0].answers;
  const active=full&&typeof full==='object'&&Object.keys(full).length?[sources[0]]:sources[1].answers&&Object.keys(sources[1].answers).length?[sources[1]]:[sources[2]];
  for(const src of active){
   if(Array.isArray(src.answers))for(const r of src.answers){if(!accepted(r?.informationStatus||r?.status))continue;
    result.push({key:clean(r.id||r.question),question:clean(r.question||src.questions?.[r.id]||r.id),value:clean(r.value??r.answer)});}
   else if(src.answers&&typeof src.answers==='object')for(const [key,r] of Object.entries(src.answers)){
    const value=r&&typeof r==='object'?(r.value??r.answer):r;
    if(!accepted(r?.informationStatus||r?.status))continue;
    result.push({key,question:clean(src.questions?.[key]||key),value:clean(value)});
   }
  }
  return result.filter(r=>r.value);
 }
 // Bind money to an explicit reserve label, not a +/-100 character window.
 // Multiple unrelated amounts often occur in a single discovery answer.
 function reserveAmounts(value,currency,dedicated,strict=false){
  const text=clean(value), money=parseMoney(text,currency,dedicated,true);
  if(!money.length)return [];
  const before=/(?:\b(?:cash\s+reserve|protected\s+reserve|emergency\s+fund|cash\s+buffer|reserve|set\s+aside|keep\s+back|ring[ -]?fence|rezerw\w*(?:\s+(?:gotowkow\w*|chronion\w*|nietykaln\w*|bezpieczenstwa|finansow\w*))?|odloz\w*|zachowaj|pozostaw|nietykaln\w*\s+bufor|bufor\s+bezpieczenstwa)\s*(?:(?:of|is|at|amounts?\s+to|wynosi|to|w\s+wysokosci|minimum|at\s+least|co\s+najmniej)\s*)?[:=]?\s*)$/i;
  const after=/^\s*(?:(?:as|for|in|na|jako|to|stanowi)\s+)?(?:(?:a|the|protected|cash|emergency|nietykaln\w*|chronion\w*|gotowkow\w*)\s+)*(?:reserve\b|emergency\s+fund\b|cash\s+buffer\b|untouched\b|aside\b|rezerw\w*\b|bufor\b)/i;
  const chosen=new Set(),other=new Set();
  const otherBefore=/\b(?:total\s+budget|starting\s+budget|total\s+capital|budget|spendable\s+funds|available\s+funds|budzet(?:\s+(?:calkowit\w*|startow\w*))?|dostepne\s+srodki|do\s+wydania|price|service\s+fee|cena)\s*(?:(?:of|is|wynosi|to)\s*)?[:=]?\s*$/i;
  const otherAfter=/^\s*(?:total\b|in\s+total\b|spendable\b|available\b|for\s+spending\b|do\s+wydania\b|calkowit\w*\s+budzet|budzet\w*\b)/i;
  for(let i=0;i<money.length;i++){
   const m=money[i],left=norm(text.slice(Math.max(0,m.start-85),m.start)),right=norm(text.slice(m.end,m.end+85));
   // "I will reserve 200 USD for ads" is a verb (an allocation), not a protected reserve.
   const verb=/\b(?:to|will|i|we|can|should|must|please|i'll|we'll)\s+reserve\s*$/i.test(left);
   if(!verb&&(before.test(left)||after.test(right)||reserveLabelBefore.test(left)||reserveLabelAfter.test(right)))chosen.add(i);
   else if(otherBefore.test(left)||otherAfter.test(right)||strict&&(/(?:funding gap|funding shortfall|financing gap|luka finansowania|niedobor finansowania|startup costs?|koszty startowe)\s*(?:(?:of|is|wynosi|to)\s*)?[:=]?\s*$/i.test(left)||/^\s*(?:(?:of|as|na)\s+)?(?:funding gap|funding shortfall|financing gap|luka finansowania|niedobor finansowania|startup costs?|koszty startowe)\b/i.test(right)))other.add(i);
  }
  // Preserve genuine ambiguity: "reserve $250 or $300", "250–300 USD"
  // (where both amounts have currency), and directly joined alternatives.
  const joined=/^(?:\s*(?:[,;/–—-]|or|and|lub|albo|oraz|i|to|do)\s*)+$/i;
  let expanded=true;
  while(expanded){expanded=false;for(let i=0;i<money.length-1;i++){
   if(chosen.has(i)===chosen.has(i+1)||other.has(i)||other.has(i+1))continue;
   if(joined.test(text.slice(money[i].end,money[i+1].start))){chosen.add(i);chosen.add(i+1);expanded=true;}
  }}
  if(chosen.size)return money.filter((_,i)=>chosen.has(i));
  // Generated prose can discuss gaps, costs and the reserve in one sentence.
  // Only money explicitly attached to a reserve label describes its amount.
  if(strict)return [];
  // A dedicated reserve question supplies the semantic label itself.
  if(dedicated)return money;
  // Unknown/missing reserve information is not inferred from unrelated prices.
  // Preserve the legacy single-amount form only when the reserve is named in
  // the same clause, with no explicit negation or alternative financial label.
  if(money.length===1){const t=norm(text);if(!/(?:\bno reserve\b|\bno cash reserve\b|\bnot decided\b|\bunknown\b|brak rezerw|nie ustal|nie wiem)/i.test(t)&&reserveWord.test(t)&&!/(?:\bbudget\b|budzet|spendable|available funds|dostepne srodki|service fee|unit price|cena uslugi)/i.test(t))return money;}
  // No strong label but several amounts in an explicit reserve statement:
  // never select one by position/size. Conflicting values require clarification.
  // Every amount explicitly labelled as budget/price/etc. and the reserve named without an amount (or negated): no reserve amount stated.
  const nounText=norm(text).replace(/\b(?:to|will|i|we|can|should|must|please|i'll|we'll)\s+reserve\b/g,' ');
  if(reserveNegated.test(nounText)||!reserveWord.test(nounText)||money.every((_,i)=>other.has(i)))return [];
  if(money.length>1&&reserveWord.test(nounText))throw Error('PROTECTED_RESERVE_AMBIGUOUS: label the protected reserve separately from the total budget and other amounts.');
  return [];
 }
 function confirmedReserve(context){
  const currency=String(context?.currency||context?.project?.currency||context?.finance?.currency||'').toUpperCase();
  const prior=context?.confirmedProtectedReserve||context?.finance?.protectedReserve||context?.financialPlanning?.plan?.base?.confirmedProtectedReserve;
  const priorConfirmed=prior?.confirmed===true&&String(prior?.source||'').startsWith('customer.answers.')&&prior?.currency===currency&&Number.isFinite(prior?.amount)&&prior.amount>=0;
  // The financial context may contain truncated excerpts. Its explicitly typed
  // reserve comes from full discovery answers before compaction; use that fact.
  // When complete project answers exist, cross-check them instead.
  if(context?.reserveParsedFromFullAnswers===true&&Array.isArray(context.answers)&&!context?.project?.answers&&!context?.idea?.answers){
   if(context.confirmedProtectedReserve===null)return null;
   if(!priorConfirmed)throw Error('PROTECTED_RESERVE_CONTEXT_INVALID: invalid full-answer reserve fact.');
   return Object.freeze({...prior});
  }
  const matches=[];const seen=new Set();
  for(const row of rows(context)){
   const question=norm((row.question+' '+row.key).replace(/[_-]/g,' ')),value=norm(row.value);
   const dedicated=reserveWord.test(question);
   if(!dedicated&&!reserveWord.test(value))continue;
   for(const candidate of reserveAmounts(row.value,currency,dedicated)){
    if(candidate.currencyConflict)throw Error('PROTECTED_RESERVE_CURRENCY_CONFLICT: conflicting currency labels on confirmed reserve.');
    const key=row.key+'|'+candidate.amount+'|'+candidate.currency;
    if(seen.has(key))continue;seen.add(key);
    matches.push({amount:candidate.amount,currency:candidate.currency,source:'customer.answers.'+row.key});
   }
  }
  if(!matches.length)return priorConfirmed?Object.freeze({...prior}):null;
  if(!currency&&matches.length)throw Error('PROTECTED_RESERVE_PROJECT_CURRENCY_MISSING: cannot validate a protected reserve without a confirmed project currency.');
  if(matches.some(x=>x.currency!==currency))throw Error('PROTECTED_RESERVE_CURRENCY_CONFLICT: confirmed reserve currency does not equal project currency.');
  if(priorConfirmed&&matches.some(x=>x.amount!==prior.amount))throw Error('PROTECTED_RESERVE_SNAPSHOT_CONFLICT: saved user-confirmed reserve conflicts with current customer answer.');
  const unique=[...new Set(matches.map(x=>x.amount))];
  if(unique.length!==1)throw Error('PROTECTED_RESERVE_CONFLICT: contradictory customer reserve amounts need confirmation, not AI selection.');
  return Object.freeze({amount:unique[0],currency,source:matches[0].source,confirmed:true});
 }
 function lockReserve(base,context){
  const confirmed=confirmedReserve(context);
  if(!confirmed)return {...base};
  return {...base,cashReserve:confirmed.amount,cashReserveFloor:confirmed.amount,
   confirmedProtectedReserve:{...confirmed}};
 }
 function fundingGaps({budget,capital,preSaleCapital,startup,protectedReserve}){
  const n=x=>x===undefined||x===null||x===''?null:Number.isFinite(Number(x))?Math.max(0,Number(x)):null;
  const b=n(budget),reserved=n(protectedReserve)||0,start=n(startup)||0,
   before=Math.max(start,n(preSaleCapital)??start),overall=Math.max(before,n(capital)??before);
  const gap=need=>b===null?null:Math.max(0,Math.round((need-b)*100)/100);
  return {startupExpenses:start,protectedReserve:reserved,
   startupExpensesShortfall:gap(start+reserved),
   preSaleFundingShortfall:gap(before+reserved),
   totalFundingShortfall:gap(overall+reserved),
   requiredStartupCapital:Math.round((start+reserved)*100)/100,requiredBeforeFirstSale:Math.round((before+reserved)*100)/100,
   requiredTotalCapital:Math.round((overall+reserved)*100)/100};
 }
 // One funding contract for saved finance plans and compact stage contexts.
 // Do not infer missing capital, budget or reserve as zero. Existing legacy
 // month-end minima are retained for audit; the overall minimum includes the
 // within-month requirement before the first planned sale.
 function normalizeFundingBaseline(finance){
  if(!finance||typeof finance!=='object'||!finance.scenarios)return finance;
  const n=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
  const round=x=>Math.round(x*100)/100;
  const guard=finance.financialGuard||{},base=finance.base||{};
  const budget=['minimum','optimal','estimate','required','unknown'].includes(guard.budgetMode??finance.budgetMode)?null:n(guard.budget)??n(finance.budgetAmount);
  const reserveValues=[guard.protectedReserve,finance.protectedReserve?.amount,finance.cashReserve,base.cashReserve,base.cashReserveFloor].map(n).filter(x=>x!==null);
  const reserve=n(base.confirmedProtectedReserve?.amount)??n(finance.protectedReserve?.amount)??n(guard.protectedReserve)??(reserveValues.length?Math.max(...reserveValues):null);
  const startup=base.startup??finance.startup;
  const start=Array.isArray(startup)&&startup.every(x=>Array.isArray(x)&&n(x[1])!==null)?round(startup.reduce((sum,x)=>sum+x[1],0)):null;
  const nextScenarios={...finance.scenarios},nextGuardScenarios={...guard.scenarios};let changed=false;
  for(const [key,sc] of Object.entries(finance.scenarios)){
   if(!sc||typeof sc!=='object')continue;
   const old=nextGuardScenarios[key]||{},before=n(sc.preSaleCapital),minimum=n(sc.minimumCapital),opening=n(sc.start)??start??n(old.startupExpenses);
   if(before===null||minimum===null)continue;
   const preSaleCapital=round(Math.max(before,opening??0));
   const minimumCapital=round(Math.max(minimum,preSaleCapital));
   const monthEndMinimumCapital=n(sc.monthEndMinimumCapital)??minimum;
   const buffer=n(sc.reserve);
   nextScenarios[key]={...sc,preSaleCapital,minimumCapital,monthEndMinimumCapital,...(buffer===null?{}:{recommendedCapital:round(minimumCapital+buffer)})};
   if(reserve!==null&&opening!==null){
    const gaps=fundingGaps({budget,capital:minimumCapital,preSaleCapital,startup:opening,protectedReserve:reserve});
    nextGuardScenarios[key]={...old,...gaps,requiredCapital:gaps.requiredTotalCapital,fundingGap:gaps.totalFundingShortfall,feasibleWithReserve:budget===null?null:gaps.requiredTotalCapital<=budget,monthEndMinimumCapital};
   }
   changed=true;
  }
  if(!changed)return finance;
  const financialGuard={...guard,budget,scenarios:nextGuardScenarios,...(reserve===null?{}:{protectedReserve:reserve,availableAfterReserve:budget===null?null:round(Math.max(0,budget-reserve))})};
  return {...finance,scenarios:nextScenarios,financialGuard};
 }
 // Detect actionable recommendations to violate the customer's hard reserve,
 // not quoted evidence or warnings describing why dipping into it is unsafe.
 function auditReserveActions(report,context,stage){
  // Currency/reserve reconciliation is only relevant for stages that can act on
  // that reserve. Earlier stages (e.g. MARKET) may not yet have a finance context.
  if(!['reality','optimization','guide','launch'].includes(stage))return [];
  const reserve=confirmedReserve(context);if(!reserve)return [];
  const lines=[];
  function walk(x,path='',depth=0){if(depth>6||lines.length>200)return;
   if(typeof x==='string'){
    if(/(?:action|nextsteps|change|tradeoff|why|test|constraints|profitability|summary|firstaction|how|tasks|startingadvice)$/i.test(path.replace(/\[\d+\]/g,'')))lines.push({path,text:x});return;}
   if(Array.isArray(x))x.forEach((v,i)=>walk(v,path+'['+i+']',depth+1));
   else if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))walk(v,path?path+'.'+k:k,depth+1);
  }
  walk(report);const issues=[];
  for(const row of lines){const t=norm(row.text);if(!reserveWord.test(t))continue;
   if(/(?:do not|don't|never|avoid|must not|cannot|without touching|\bprotect\b|preserve|leave untouched|nie narusz|nie uzyw|nie wydaw|zachowaj|chron|pozostaw)/i.test(t))continue;
   const money=reserveAmounts(row.text,reserve.currency,false,true);
   const changed=money.some(x=>x.currencyConflict||x.currency!==reserve.currency||x.amount!==reserve.amount);
   const spend=/(?:\b(?:spend|use|draw down|dip into|take from|tap into|reduce|lower|cut|decrease|release|allocate|fund from)\b|\b(?:wydaj|wydac|wykorzystaj|zuzyj|sfinansuj|zmniejsz|obniz|pomniejsz|narusz)\b)/i.test(t);
   if(changed||spend)issues.push({code:'PROTECTED_RESERVE_RECOMMENDATION',path:row.path,message:`A customer-confirmed ${reserve.amount} ${reserve.currency} protected reserve must not be reduced or spent.`});
  }
  return issues;
 }
 root.DLFinancialContract={confirmedReserve,lockReserve,fundingGaps,normalizeFundingBaseline,auditReserveActions};
})(globalThis);
