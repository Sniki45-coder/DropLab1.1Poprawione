/** DROP LAB v5.26.12 — deterministic, fail-closed marketing pre-judge.
 *
 * Pre-judge never treats AI-generated sections as proof that a business is open.
 * It checks customer-confirmed lifecycle information only. It also never
 * approves the stage: the independent judge must still audit the full plan.
 * A finding contains an exact, existing editable STRING path, so the existing
 * bounded batch revision editor can fix it without changing dates or numbers.
 */
import {marketingPathValue,mergeMarketingCorrections} from './marketing_revision_batches.mjs';

const compact=(v,n=230)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n);
const folded=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const unknown=/^(?:unknown|unconfirmed|preliminary|to_be_determined|ai_assumption|hypothesis|suggested|assumed|brak danych|nieustalone|do ustalenia)$/i;
const signedYes=/^(?:yes|y|true|tak|confirmed|potwierdzam|of course|oczywiscie|oczywiście)[.!]?$/i;
const signedNo=/^(?:no|n|false|nie|not yet|jeszcze nie)[.!]?$/i;
const statusQuestion=/\b(?:operat(?:ing|ional)|open(?:ed)?|launched|already (?:running|working)|dziala(?:lnosc)?|otwart|uruchomion|funkcjonuj)\b/i;
const bookingQuestion=/\b(?:bookings?|reservations?|appointments?|rezerwacj|terminy|zapisy)\b/i;
const negativeOperating=/\b(?:not\s+(?:yet\s+)?(?:open|operating|launched|started|running|established|in business)|not\s+currently\s+(?:open|operating|running)|never\s+(?:opened|launched|run a business)|no\s+(?:operating\s+)?(?:shop|workshop|business)\s+(?:yet|currently)|pre-?launch|before\s+(?:launch|opening)|planning\s+to\s+(?:start|open|launch)|yet\s+to\s+(?:open|launch)|jeszcze\s+nie\s+(?:dziala|otwart|wystartowal|uruchomion)|nie\s+(?:dziala|prowadzimy|jest\s+otwart|wystartowal)|dopiero\s+(?:planuj|zamierz)|przed\s+(?:otwarciem|startem|uruchomieniem)|brak\s+(?:otwartego|dzialajacego)\s+(?:lokalu|warsztatu))\b/i;
const positiveOperating=/\b(?:we\s+are\s+(?:already|currently)\s+(?:open|operating|running)|(?:business|shop|workshop|store|studio)\s+is\s+(?:already\s+)?open|already\s+(?:operating|trading|open|launched)|currently\s+(?:operating|open\s+for\s+business)|we\s+(?:already\s+)?run\s+(?:a|our)\s+(?:business|shop|workshop)|firma\s+(?:juz\s+)?dziala|dzialalnosc\s+(?:juz\s+)?prowadzona|warsztat\s+(?:juz\s+)?otwarty|juz\s+(?:dzialamy|prowadzimy\s+dzialalnosc))\b/i;
const positiveWorkspace=/\b(?:i|we)\s+(?:already\s+)?(?:have|own|rent|lease)\s+(?:a|an|the|my|our)\s+(?:(?:small|dedicated|commercial|private)\s+)?(?:workshop|shop|garage|premises|workspace|store)\b|\b(?:mam|mamy|posiadam|posiadamy|wynajmuje|wynajmujemy)\s+(?:juz\s+|już\s+)?(?:lokal|warsztat|pomieszczenie|garaz|garaż)\b/i;
const negativeWorkspace=/\b(?:no\s+(?:shop|workshop|garage|premises|workspace)|do\s+not\s+(?:have|own|rent)\s+(?:a|the)\s+(?:shop|workshop|garage|premises|workspace)|not\s+(?:yet\s+)?secured\s+(?:a|the)\s+(?:premises|workshop)|brak\s+(?:lokalu|warsztatu|pomieszczenia)|nie\s+(?:mam|mamy|posiadam|posiadamy)\s+(?:lokalu|warsztatu|pomieszczenia))\b/i;
const positiveEquipment=/\b(?:i|we)\s+(?:already\s+)?(?:have|own|possess)\s+(?:all|the\s+necessary|all\s+required)\s+(?:equipment|tools|machinery)\b|\b(?:mam|mamy|posiadam|posiadamy)\s+(?:juz\s+|już\s+)?(?:wszystkie|caly|cały|potrzebny)\s+(?:sprzet|sprzęt|narzedzia|narzędzia)\b/i;
const negativeEquipment=/\b(?:don't|do\s+not|not\s+yet)\s+(?:have|own)\s+(?:the\s+)?(?:equipment|tools)|no\s+(?:equipment|tools)\b|\b(?:brak|nie\s+(?:mam|mamy))\s+(?:sprzetu|sprzętu|narzedzi|narzędzi)\b/i;
const confirmedOpeningDate=/\b(?:opening\s+date|launch\s+date|date\s+of\s+opening|data\s+otwarcia|termin\s+otwarcia)\s*(?::|is|to|=|zostala|została)?\s*(?:confirmed|fixed|set|potwierdzon|ustalon|zaplanowan)\b/i;
const negativeBooking=/\b(?:not\s+(?:yet\s+)?(?:accepting|taking|offering)\s+(?:any\s+)?(?:appointments?|bookings?|reservations?)|no\s+(?:bookings?|reservations?|appointments?)\s+(?:yet|available|currently)|bookings?\s+(?:are\s+)?not\s+(?:yet\s+)?(?:open|available)|no\s+booking\s+(?:system|process)|do\s+not\s+(?:have|take)\s+(?:appointments?|bookings?)|nie\s+(?:przyjmujemy|prowadzimy)\s+(?:rezerwacj|zapisow)|brak\s+(?:rezerwacji|zapisow|wolnych\s+terminow)|terminy\s+nie\s+sa\s+dostepne)\b/i;
const positiveBooking=/\b(?:we\s+(?:are\s+)?(?:currently\s+)?(?:accepting|taking)\s+(?:appointments?|bookings?|reservations?)|appointments?\s+(?:are\s+)?(?:now\s+)?available|bookings?\s+(?:are\s+)?(?:open|available)|booking\s+system\s+is\s+live|przyjmujemy\s+(?:rezerwacje|zapisy)|rezerwacje\s+(?:sa\s+)?otwarte|mozna\s+(?:juz\s+)?umawiac\s+wizyty)\b/i;

function declaredClientFacts(context){
 const facts=[];
 for(const a of Array.isArray(context?.answers)?context.answers:[]){
  if(unknown.test(String(a?.status||''))||!String(a?.answer||'').trim())continue;
  const question=String(a?.question||''),answer=String(a.answer).trim();
  if(statusQuestion.test(folded(question))&&signedYes.test(answer))facts.push('currently operating');
  if(statusQuestion.test(folded(question))&&signedNo.test(answer))facts.push('not yet operating');
  if(bookingQuestion.test(folded(question))&&signedYes.test(answer))facts.push('we are currently accepting bookings');
  if(bookingQuestion.test(folded(question))&&signedNo.test(answer))facts.push('not accepting bookings');
  facts.push(answer);
 }
 for(const e of Array.isArray(context?.__dlProjectMemory?.entries)?context.__dlProjectMemory.entries:[]){
  if(e?.kind==='client_fact'&&String(e?.value||'').trim())facts.push(String(e.value));
 }
 // AI-approved business models, proposed launch plans, and brand descriptions
 // are deliberately NOT evidence that the business already operates.
 return facts.slice(0,100).map(folded);
}
export function marketingReadiness(context){
 const facts=declaredClientFacts(context),hard=context?.__dlHardConstraints||{};
 const noOperation=hard.noOperatingShop===true||hard.notLaunched===true||facts.some(x=>negativeOperating.test(x));
 const operating=!noOperation&&facts.some(x=>positiveOperating.test(x));
 const noBooking=hard.noBookingsBeforeReady===true||facts.some(x=>negativeBooking.test(x));
 const bookings=operating&&!noBooking&&facts.some(x=>positiveBooking.test(x));
 const workspaceConfirmed=!facts.some(x=>negativeWorkspace.test(x))&&facts.some(x=>positiveWorkspace.test(x))&&hard.noOperatingShop!==true&&hard.noPremises!==true;
 const equipmentConfirmed=!facts.some(x=>negativeEquipment.test(x))&&facts.some(x=>positiveEquipment.test(x))&&hard.noEquipment!==true;
 const openingDateConfirmed=facts.some(x=>confirmedOpeningDate.test(x));
 return {operatingConfirmed:operating,bookingsConfirmed:bookings,workspaceConfirmed,equipmentConfirmed,openingDateConfirmed,source:'customer-confirmed facts only'};
}

// Deliberately narrow phrases: no synonym guessing and no prohibition against
// questions, educational content or future conditional offers.
const claimPatterns=[
 {code:'UNCONFIRMED_OPENING',type:'operating',re:/\b(?:we(?:'re| are)\s+(?:now\s+|currently\s+)?open\b|(?:our|the)\s+(?:business|shop|workshop|studio|store)\s+is\s+(?:now\s+|already\s+)?open\b|(?:now|already)\s+open\b|open\s+(?:today|for\s+business|right\s+now)\b|we\s+have\s+(?:now\s+)?opened\b|jeste(?:smy|śmy)\s+(?:juz\s+|już\s+)?otwarci\b|nasz\s+(?:warsztat|sklep|lokal)\s+(?:juz\s+|już\s+)?dziala\b|(?:juz|już)\s+otwarte\b)/i},
 {code:'UNCONFIRMED_CURRENT_SERVICE',type:'operating',re:/\b(?:we(?:'re| are)\s+(?:currently\s+|now\s+)?(?:serving\s+customers|providing\s+(?:our\s+)?services|repairing\s+(?:wheels|bikes)|operating\s+(?:our\s+)?workshop)\b|we\s+(?:currently\s+|now\s+)?(?:offer|provide|repair|fix|service|perform)\b|our\s+(?:technicians|mechanics|staff)\s+(?:currently\s+)?(?:repair|fix|service)\b|we\s+(?:have\s+|(?:'ve|ve)\s+)(?:already\s+)?(?:served|repaired|delivered|completed)\b|(?:our|the)\s+(?:shop|workshop|company|business|studio|team|service)\s+(?:currently\s+|already\s+)?(?:offers|provides|repairs|fixes|services|serves|performs)\b|(?:come|stop)\s+(?:by|in)\s+(?:today|now)\b|visit\s+our\s+(?:shop|workshop|studio)\s+(?:today|now)\b|(?:swiadczymy|świadczymy)\s+(?:juz\s+|już\s+)?uslugi\b|nasz\s+(?:warsztat|sklep)\s+(?:naprawia|oferuje|swiadczy|świadczy)\b|(?:naprawiamy|realizujemy|obsługujemy)\s+(?:juz\s+|już\s+)?(?:rowery|zlecenia|klientow|klientów)\b)/i},
 {code:'UNCONFIRMED_BOOKING',type:'booking',re:/\b(?:book\s+(?:now|today|your\s+(?:[a-z-]+\s+){0,4}(?:appointment|service|slot|visit|repair)(?:\s+(?:now|today))?|an?\s+(?:[a-z-]+\s+){0,4}(?:appointment|slot|service|repair|visit)(?:\s+(?:now|today))?)\b|(?:reserve|schedule)\s+(?:your\s+|an?\s+)?(?:[a-z-]+\s+){0,4}(?:appointment|slot|service|repair|visit)\s*(?:now|today)?\b|(?:we(?:'re| are)\s+(?:now\s+|currently\s+)?(?:accepting|taking)|now\s+(?:accepting|taking))\s+(?:new\s+)?(?:bookings|reservations|appointments)\b|(?:appointments|bookings|reservations)\s+(?:are\s+)?(?:now\s+)?available\b|booking\s+(?:is\s+)?(?:now\s+)?open\b|(?:zarezerwuj|rezerwuj|umow|umów)\s+(?:juz\s+|już\s+)?(?:termin|wizyte|wizytę|teraz)\b|przyjmujemy\s+(?:juz\s+|już\s+)?(?:rezerwacje|rezerwacje|zapisy|zlecenia)\b|wolne\s+terminy\s+(?:juz\s+|już\s+)?dostepne\b)/i},
 {code:'UNCONFIRMED_WORKSPACE',type:'workspace',re:/\b(?:our\s+(?:workshop|shop|studio|garage|premises)\s+(?:is\s+)?(?:already\s+|now\s+)?(?:ready|available|open|fully\s+equipped)\b|we\s+(?:already\s+)?(?:have|own|operate)\s+(?:a|our)\s+(?:workshop|shop|garage|premises)\b|(?:mamy|posiadamy)\s+(?:juz\s+|już\s+)?(?:otwarty\s+)?(?:lokal|warsztat|pomieszczenie)\b)/i},
 {code:'UNCONFIRMED_EQUIPMENT',type:'equipment',re:/\b(?:we\s+(?:already\s+)?have\s+(?:all\s+)?(?:the\s+)?(?:equipment|tools)\s+(?:ready|in\s+place|we\s+need)\b|(?:our|the)\s+(?:workshop|shop)\s+is\s+fully\s+equipped\b|we\s+are\s+fully\s+equipped\b|mamy\s+(?:juz\s+|już\s+)?caly\s+(?:potrzebny\s+)?sprzet\b)/i},
 {code:'UNCONFIRMED_OPENING_DATE',type:'openingDate',re:/\b(?:grand\s+opening\s+(?:on\s+)?(?:[a-z]+\s+\d{1,2}|\d{1,2}[\/. -]\d{1,2}[\/. -]\d{2,4})|we(?:'re| are)\s+opening\s+on\s+(?:[a-z]+\s+\d{1,2}|\d{1,2}[\/. -]\d{1,2}[\/. -]\d{2,4})|wielkie\s+otwarcie\s+(?:juz\s+)?\d{1,2}[\/. -]\d{1,2}[\/. -]\d{2,4})\b/i},
 {code:'UNCONFIRMED_RESULTS',type:'results',re:/\b(?:we(?:'ve| have)\s+(?:already\s+)?(?:served|completed|delivered)\s+(?:over\s+)?\d+\b|over\s+\d+\s+(?:happy\s+)?customers\b|(?:hundreds|thousands)\s+of\s+(?:satisfied|happy)\s+customers\b|(?:five|5)[- ]star\s+(?:customer\s+)?reviews\b|(?:setki|tysiace|tysiące)\s+zadowolonych\s+klientow\b)/i},
 {code:'UNCONFIRMED_PARTNERSHIP',type:'partnership',re:/\b(?:we\s+(?:are\s+)?(?:officially\s+)?partnered\s+with\b|(?:our|an?\s+official)\s+partner\s+is\b|in\s+(?:official\s+)?partnership\s+with\b|(?:wspolpracujemy|współpracujemy)\s+z\b|naszym\s+partnerem\s+jest\b)/i},
 {code:'UNSAFE_GUARANTEE',type:'guarantee',re:/\b(?:(?:100\s*%\s*(?:safe|safety|secure|bezpiecz\p{L}*)|zero[-\s]+risk|risk[-\s]+free|(?:completely|totally|absolutely)\s+(?:safe|secure)|no\s+risk\s+of\s+(?:damage|loss)|całkowite\s+bezpieczeństwo|guaranteed\s+(?:results|success|outcomes|profit|perfect\s+repair|safety))\b|(?:we|our\s+(?:service|repair))\s+guarantee(?:s)?\s+(?:results|success|100%|zero\s+risk)\b|(?:gwarantujemy|gwarantowany)\s+(?:wynik|rezultat|sukces|zysk|efekt|bezpieczeństwo)\b)/iu}
];
const fields={slots:['headline','script','caption','cta','topic','visual'],campaigns:['headline','copy','creative']};
// A legacy preliminary label from earlier versions does not turn a false
// statement into a verified fact or a safe ready-to-publish advertisement.
const removeLegacyPrefix=s=>String(s).replace(/^\s*\[(?:Conditional draft[^\]]*|Treść warunkowa[^\]]*)\]\s*/i,'');
const negatedPhrase=/\b(?:do\s+not|don'?t|never|avoid|should\s+not|cannot|can'?t|not|nie|nigdy|unikaj)\b/i;
const futureScope=/\b(?:we\s+(?:plan|intend|hope)\s+to|we\s+will|will\s+be|once\s+(?:we\s+)?(?:open|launch|confirm|are\s+ready)|after\s+(?:our\s+)?(?:opening|launch|confirmation)|when\s+(?:we\s+)?(?:open|launch)|proposed|potential|we\s+are\s+planning|planujemy|dopiero\s+po|po\s+otwarciu|po\s+potwierdzeniu|gdy\s+(?:otworzymy|uruchomimy))\b/i;
function matchIsNegated(text,index){
 const prior=text.slice(Math.max(0,index-75),index);
 // Inspect only the clause nearest the assertion, not an unrelated opening note.
 const clause=prior.split(/[.!?;\n]/).at(-1)||'';
 return negatedPhrase.test(clause)&&/(?:\b(?:say|claim|state|promise|advertise|publish|announce|suggest|we|you|to)\b|\b(?:pisz|mow|oglasz|reklamuj)\b)/i.test(clause);
}
function matchIsClearlyFuture(text,index){
 const prior=text.slice(Math.max(0,index-90),index).split(/[.!?;\n]/).at(-1)||'';
 // A conditional note at the START of a legacy message does not count.
 return futureScope.test(prior)&&!/(?:\b(?:but|however|yet|ale|jednak)\b)/i.test(prior);
}
function literalClaimFound(text,rule){
 const source=removeLegacyPrefix(text);
 // The first mention may be a negated example, followed by an actual claim.
 // Inspect EVERY occurrence rather than incorrectly approving that field.
 const matches=new RegExp(rule.re.source,rule.re.flags.includes('g')?rule.re.flags:rule.re.flags+'g');
 for(const match of source.matchAll(matches)){
  if(matchIsNegated(source,match.index)||matchIsClearlyFuture(source,match.index))continue;
  return compact(match[0],110);
 }
 return null;
}
export function auditMarketingPrejudge(report,context){
 if(!report||typeof report!=='object')throw Error('Missing marketing report for pre-judge validation.');
 const readiness=marketingReadiness(context),issues=[];
 for(const [section,keys] of Object.entries(fields)){
  const rows=report[section];if(!Array.isArray(rows))continue;
  rows.forEach((row,i)=>{
   for(const field of keys){
    const path=`${section}.${i}.${field}`,text=marketingPathValue(report,path);
    if(typeof text!=='string')continue;
    for(const rule of claimPatterns){
     if(rule.type==='operating'&&readiness.operatingConfirmed)continue;
     if(rule.type==='booking'&&readiness.bookingsConfirmed)continue;
     if(rule.type==='workspace'&&readiness.workspaceConfirmed)continue;
     if(rule.type==='equipment'&&readiness.equipmentConfirmed)continue;
     if(rule.type==='openingDate'&&readiness.openingDateConfirmed)continue;
     const phrase=literalClaimFound(text,rule);
     if(!phrase)continue;
     issues.push({code:rule.code,path,issue:`Pre-Judge: unconfirmed ${rule.type} claim '${phrase}'. Rewrite this exact field to present a truthful PRE-LAUNCH educational or future/conditional offer; REMOVE the current-operation/booking promise rather than merely adding a disclaimer. Keep the existing valid details and text length.`,evidence:rule.type==='operating'?'No customer confirmation that the business is already operating.':rule.type==='booking'?'No confirmed live booking capacity and operational readiness.':rule.type==='workspace'?'Ownership or access to a workspace is not confirmed by the customer.':rule.type==='equipment'?'Availability of all required tools is not confirmed by the customer.':rule.type==='openingDate'?'No customer-confirmed opening date.':'No customer-confirmed evidence for this advertising claim.'});
    }
   }
  });
 }
 return {readiness,findings:mergeMarketingCorrections(issues)};
}
export function assertMarketingPrejudgeClear(report,context){
 const result=auditMarketingPrejudge(report,context);
 if(result.findings.length){
  const first=result.findings[0];
  throw Error(`Pre-Judge rejected uncorrected marketing claims (${result.findings.length} fields). First: ${first.path} (${first.code||'unconfirmed_claim'}). Not approved.`);
 }
 return result;
}
