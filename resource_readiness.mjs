/** Browser-safe confirmed resource evidence and conditional readiness checks. */
import './capacity_engine.js';
const english=s=>String(s?.language||s?.meta?.language||'pl').startsWith('en');
const rawAnswers=s=>s?.answers||s?.idea?.answers||{};
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const confirmed=row=>!row?.informationStatus&&!row?.status||/^(?:confirmed|confirmed_by_user|customer_confirmed)$/i.test(String(row?.informationStatus||row?.status));
const value=row=>typeof row==='object'&&row!==null?String(row.value??row.answer??''):String(row??'');
/** Ownership evidence can occur in the initial idea or any confirmed answer. */
export function declaredResourceStatements(s){
 const result=[];
 for(const [id,row] of Object.entries(rawAnswers(s))){
  if(!confirmed(row))continue;
  const direct=value(row).trim();
  // A short positive inventory list in the dedicated ownership question is
  // evidence too; do not treat plans or unavailable equipment as owned.
  if(id==='existing_resources'&&direct&&!/(?:\b(?:no|not|none|unknown|need|buy|plan|might|maybe|unconfirmed)\b|nie|brak|do ustalenia|kupić|potrzebuję)/i.test(direct)&&/(?:scanner|computer|laptop|camera|printer|equipment|tools?|machine|vehicle|van|car|workshop|premises|garage|stock|inventory|skaner|komputer|laptop|aparat|drukark|sprz[eę]t|narz[eę]dzi|maszyn|samoch[oó]d|lokal|warsztat|garaż|zapas)/i.test(direct))result.push({answerId:id,text:direct});
  for(const sentence of value(row).split(/(?<=[.!?])\s+|[;\n]+/)){
   const t=norm(sentence);
   if(!/(?:\b(?:i|we)\s+(?:already\s+)?(?:have|own|possess|rent|lease)\b|\balready\s+own\b|\b(?:mam|mamy|posiadam|posiadamy|dysponuje|dysponujemy)\b)/.test(t))continue;
   const match=sentence.match(/(?:\b(?:I|we)\s+(?:already\s+)?(?:have|own|possess|rent|lease)\b|\balready\s+own\b|\b(?:mam|mamy|posiadam|posiadamy|dysponuję|dysponujemy)\b)[^;.!?\n]*/iu);
   if(!match)continue;
   const excerpt=match[0].split(/,?\s+(?:but|however|although|ale|jednak|chociaż)\b/i)[0].trim();
   if(/(?:\bno\b|\bnot\b|\bwithout\b|\bnie\b|\bbrak\b)/i.test(excerpt))continue;
   if(!/(?:\b(?:scanner|computer|laptop|camera|printer|equipment|tools?|machine|vehicle|van|car|workshop|premises|garage|stock|inventory)\b|skaner|komputer|laptop|aparat|drukark|sprz[eę]t|narz[eę]dzi|maszyn|samoch[oó]d|lokal|warsztat|garaż|zapas)/i.test(excerpt))continue;
   if(!result.some(r=>r.text===excerpt))result.push({answerId:id,text:excerpt});
  }
 }
 return result;
}
export function launchReadinessChecklist(s){
 const en=english(s),one=globalThis.DLCapacity.singleServiceFromAnswers(rawAnswers(s),s.financialPlanning?.plan?.currency||s.finance?.plan?.currency||'USD');
 const source=Object.values(rawAnswers(s)).filter(confirmed).map(value).join(' ');
 const digital=/(?:digitiz|digitis|digital|scan|computer|personal data|customer data|usb|cyfrow|skan|komputer|dane osobow)/i.test(source);
 const equipment=!!one||declaredResourceStatements(s).length>0||/(?:equipment|tools?|machine|sprzęt|narzędzi|maszyn)/i.test(source);
 return [en?'Verify applicable registrations, permits and service terms; record the outcome before accepting orders.':'Sprawdź wymagane rejestracje, pozwolenia i warunki świadczenia usług; zapisz wynik przed przyjęciem zlecenia.',
  ...(equipment?[en?'Test the equipment and complete a representative trial using your own materials; confirm the planned service duration and quality.':'Przetestuj sprzęt i wykonaj reprezentatywną próbę na własnych materiałach; potwierdź czas realizacji i jakość.']:[]),
  ...(digital?[en?'Test secure storage, backup, access control, delivery and deletion of customer data using non-customer test files.':'Przetestuj bezpieczne przechowywanie, kopie zapasowe, kontrolę dostępu, przekazanie i usuwanie danych na plikach testowych.']:[]),
  en?'Check applicable insurance and liability coverage; obtain any necessary protection and confirm handover and payment terms before taking customer property or accepting paid work.':'Sprawdź właściwe ubezpieczenie i zakres odpowiedzialności; zapewnij wymagane zabezpieczenie i potwierdź zasady przekazania oraz płatności przed przyjęciem mienia klienta lub płatnego zlecenia.'];
}
