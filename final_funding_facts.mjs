/** Canonical cost ledger and narrow, evidence-based checks for final export. */
import {PROVENANCE_STAGES} from './provenance_map.mjs';
const equal=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<0.005;
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const get=(o,p)=>p.split('.').reduce((x,k)=>x?.[k],o);
export function costLedger(plan){
 const group=rows=>{
  if(!Array.isArray(rows)||rows.some(r=>!Array.isArray(r)||typeof r[0]!=='string'||!Number.isFinite(r[1])||r[1]<0))return null;
  return {items:rows.map(([name,amount])=>({name,amount})),total:rows.reduce((n,r)=>n+r[1],0)};
 };
 return {oneTimeStartup:group(plan?.base?.startup),monthlyFixed:group(plan?.base?.fixed)};
}
export function newSpendingLimit(plan){
 const g=plan?.financialGuard,ledger=costLedger(plan),start=ledger.oneTimeStartup?.total;
 if(g?.budgetMode&&g.budgetMode!=='known')return null;
 if(!Number.isFinite(g?.budget)||!Number.isFinite(g?.protectedReserve)||!Number.isFinite(g?.availableAfterReserve)||!Number.isFinite(start)||!equal(g.availableAfterReserve,Math.max(0,g.budget-g.protectedReserve)))return null;
 if(!equal(start,plan.scenarios?.realistic?.start))return null;
 return Math.max(0,g.availableAfterReserve-start);
}
export function fundingAmounts(text,currency){
 const codes={USD:'USD|US\\$|\\$',PLN:'PLN|zł',GBP:'GBP|£',EUR:'EUR|€',CAD:'CAD|CA\\$',AUD:'AUD|A\\$'};
 const c=codes[currency];if(!c)return [];
 const amount=String.raw`(?:\d{1,3}(?:[ ,.'’\u00a0\u202f]\d{3})+|\d+)(?:[.,]\d{1,2})?`;
 const re=new RegExp(`(?:(${c})\\s*(${amount})|(${amount})\\s*(${c}))`,'gi');
 return [...String(text).matchAll(re)].map(m=>{const raw=(m[2]||m[3]).replace(/[\s'’]/g,'');const d=raw.match(/[.,](\d{1,2})$/);return {value:d?Number(raw.slice(0,d.index).replace(/[.,]/g,'')+'.'+d[1]):Number(raw.replace(/[.,]/g,'')),index:m.index,end:m.index+m[0].length,text:m[0]};}).filter(m=>Number.isFinite(m.value));
}
const totalsLabel={en:{start:'Total one-time startup expenses',fixed:'Total monthly fixed expenses'},pl:{start:'Razem jednorazowe koszty uruchomienia',fixed:'Razem miesięczne koszty stałe'}};
export const financeTotalsLabels=lang=>totalsLabel[String(lang).startsWith('en')?'en':'pl'];
/** Only adjudicate an explicit mixed-category sum that is contradicted by BOTH
 * the source ledger and the actual extracted PDF. Other/ambiguous issues stay. */
export function verifyMixedCostFinding(snapshot,issue,pages){
 if(issue?.stage!==7)return false;
 const p=snapshot.financialPlanning?.plan,ledger=costLedger(p),a=ledger.oneTimeStartup,b=ledger.monthlyFixed;
 if(!a||!b||!(b.total>0)||!['pessimistic','realistic','optimistic'].every(k=>equal(p.scenarios?.[k]?.start,a.total)&&equal(p.scenarios?.[k]?.fixed,b.total)))return false;
 const reason=norm(issue.reason),description=String(issue.reason||'')+' '+String(issue.evidence||'');
 if(!/(?:startup|start-up|uruchomieni|startow)/.test(reason)||!/(?:total|sum|mismatch|suma|razem|niezgodn)/.test(reason))return false;
 // A mixed complaint can only be dismissed when its alleged overrun is also
 // disproved; separate allegations (omitted costs, reserve, cashflow, etc.) remain.
 if(/(?:missing|omitted|unaccounted|unlisted|underestimat|double.count|reserve|cash.flow|capacity|profit|pomin|brak|rezerw|przepustow|zaniz)/.test(norm(description)))return false;
 if(/(?:overrun|shortfall|exceed|przekrocz|niedobor)/.test(reason)&&!['pessimistic','realistic','optimistic'].every(k=>equal(p.financialGuard?.scenarios?.[k]?.fundingGap,0)))return false;
 if(!/(?:itemi[sz]ed|items|cost table|costs sum|sum of|pozycj|tabel|suma koszt)/i.test(description))return false;
 const nums=fundingAmounts(description,p.currency).map(x=>x.value);
 if(!nums.some(v=>equal(v,a.total))||!nums.some(v=>equal(v,a.total+b.total)))return false;
 // Do not suppress a separate third claimed figure.
 if(nums.some(v=>![a.total,b.total,a.total+b.total,...a.items.map(x=>x.amount),...b.items.map(x=>x.amount)].some(x=>equal(x,v))))return false;
 const text=pages.filter(x=>x.stages?.includes('S07')).map(x=>x.text).join('\n');
 const labels=financeTotalsLabels(snapshot.language);
 const en=String(snapshot.language).startsWith('en'),lines=text.split('\n');
 const tableMatches=(heading,label,group)=>{
  const end=lines.findIndex(line=>norm(line).includes(norm(label))&&fundingAmounts(line,p.currency).some(m=>equal(m.value,group.total)));
  if(end<0)return false;
  const start=lines.findLastIndex((line,i)=>i<end&&norm(line).trim()===norm(heading));
  if(start<0)return false;
  // Verify the exact extracted rows and their amounts, not just the existence
  // of item labels somewhere in the finance chapter. Unknown/ambiguous layouts
  // are intentionally not adjudicated.
  const body=lines.slice(start+1,end).join('\n'),amounts=fundingAmounts(body,p.currency);
  if(amounts.length!==group.items.length)return false;
  let offset=0;
  return group.items.every((item,i)=>{const entry=amounts[i];const label=norm(body.slice(offset,entry.index)).replace(/\s+/g,' ').trim();offset=entry.end;return equal(entry.value,item.amount)&&label.endsWith(norm(item.name).replace(/\s+/g,' ').trim());});
 };
 return tableMatches(en?'Startup costs':'Koszty uruchomienia',labels.start,a)&&tableMatches(en?'Monthly fixed costs':'Stałe koszty miesięczne',labels.fixed,b);
}
const spend=/(?:\b(?:spend|spending|purchase|buy|inventory|stock|invest|outlay|expenditure|upfront capital|kits?)\b|zakup|kup|wydat|wyda|zapas|inwest|towar)/i;
const netRole=/(?:available\s+(?:startup\s+)?(?:budget|funds|capital)|spendable\s+(?:budget|funds|capital)|usable\s+budget|dost[eę]pn\w*\s+(?:budżet\w*|środk\w*|kapitał\w*)|(?:budżet\w*|środk\w*|kapitał\w*)\s+dost[eę]pn\w*)/i;
const already=/(?:already (?:budgeted|included|paid|allocated)|included in (?:the )?startup|not additional|before startup|przed (?:kosztami|uruchomieniem)|już (?:ujęt|uwzględn|opłacon)|w ramach (?:ujętych|zaplanowanych) kosztów startowych)/i;
const conditional=/(?:do not (?:spend|buy|purchase|invest)|must not (?:spend|buy|purchase|invest)|requires? additional funding|only if .*fund|before (?:spending|purchase).*confirm|nie (?:wydawaj|kupuj|wolno wydać)|wymaga dodatkowego finansowania|wyłącznie po potwierdzeniu)/i;
const locked=/^(?:__proto__|prototype|constructor|review|sources?|evidence|url|uri|id|name|currency|status|generatedAt|dependsOn|dependency|dependencies)$/i;
function spendingLeaves(snapshot){
 const p=snapshot.financialPlanning?.plan,g=p?.financialGuard,limit=newSpendingLimit(p),out=[];
 if(limit===null||g.availableAfterReserve<=limit)return out;
 for(const r of PROVENANCE_STAGES.slice(7,11)){
  function walk(v,keys){if(typeof v==='string'){
   if(!spend.test(v)||/https?:\/\//i.test(v))return;
   const figures=fundingAmounts(v,p.currency);
   for(const f of figures){if(!equal(f.value,g.availableAfterReserve)||f.value<=limit)continue;
    const clauseStart=Math.max(v.lastIndexOf('\n',f.index),v.lastIndexOf(';',f.index),v.lastIndexOf('. ',f.index))+1;const after=v.slice(f.end).search(/\n|;|[.!?]\s/);const clauseEnd=after<0?v.length:f.end+after;const clause=v.slice(clauseStart,clauseEnd);
    if(!spend.test(clause)||already.test(clause)||conditional.test(clause))continue;
    const near=v.slice(Math.max(clauseStart,f.index-65),Math.min(clauseEnd,f.end+65));const explicitRole=netRole.test(near);
    const isInitial=/(?:\b(?:initial|startup|start-up|pre-launch) (?:stock|inventory|purchase|expense|cost)|początkow\w* (?:zapas|zakup)|koszt\w* startow)/i.test(clause);
    if(isInitial&&!/(?:\b(?:new|additional|extra|after startup)\b|now[ey]|dodatkow|po kosztach startowych)/i.test(clause))continue;
    // A concrete commitment to purchase/spend the whole pre-start amount is
    // also suspect. Don't infer from unrelated amounts or bare budget facts.
    const explicitCost=/(?:\b(?:spend|allocate|invest|budget|purchase|buy|use|commit|set aside)\b|wydaj|przeznacz|zainwestuj|zakup|wykorzysta)/i.test(v.slice(Math.max(0,f.index-38),f.index))&&spend.test(near);
    if(!explicitRole&&!explicitCost)continue;
    out.push({stage:r.number,path:r.id+'.'+keys.join('.'),keys,root:r.path,value:v,figure:f,explicitRole,limit,currency:p.currency});break;
   }return;}
   if(Array.isArray(v))v.forEach((x,i)=>walk(x,[...keys,i]));else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))if(!locked.test(k))walk(x,[...keys,k]);
  }walk(get(snapshot,r.path),[]);
 }
 return out;
}
export function auditIncrementalSpending(snapshot){
 const en=String(snapshot.language).startsWith('en');
 return spendingLeaves(snapshot).map(x=>({code:'B_INCREMENTAL_SPENDING_BASIS',severity:'blocking',stage:x.stage,path:x.path,message:en?`New spending cannot use the entire pre-start spendable budget. Maximum uncommitted funds after planned startup costs are ${x.limit} ${x.currency}, before other obligations. Keep actual cost estimates; make any unfunded proposal conditional on additional funding and verification.`:`Nowy wydatek nie może korzystać z całego budżetu sprzed uruchomienia. Górna granica środków po kosztach startowych to ${x.limit} ${x.currency}, przed innymi zobowiązaniami. Zachowaj rzeczywiste szacunki kosztów; uzależnij niepokryty wydatek od dodatkowego finansowania i weryfikacji.`}));
}
/** Deterministic clarification of a mislabeled *budget*, not a cost. Only
 * replace an explicit adjacent budget phrase, never lower a quoted price. */
export function clarifyNewSpending(snapshot){
 const candidates=spendingLeaves(snapshot).filter(x=>x.explicitRole);if(!candidates.length)return {snapshot,paths:[]};
 const next=structuredClone(snapshot),paths=[];const en=String(snapshot.language).startsWith('en');
 for(const x of candidates){const f=x.figure,v=x.value;
  const before=v.slice(0,f.index),after=v.slice(f.end);
  const tail=after.match(/^\s+(?:available\s+(?:startup\s+)?(?:budget|funds|capital)|spendable\s+(?:budget|funds|capital)|usable\s+budget|dost[eę]pn\w*\s+(?:budżet\w*|środk\w*|kapitał\w*))/i);
  const head=before.match(/(?:available\s+(?:startup\s+)?(?:budget|funds|capital)|spendable\s+(?:budget|funds|capital)|usable\s+budget|dost[eę]pn\w*\s+(?:budżet\w*|środk\w*|kapitał\w*)|(?:budżet\w*|środk\w*|kapitał\w*)\s+dost[eę]pn\w*)\s*(?:of\s+|w\s+wysokości\s+|:\s*)?$/i);
  if(!head&&!tail)continue;
  const start=head?head.index:f.index,end=tail?f.end+tail[0].length:f.end;
  const replacement=en?`remaining funds after startup (at most ${x.limit} ${x.currency} before other obligations; confirm funding before purchase)`:`pozostałych środków po kosztach startowych (maksymalnie ${x.limit} ${x.currency} przed innymi zobowiązaniami; potwierdź finansowanie przed zakupem)`;
  const root=get(next,x.root),parent=x.keys.slice(0,-1).reduce((a,k)=>a[k],root);parent[x.keys.at(-1)]=v.slice(0,start)+replacement+v.slice(end);paths.push(x.path);
 }
 return {snapshot:paths.length?next:snapshot,paths};
}
