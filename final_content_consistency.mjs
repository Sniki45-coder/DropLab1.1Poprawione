/** Deterministic final coherence: preserve confirmed units, keep planned launch
 * distinct from actual readiness, and expose explicit prerequisites. No AI calls. */
import './capacity_engine.js';
import {fundingAmounts} from './final_funding_facts.mjs';
import {marketingReadiness} from './marketing_prejudge.mjs';
import {synchronizeMarketingCalendar} from './marketing_ai.mjs';
import {launchReadinessChecklist} from './resource_readiness.mjs';
const english=s=>String(s?.language||s?.meta?.language||'pl').startsWith('en');
const rawAnswers=s=>s?.answers||s?.idea?.answers||{};
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const confirmed=row=>!row?.informationStatus&&!row?.status||/^(?:confirmed|confirmed_by_user|customer_confirmed)$/i.test(String(row?.informationStatus||row?.status));
const value=row=>typeof row==='object'&&row!==null?String(row.value??row.answer??''):String(row??'');
const escRE=v=>String(v).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const noPrereq=/^(?:none|no prerequisites|brak|nie dotyczy|bez wymagań wstępnych|—)?$/i;
function readinessContext(s){const questions=new Map((s.questions||[]).map(q=>[q.id,q.prompt||q.question||q.text]));return {answers:Object.entries(rawAnswers(s)).filter(([,r])=>confirmed(r)).map(([id,r])=>({question:questions.get(id)||id,answer:value(r),status:'confirmed'}))};}
const booking=/\b(?:book(?:ing)?\s+(?:now|today|your\s+(?:spot|slot|appointment|service|visit)|an?\s+(?:appointment|slot|service|visit))|(?:reserve|schedule)\s+(?:your\s+|an?\s+)?(?:spot|slot|appointment|visit)|(?:now\s+)?(?:accepting|taking)\s+(?:new\s+)?(?:bookings|appointments|orders|reservations)|(?:limited|few)\s+(?:slots|appointments|availability)|(?:ready|open)\s+(?:to\s+accept|for)\s+(?:the\s+)?(?:first\s+)?(?:\d+\s+)?(?:appointments|bookings|orders|reservations)|(?:accept|secure|book)\s+(?:one\s+of\s+)?(?:the\s+)?(?:first\s+)?(?:\d+\s+)?(?:slots|appointments)|\d+\s+(?:slots|appointments)\s+available|(?:we(?:'re| are)\s+)?(?:now\s+open|open\s+for\s+business)|zarezerwuj|rezerwuj|umów\s+(?:się|wizytę|termin)|przyjmujemy\s+(?:już\s+)?(?:zamówienia|zlecenia|rezerwacje)|wolne\s+terminy|już\s+otwarte)\b/iu;
const testimonials=/\b(?:customer testimonials?|client testimonials?|customer reviews?|client reviews?|what (?:our|early) (?:customers|clients) say|hear from (?:our|early) (?:customers|clients)|our (?:first|happy|satisfied) (?:customers|clients)|(?:first|early) customer feedback|opinie (?:naszych |pierwszych )?klientów|referencje (?:naszych )?klientów|zadowoleni klienci)\b/iu;
const guarantee=/\b(?:100\s*%\s*(?:satisfied|satisfaction|safe(?:ty)?|secure|bezpiecz\p{L}*|ochron\p{L}*)|(?:completely|totally|absolutely|perfectly|fully)\s+(?:safe|secure)|zero[-\s]+risk|risk[-\s]+free|no\s+risk\s+of\s+(?:damage|loss|theft)|(?:guarantee|guarantees|guaranteed)\s+(?:complete|total|absolute|100\s*%)?\s*(?:safety|security|protection|results|success)|(?:całkowite|pełne|absolutne)\s+bezpieczeństwo|bez\s+ryzyka|gwarantuj\p{L}*\s+(?:pełn\p{L}*\s+|całkowit\p{L}*\s+)?bezpieczeństwo)\b/iu;
const sentences=s=>String(s).split(/(?<=[.!?])\s+(?=[\p{Lu}"“])|(?<=\n)/u);
const negative=s=>/(?:\b(?:do not|don't|never|cannot|no guarantee|without|not|nie|nigdy|bez gwarancji)\b)/i.test(s);
function unitCorrect(text,one,en){
 if(!one?.batchSize||!one.batchItem||!one.serviceMinutes)return text;
 const item=escRE(one.batchItem.replace(/s$/i,'')),t=escRE(one.serviceMinutes);
 const suffix=en?`${one.serviceMinutes} minutes per batch of up to ${one.batchSize} ${one.batchItem}`:`${one.serviceMinutes} minut na partię do ${one.batchSize} ${one.batchItem}`;
 const re=new RegExp(`\\b${t}\\s*[-–]?\\s*(?:minutes?|mins?|minut(?:y|a|ę)?|min)\\s*(?:per\\s+(?:individual\\s+)?|for\\s+(?:each|every|one)\\s+|for\\s+a\\s+|na\\s+(?:każd\\p{L}*\\s+)?|za\\s+|/\\s*|each\\s+)(?:${item}s?|slajd(?:y|ów)?)(?![\\p{L}])`,'giu');
 const reverse=new RegExp(`\\b(?:each|every|one|każdy|jeden)\\s+(?:${item}s?|slajd)\\s+(?:takes?|requires?|lasts?|zajmuje|trwa)\\s+${t}\\s*(?:minutes?|mins?|minut(?:y|a|ę)?|min)\\b`,'giu');
 return text.replace(re,suffix).replace(reverse,en?`A batch of up to ${one.batchSize} ${one.batchItem} takes ${one.serviceMinutes} minutes`:`Partia do ${one.batchSize} ${one.batchItem} zajmuje ${one.serviceMinutes} minut`);
}
function reviseCopy(text,one,en,prelaunch,noTestimonials=false){
 if(typeof text!=='string')return text;
 const safe=unitCorrect(text,one,en);
 let modified=false;const revised=sentences(safe).map(part=>{
  if(noTestimonials&&testimonials.test(part)&&!negative(part.slice(0,Math.max(0,part.search(testimonials))))){modified=true;return en?'Show how the service works with a documented demonstration. Request permission for genuine feedback only after completed work.':'Pokaż sposób realizacji na przykładzie demonstracyjnym. O zgodę na publikację autentycznej opinii poproś dopiero po wykonanym zleceniu.';}
  if(guarantee.test(part)&&!negative(part.slice(0,Math.max(0,part.search(guarantee))))){modified=true;return en?'Use documented handling and quality checks to reduce risk; no absolute safety assurance is implied.':'Stosuj udokumentowane procedury obsługi i kontroli jakości, aby ograniczyć ryzyko.';}
  if(prelaunch&&booking.test(part)&&!negative(part.slice(0,Math.max(0,part.search(booking))))){modified=true;return en?'Express interest in the planned service and ask to be notified when appointments become available.':'Zgłoś zainteresowanie planowaną usługą i poproś o informację, gdy przyjmowanie zleceń będzie możliwe.';}
  return part;
 }).join(' ');return modified?revised:safe;
}
// A gross budget explicitly offered as the source of purchases is not spendable.
// This rewrites only an identified budget phrase, never an item price or a customer answer.
function marketingBudgetText(text,guard,currency,en){
 if(typeof text!=='string'||guard?.budgetMode&&guard.budgetMode!=='known'||!(guard?.protectedReserve>0)||!Number.isFinite(guard?.budget)||!Number.isFinite(guard?.availableAfterReserve)||guard.availableAfterReserve>=guard.budget)return text;
 const money=fundingAmounts(text,currency);
 for(const a of money){
  if(Math.abs(a.value-guard.budget)>.005)continue;
  const before=text.slice(0,a.index),after=text.slice(a.end);
  const role=after.match(/^\s+(?:startup\s+)?budget\b|^\s+(?:budżetu|budżet)\b/iu);
  if(!role||!/(?:purchase|buy|inventory|spend|cover|fund|supplies|zakup|wydat|sfinans)/iu.test(text)||/(?:including (?:the )?reserve|includes? (?:the )?reserve|excluding (?:the )?reserve|not spendable|w tym rezerw|bez rezerw|chronion[ąa] rezerw)/iu.test(text))continue;
  const replacement=en?`${guard.availableAfterReserve} ${currency} spendable budget (protected reserve excluded; verify remaining funds before purchases)`:`${guard.availableAfterReserve} ${currency} dostępnych środków (bez chronionej rezerwy; przed zakupem sprawdź pozostałe środki)`;
  if(/is sufficient to cover|will cover|enough to cover/i.test(after))return en?`Verify whether the planned purchases and costs fit the ${replacement}. Defer any unfunded expenditure.`:`Sprawdź, czy planowane zakupy i koszty mieszczą się w kwocie ${replacement}. Odłóż wydatki bez finansowania.`;
  return before+replacement+after.slice(role[0].length);
 }
 return text;
}
const intake=/\b(?:schedule|book|accept|receive|take|collect|secure|fulfil|complete|perform|digitise|digitize|deliver)\b[^.!?\n]{0,80}\b(?:first\s+(?:customer|paid|order|appointment|batch|sale|job|booking)|customer\s+(?:appointment|order|batch|items?|equipment)|paid\s+(?:order|job|service))\b|(?:umów|przyjmij|odbierz|zrealizuj|wykonaj|dostarcz)[^.!?\n]{0,80}(?:pierwsz\p{L}*\s+(?:zleceni\p{L}*|klient\p{L}*|zamówieni\p{L}*|parti\p{L}*)|zleceni\p{L}*\s+klienta)/iu;
export function reconcileFinalContent(s){
 const en=english(s),plan=s.marketingStrategy?.plan,guide=s.deepStages?.guide?.report;
 const readiness=marketingReadiness(readinessContext(s));
 const customerEvidence=Object.entries(rawAnswers(s)).filter(([,r])=>confirmed(r)).some(([id,r])=>/\b(?:I have|we have|mam|mamy)\s+(?:permission to publish|confirmed permission for|zgodę na publikację)\s+(?:genuine |actual |authentic |autentycznych )?(?:customer reviews|client testimonials|opinii klientów)\b/iu.test(value(r))&&!/\b(?:no|zero|nie mam|nie mamy)\b/i.test(value(r)));
 const firstWeek=s.businessLaunch?.plan?.firstSaleWeek??s.financialPlanning?.plan?.base?.firstSaleWeek;
 const one=globalThis.DLCapacity.singleServiceFromAnswers(rawAnswers(s),s.financialPlanning?.plan?.currency||'USD');
 let next=s;
 if(plan){
  let p=structuredClone(plan);const finance=s.financialPlanning?.plan,guard=finance?.financialGuard,currency=finance?.currency;
  for(const key of ['setup','assumptions'])if(Array.isArray(p[key]))p[key]=p[key].map(t=>marketingBudgetText(t,guard,currency,en));
  const unverified=!readiness.operatingConfirmed||!readiness.bookingsConfirmed;
  const fields=['topic','headline','script','caption','cta','visual','timingReason','copy','creative','goal','title','plan','purpose','detail'];
  const fix=(row,prelaunch)=>{if(!row||typeof row!=='object')return;for(const k of fields)if(typeof row[k]==='string')row[k]=marketingBudgetText(reviseCopy(row[k],one,en,prelaunch,!customerEvidence),guard,currency,en);};
  const condition=en?`No current opening or booking readiness is confirmed. Treat the calendar as relative to the project start. Before readiness, use education and non-binding expressions of interest only. Paid service/booking content may go live only once the readiness checklist is completed${Number.isInteger(firstWeek)&&firstWeek>0?` and the launch schedule reaches its planned first-sale week ${firstWeek}`:''}; defer it if readiness is delayed.`:`Nie potwierdzono obecnej gotowości do otwarcia ani rezerwacji. Kalendarz licz od rozpoczęcia projektu. Do czasu gotowości publikuj edukację i zbieraj niewiążące zainteresowanie. Treści sprzedażowe i rezerwacyjne publikuj dopiero po wykonaniu listy gotowości${Number.isInteger(firstWeek)&&firstWeek>0?` i osiągnięciu planowanego tygodnia pierwszej sprzedaży (${firstWeek})`:''}; przesuń je w razie opóźnienia.`;
  if(unverified)p.launchCondition=condition;
  for(const row of p.slots||[]){
   const hasSale=fields.some(k=>typeof row[k]==='string'&&booking.test(row[k]));
   const before=!(Number.isInteger(firstWeek)&&firstWeek>0&&Number(row.day)>=(firstWeek-1)*7+1);
   fix(row,unverified&&(before||!readiness.bookingsConfirmed));
   if(unverified&&(hasSale||String(row.publicationGate||'').includes(en?'Publish booking/sales versions':'Wersję sprzedażową')))row.publicationGate=en?`Publish booking/sales versions only after the readiness checklist is completed and actual intake is enabled${Number.isInteger(firstWeek)&&firstWeek>0?` and the planned first-sale week ${firstWeek} is reached`:''}; before then use the interest-only version.`:`Wersję sprzedażową lub rezerwacyjną publikuj dopiero po wykonaniu listy gotowości i faktycznym uruchomieniu przyjmowania zleceń${Number.isInteger(firstWeek)&&firstWeek>0?` i osiągnięciu planowanego tygodnia pierwszej sprzedaży (${firstWeek})`:''}; wcześniej zbieraj tylko zainteresowanie.`;
  }
  for(const row of p.campaigns||[])fix(row,unverified);
  for(const row of p.channels||[])fix(row,unverified);
  for(const row of p.calendar||[]){fix(row,unverified);if(row.kind==='publication'){const slot=p.slots?.[row.slotIndex]||p.slots?.find(x=>x.day===row.day);if(slot){row.title=slot.topic||row.title;if(slot.publicationGate)row.publicationGate=slot.publicationGate;}}}
  for(const k of ['scheduleReason','acquisition'])if(typeof p[k]==='string')p[k]=reviseCopy(p[k],one,en,unverified,!customerEvidence);
  p=synchronizeMarketingCalendar(p,en);
  if(JSON.stringify(p)!==JSON.stringify(plan))next={...next,marketingStrategy:{...next.marketingStrategy,plan:p}};
 }
 if(guide){
  const g=structuredClone(guide),checklist=launchReadinessChecklist(s);
  g.readinessChecklist=checklist;
  const clause=en?'Complete the pre-intake readiness checklist above before accepting any customer property or paid order.':'Wykonaj powyższą listę gotowości przed przyjęciem mienia klienta lub płatnego zlecenia.';
  for(const step of g.steps||[]){if(!intake.test(String(step.title||''))&&!intake.test(String(step.how||'')))continue;
   if(!String(step.dependsOn||'').includes(clause))step.dependsOn=(noPrereq.test(String(step.dependsOn||'').trim())?'':String(step.dependsOn).trim()+'\n')+clause;
  }
  if(JSON.stringify(g)!==JSON.stringify(guide))next={...next,deepStages:{...next.deepStages,guide:{...next.deepStages.guide,report:g}}};
 }
 return next;
}
