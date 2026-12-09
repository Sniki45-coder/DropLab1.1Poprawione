import {auditStageSemantics,repairOptimizationNarrative} from './semantic_guards.mjs';
import './financial_contract.js';
import {currencyMismatches} from './currency_policy.mjs';
import {enforceRealityFinance} from './finance_semantics.mjs';
import {auditHardConstraints} from './constraints_policy.mjs';
import {auditFinalQuality,auditFundingComparisonBasis} from './final_quality.mjs';
import {auditGuideFunding} from './burlington_audit.mjs';
import './offer_integrity.js';
/** DROP LAB v5.11 – server-side provenance ledger and conservative consistency checks.
 * Rebuilt from the saved project on every request. It is not a second database.
 * Model output is never promoted into a user's confirmed decision.
 */
const str=(v,max=650)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const fold=v=>str(v,5000).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const amount=v=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:null;};
const UNKNOWN=/^(?:do ustalenia|nie wiem|brak danych|nieokreslon[eya]?|nieustalon[eya]?|unknown|n\/a|brak decyzji|jeszcze nie wiem)$/i;
const APPROVED=/^(?:confirmed|confirmed_by_user|zatwierdzon[eya]?|potwierdzon[eya]?|approved|wybrano)$/i;
const PROVISIONAL=/^(?:do ustalenia|unconfirmed|unknown|inferred|proposed|draft|hypothesis)$/i;
function asAnswers(context){
 const result=[];
 const source=context?.project?.answers;
 const texts=context?.project?.questionTexts||{};
 if(source && !Array.isArray(source) && typeof source==='object')for(const [id,row] of Object.entries(source).slice(0,100)){
  const value=typeof row==='object'?row?.value:row;
  result.push({id:str(id,90),question:str(texts[id]||id,180),value:str(value),status:str(row?.informationStatus||'confirmed',40)});
 }
 const direct=context?.answers;
 if(Array.isArray(direct))for(const a of direct.slice(0,100))result.push({id:str(a?.id||a?.question,90),question:str(a?.question||a?.id,180),value:str(a?.value??a?.answer),status:str(a?.status||a?.informationStatus||'confirmed',40)});
 if(context?.idea && typeof context.idea==='object')for(const [id,value] of Object.entries(context.idea)){
  if(typeof value==='string')result.push({id:'idea_'+id,question:id,value:str(value),status:'confirmed'});
 }
 return result.filter(a=>a.value&&!UNKNOWN.test(a.value)&&!PROVISIONAL.test(a.status) && (APPROVED.test(a.status)||!a.status));
}
function classifyAnswer(a){
 const q=fold(a.id+' '+a.question),v=fold(a.value);
 if(/(?:lojaln|gratis|darmow.*chleb|nagrod.*zakup)/.test(q+' '+v))return 'loyalty';
 if(/(?:barwieni|barwnik|kolorow|naturaln.*syntetycz|sztuczn.*naturaln)/.test(q+' '+v))return 'production_method';
 if(/(?:zespol|personel|zatrudn|samodziel|pracowni|team_plan|who.*work)/.test(q))return 'team';
 if(/(?:cena|price|koszyk|zakup.*sredni)/.test(q))return 'price';
 if(/(?:budzet|budżet|starting_budget)/.test(q))return 'budget';
 if(/(?:physical_location|localizacj|adres)/.test(q))return 'location';
 if(/(?:existing_resources|zasob|sprzet|wyposazeni)/.test(q))return 'resources';
 return 'client_answer';
}
function loyaltyNumber(s){
 const t=fold(s);const nums=[...t.matchAll(/\b(?:co|kazdy|kazdego|po)\s+(\d{1,2})\s*(?:\.|-|go|ty|tego)?\s*(?:chleb|bochen|zakup|wypiek|pieczyw)|\b(\d{1,2})\s*(?:\.|-|go|ty|tego)?\s*(?:chleb|bochen|zakup|wypiek|pieczyw)/g)].map(m=>Number(m[1]||m[2]));
 if(/\bdziesiaty\b/.test(t))nums.push(10);
 if(/\bszosty\b/.test(t))nums.push(6);
 const sane=nums.find(n=>n>=2&&n<=50);return sane||null;
}
export function buildFactLedger(context){
 const decisions=[],seen=new Set();
 const record=(key,value,source,kind='confirmed')=>{
  const v=str(value);if(!v||UNKNOWN.test(v))return;
  const id=key+'|'+v;if(seen.has(id))return;seen.add(id);
  decisions.push({key,value:v,source:str(source,160),kind});
 };
 for(const a of asAnswers(context))record(classifyAnswer(a),a.value,'client:'+a.id);
 const isFull=!!context?.project?.answers;
 if(context?.market?.region&&!UNKNOWN.test(str(context.market.region))&&str(context.market.region)!=='nieustalony')record('location',context.market.region,'market.region');
 const business=context?.model||context?.businessModel||{};
 if(business?.team && !/unknown|nieustalony/i.test(str(business.team)))record('team',business.team,'approved_business_model.team');
 if(business?.budget)record('budget',business.budget,'approved_business_model.budget','accepted_plan');
 if(business?.assets)record('resources',business.assets,'approved_business_model.assets');
 if(context?.product?.name)record('product_name',context.product.name,'approved_product.name');
 if(context?.offer?.name)record('product_name',context.offer.name,'approved_offer.name');
 if(context?.brand?.name)record('brand_name',context.brand.name,'approved_brand.name');
 const f=context?.finance||{},base=f.base||f;
 const unit=str(base.unit,75),price=amount(base.price);
 const estimates=[];
 if(unit&&price)estimates.push({key:'sale_unit_price',value:price,unit,source:'finance.base',kind:'model_estimate_not_verified'});
 if(!isFull && context?.idea?.team)record('team',context.idea.team,'client:idea.team');
 const confirmedSolo=decisions.some(d=>d.key==='team'&&/(?:^solo$|samodzieln|jednoosobow|bez pracownik|w pojedynk)/.test(fold(d.value)));
 const mixedColor=decisions.some(d=>d.key==='production_method'&&/(?:mieszan|naturaln.*(?:sztuczn|syntetycz)|(?:sztuczn|syntetycz).*naturaln)/.test(fold(d.value)));
 const loyalty=decisions.filter(d=>d.key==='loyalty').map(d=>loyaltyNumber(d.value)).find(Boolean)||null;
 const locationConfirmed=decisions.some(d=>d.key==='location' && /(?:ul\.|ulic[ay]|alej[ae]|adres|\d+\s*\/\s*\d+)/i.test(d.value));
 return {version:1,decisions:decisions.slice(0,55),estimates,guard:{confirmedSolo,mixedColor,loyalty,locationConfirmed}};
}
/** Provides explicit provenance to AI; never changes report JSON schema. */
export function withFactLedger(context){
 if(!context||typeof context!=='object'||Array.isArray(context))return context;
 const {__dlFacts:ignored,...clean}=context;
 return {...clean,__dlFacts:buildFactLedger(clean),__dlRules:'POTWIERDZONE decyzje klienta mają pierwszeństwo. Hipotezy AI i szacunki finansowe NIE są potwierdzonymi faktami. Rozróżnij cenę koszyka od ceny sztuki. Nie wymyślaj adresu, pracownika ani warunków programu lojalnościowego. Zmiany proponuj wyłącznie warunkowo.'};
}
const textFields=(v,p='',max=600)=>{
 const result=[];
 function walk(x,path,depth){if(result.length>=max||depth>8)return;
  if(typeof x==='string'){result.push({path,text:x});return;}
  if(Array.isArray(x)){x.forEach((y,i)=>walk(y,`${path}[${i}]`,depth+1));return;}
  if(x&&typeof x==='object')for(const [k,y] of Object.entries(x)){
   if(['sources','review','url','generatedAt','mode','palette','brandName'].includes(k))continue;
   walk(y,path?`${path}.${k}`:k,depth+1);
  }
 }
 walk(v,p,0);return result;
};
const futureOrOptional=t=>/(?:opcjonaln|rozwa[zż]|w przysz[lł]o[sś]ci|w kolejnym etapie|po zatrudnieniu|je[sś]li zatrudn|gdy zatrudn|ewentualn|mo[zż]na zatrudn|warto zatrudn|po potwierdzeniu|po akceptacji|po zgodzie|po wyborze|je[sś]li klient|je[sś]li wła[sś]ciciel|propozycj|testuj|przetestow|mo[zż]na|porownaj|sprawd[zź]|weryfikuj|pilotaz|pilota[zż])/.test(fold(t));
function parsePLN(value){
 if(typeof value==='number')return Number.isFinite(value)&&value>=0?value:null;
 const source=str(value,300); const match=source.match(/(\d[\d\s\u00a0]*(?:[,.]\d{1,2})?)\s*(?:zł|pln)?/i);
 if(!match)return null;const n=Number(match[1].replace(/[\s\u00a0]/g,'').replace(',','.'));
 return Number.isFinite(n)&&n>=0?n:null;
}
function startBudget(context){
 const explicit=context?.businessModel?.budget??context?.model?.budget??context?.idea?.budget;
 const budget=parsePLN(explicit);
 const startup=context?.finance?.startup??context?.finance?.base?.startup;
 const costs=Array.isArray(startup)&&startup.length?startup.reduce((n,x)=>n+(Array.isArray(x)?Number(x[1]):Number(x?.amount)||0),0):null;
 return {budget,costs:Number.isFinite(costs)?costs:null};
}
/** Changes only demonstrably false classifications; does not assert that a business is solvent. */
export function correctRealityClassification(report,context){
 if(!Array.isArray(report?.findings))return report;
 const currency=context?.finance?.currency||'PLN';
 const {budget:legacyBudget,costs}=startBudget(context);
 const budget=Number.isFinite(context?.finance?.budgetAmount)?context.finance.budgetAmount:null;
 const funding=(context?.finance?.scenarios?.pessimistic?.minimumCapital??null);
 const reserve=Math.max(0,Number(context?.finance?.cashReserve)||0);
 const safeFunds=Number.isFinite(budget)&&Number.isFinite(funding)&&funding+reserve<=budget;
 let changed=false;
 const findings=report.findings.map(item=>{
  const issue=fold(item.issue),evidence=fold(item.evidence);
  if(safeFunds&&costs!==null&&costs<=budget&&
    /(?:brakuj|niedobor|deficyt|przekracza.*budzet|brak.*srodk|luka finansow)/.test(issue)&&
    /(?:start|uruchom|otwar|inwestycj|budzet)/.test(issue+' '+evidence)){
    changed=true;
    return {...item,issue:'Niewielka rezerwa po pokryciu kosztów uruchomienia',
      evidence:`Budżet startowy: ${budget} ${currency}; planowane wydatki początkowe: ${costs} ${currency}; oszacowany minimalny kapitał w scenariuszu ostrożnym: ${funding} ${currency}; rezerwa: ${reserve} ${currency}. Dodatkowe wydatki i płynność wymagają sprawdzenia.`,
      action:'Zweryfikuj pełne koszty startu i utrzymania oraz potrzebną rezerwę operacyjną przed wydatkami.'};
  }
  if(/sprzeczn|konflikt|niespojn|rozbiezn/.test(issue)&&
      /lokal|nieruchom|pomieszczen/.test(issue+' '+evidence)&&
      /adres|ulic|lokalizacj/.test(issue+' '+evidence)&&
      !/(?:dwa rozne|dwie rozne|rozne miasta|inny adres|sprzeczne adresy)/.test(issue+' '+evidence)){
   changed=true;
   return {...item,issue:'Dokładny adres posiadanego lokalu wymaga potwierdzenia',
    evidence:'Klient deklaruje dostęp do lokalu, ale jego dokładny adres nie został potwierdzony. Sam brak adresu nie jest sprzecznością.',
    action:'Ustal adres i zweryfikuj warunki użytkowania lokalu, opłaty oraz wymogi właściwe dla działalności.'};
  }
  // Ujemny wynik w fazie rozruchu jest prognozowanym ryzykiem,
  // a nie sam w sobie sprzeczną informacją. Potwierdzonych obietnic
  // rentowności nie koryguj automatycznie.
  const combined=issue+' '+evidence;
  if(/sprzeczn|konflikt|niespojn|rozbiezn/.test(issue)&&
     /strat|deficyt operacyj|ujemn.*wynik|ujemn.*saldo|minusow.*wynik/.test(combined)&&
     !/deklaracj|obiecan|potwierdzon.*zysk|sprzeczne prognoz|dwie wersje/.test(combined)){
    changed=true;
    return {...item,issue:'Ryzyko strat operacyjnych w fazie rozruchu',
      evidence:item.evidence,action:item.action};
  }
  return item;
 });
 return changed?{...report,findings}:report;
}
/** Internal check: a stage-10 suggestion must not become an obligatory stage-11 action. */
function unapprovedAdoption(report,context){
 const levers=context?.optimization?.levers;
 if(!Array.isArray(levers)||!levers.length)return [];
 const special=/komis|instagram|przelew|recykl|odzysk|subskrypc|leasing|dropship|abonamen/;
 const action=/^(?:wdro[zż]|uruchom|zast[aą]p|przejd[zź]|zawrzyj|podpisz|wprowad[zź]|kup|zakup|sprzedawaj|rozpocznij|ustaw|skonfiguruj|zorganizuj)/;
 const issues=[];
 for(const [i,step] of (report?.steps||[]).entries()){
  const title=fold(step.title),how=fold(step.how),whole=title+' '+how;
  if(futureOrOptional(whole)||!action.test(title))continue;
  for(const lever of levers){
   const change=fold(lever?.change||'');
   const markers=[...new Set(change.split(/[^a-z0-9]+/).filter(t=>t.length>=6&&special.test(t)).map(t=>t.slice(0,6)))];
   if(markers.some(k=>whole.includes(k)&&(k!=='instag'||/sprzed|zamowi|transakcj|kanal sprzedazy|przyjmow.*platnosc/.test(whole)))){
    issues.push({code:'unapproved_optimization',path:`steps[${i}]`,message:'Instrukcja narzuca zmianę proponowaną w etapie 10 bez potwierdzenia klienta.'});break;
   }
  }
 }
 return issues;
}
/** Hard errors are deliberately narrow. Suggestions are never a contradiction on their own. */
export function auditStageIntegrity(stage,report,context){
 const facts=buildFactLedger(context);
 const evidence=[];
 const rows=textFields(report);
 const {confirmedSolo,mixedColor,loyalty,locationConfirmed}=facts.guard;
 if(stage==='guide')evidence.push(...unapprovedAdoption(report,context));
 const estimate=facts.estimates.find(x=>x.key==='sale_unit_price');
 for(const row of rows){
  const t=fold(row.text);
  if(!t)continue;
  if(['marketing','launch','guide','brand','model','product'].includes(stage)&&!locationConfirmed){
   if(/\bul\.?\s+[a-ząćęłńóśźż][\wąćęłńóśźż-]*(?:\s+[a-ząćęłńóśźż][\wąćęłńóśźż-]*){0,3}\s+\d{1,4}\b/i.test(row.text)&& !/przyklad|fikcyjn|hipotetyczn/.test(t))
    evidence.push({code:'invented_address',path:row.path,message:'Podano konkretny adres lokalu, którego klient nie potwierdził.'});
  }
  if(loyalty && ['marketing','launch','guide','product','brand'].includes(stage)&& /(?:gratis|darmow|lojaln|co \d+|szost|dziesiat)/.test(t)){
   const n=loyaltyNumber(row.text);
   if(n && n!==loyalty) evidence.push({code:'loyalty_mismatch',path:row.path,message:`Reguła programu lojalnościowego: potwierdzono ${loyalty}, odpowiedź sugeruje ${n}.`});
  }
  if(mixedColor && ['marketing','launch','guide','brand','product'].includes(stage) && !futureOrOptional(row.text) && /(?:wylacznie|tylko|100%|bez sztuczn).{0,20}naturaln|(?:naturaln).{0,20}(?:wylacznie|jedynie)/.test(t))
   evidence.push({code:'coloring_method_mismatch',path:row.path,message:'Klient deklaruje mieszaną metodę barwienia; wynik twierdzi, że stosuje wyłącznie naturalną.'});
  if(confirmedSolo && ['marketing','launch','guide','product'].includes(stage) && !futureOrOptional(row.text) && /(?:zatrudniony|nasz|obecny|gotowy|posiadamy)\s+(?:pracownik|piekarz|zespol)|pracownik\s+(?:bedzie|obsluguje|przygotuje|prowadzi|odpowiada)/.test(t))
   evidence.push({code:'unapproved_employee',path:row.path,message:'Niepotwierdzony pracownik został przedstawiony jako aktualny zasób.'});
  if(estimate && ['launch','guide','reality'].includes(stage) && /koszyk|zamowieni/.test(fold(estimate.unit))){
   const price=String(estimate.value).replace('.',String.raw`[,.]`);
   const regexp=new RegExp(String.raw`\b${price}\s*(?:z[lł]|pln)\s*(?:za|/|na)\s*(?:pojedyncz\w*\s*)?(?:chleb|bochenek|sztuk[eaę]|wypiek)\b`,'i');
   if(regexp.test(t)&&!futureOrOptional(row.text))evidence.push({code:'unit_mismatch',path:row.path,message:'Kwota za średni koszyk została przedstawiona jako cena pojedynczego produktu.'});
  }
 }
 return {ok:evidence.length===0,issues:evidence,checkedFields:rows.length};
}
/** Stage 09–11 use the SAME deterministic capacity result as the calculator.
 * Do not allow the judge to approve invented higher monthly service limits. */
export function auditStageCapacityLimitClaims(stage,report,context){
 if(!['reality','optimization','guide'].includes(stage)||!report)return [];
 const finance=context?.finance||{},capacity=finance.confirmedCapacity||{};
 const weekly=Number(capacity.minutesPerWeek),duration=Number(finance.serviceMinutes);
 if(!(weekly>0&&duration>0)||Array.isArray(finance.streams)&&finance.streams.length>1)return [];
 const maximum=Math.floor(weekly/duration)*4;
 const failures=[];
 const walk=(value,path='',depth=0)=>{
  if(depth>6||failures.length>=12)return;
  if(typeof value==='string'){
   const re=/\b(\d{1,5})\s*(?:books?|jobs?|repairs?|units?|services?|orders?)\s*(?:per\s+month|\/\s*month|monthly)\b/gi;
   for(const match of value.matchAll(re)){
    const n=Number(match[1]);const before=value.slice(Math.max(0,match.index-90),match.index);
    if(n>maximum&&/(?:\b(?:cap|limit|maximum|at most|up to|no more than|capacity|can handle|do not exceed)\b)/i.test(before))
     failures.push({code:'B_POSTJUDGE_CAPACITY_LIMIT_MISMATCH',path,message:`The proposed ${n} jobs/month limit exceeds the verified ${maximum} jobs in four weeks (${weekly} repair minutes per week, ${duration} minutes per job). Recalculate instead of giving this task to the customer.`});
   }
  }else if(Array.isArray(value))value.forEach((v,i)=>walk(v,path+'.'+i,depth+1));
  else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))walk(v,path?path+'.'+k:k,depth+1);
 };
 walk(report);return failures;
}
export function enforceStageIntegrity(stage,report,context,{repairOptimization=false}={}){
 // Stage 04 candidate scopes and subsequent manual edits must honour all
 // customer-confirmed exclusions, not just description and pricing fields.
 if(stage==='product'){
  const variants=report?.variants&&typeof report.variants==='object'?Object.values(report.variants):[report];
  const productIssues=variants.flatMap(d=>globalThis.DLOfferIntegrity.auditProductDraft(d,context));
  if(productIssues.length)throw Error('OFFER_DEPENDENT_FIELDS_CONFLICT: '+productIssues[0].code+' '+productIssues[0].path);
 }
 if(stage==='guide'){
  const funding=auditGuideFunding(report,context);
  if(funding.length)throw Error('EXECUTION_GUIDE_FUNDING_GAP: '+funding[0].message);
 }
 if(stage==='finance'&&report?.base)report={...report,base:globalThis.DLFinancialContract.lockReserve(report.base,context)};
 const reserveIssues=globalThis.DLFinancialContract.auditReserveActions(report,context,stage);
 if(reserveIssues.length)throw Error('Judge Engine protected reserve: '+reserveIssues[0].message+' ('+reserveIssues[0].path+')');
 const semantic=auditStageSemantics(stage,report,context);
 const repairable=stage==='optimization'&&repairOptimization&&semantic.some(x=>x.code==='OPTIMIZATION_UNCALCULATED_RETURN');
 const blocking=repairable?semantic.filter(x=>x.code!=='OPTIMIZATION_UNCALCULATED_RETURN'):semantic;
 if(blocking.length)throw Error(`Judge Engine semantic gate (${blocking[0].code}, ${blocking[0].path}): ${blocking[0].message}`);
 const projectCurrency=context?.currency||context?.finance?.currency||null;
 if(projectCurrency){const mismatch=currencyMismatches(report,projectCurrency);if(mismatch.length)throw Error('B016: AI output contains '+mismatch[0].currency+' in a '+projectCurrency+' project ('+mismatch[0].path+').');}
 if(['reality','optimization'].includes(stage)&&context?.finance?.financialGuard){
  const funding=auditFundingComparisonBasis({financialPlanning:{plan:{financialGuard:context.finance.financialGuard}},deepStages:{[stage]:{report}}});
  if(funding.length)throw Error('FINANCING_BASIS_DOUBLE_COUNT: '+funding[0].message);
 }
 const capacityClaims=auditStageCapacityLimitClaims(stage,report,context);
 if(capacityClaims.length)throw Error('POSTJUDGE_CAPACITY_CONFLICT: '+capacityClaims[0].message);
 if(stage==='reality')enforceRealityFinance(report,context);
 if(['optimization','guide'].includes(stage)&&context?.reality)enforceRealityFinance(context.reality,context);
 const result=auditStageIntegrity(stage,report,context);
 const hard=auditHardConstraints(report,context?.__dlHardConstraints);
 if(hard.length)throw Error(`Client hard constraint: ${hard[0].message}`);
 if(!result.ok){const e=result.issues[0];throw Error(`Kontrola spójności (${e.code}, ${e.path}): ${e.message}`);}
 if(repairable){
  console.info('[DROP LAB optimization] Uncalculated financial outcomes converted to conditional narrative.');
  return enforceStageIntegrity(stage,repairOptimizationNarrative(report,context),context);
 }
 return report;
}
/** Cross-stage checks are scoped to committed launch scale, not examples, ranges or future pilots. */
const MACHINE_NOUN=String.raw`(?:kwiatomat(?:y|ow|\u00f3w)?|automat(?:y|ow|\u00f3w)?\s+(?:do\s+)?(?:sprzeda[z\u017c]y\s+)?kwiat\w*)`;
const NUMBER_WORDS={jeden:1,jedna:1,jedno:1,dwa:2,dwie:2,trzy:3,cztery:4,piec:5,szesc:6,siedem:7,osiem:8,dziewiec:9,dziesiec:10};
function machineCountClaims(value,source){
 const out=[]; const rows=textFields(value,'',240);
 const token=String.raw`(\d{1,2}|jeden|jedna|jedno|dwa|dwie|trzy|cztery|pi[eę]c|sz[eś]sc|siedem|osiem|dziewi[eę]c|dziesi[eę]c)`;
 const re=new RegExp(String.raw`\b${token}\s+${MACHINE_NOUN}\b`,'giu');
 for(const row of rows){
  const t=fold(row.text);
  for(const match of t.matchAll(re)){
   const word=fold(match[1]);const count=/^\d+$/.test(word)?Number(word):NUMBER_WORDS[word];
   if(!count||count>50)continue;
   const before=t.slice(Math.max(0,match.index-65),match.index);
   const after=t.slice(match.index+match[0].length,match.index+match[0].length+65);
   // This is a conservative detector: uncertain counts are handled by AI, not asserted as contradictions.
   if(/(?:od|do|miedzy|zakres|wide[lł]ki)\s*\d{1,2}\s*[-–]\s*$/.test(before) || /\s*[-–]\s*\d{1,2}/.test(after.slice(0,14)))continue;
   if(/(?:pilot|test|prototyp|poczatk|na probe|opcjonal|wariant|scenariusz|alternatyw|docelow|planowan.*rozbudow|kolejn.*etap|przyszlosc|mozliw|warunkow|rozszerzen|potencjal)/.test(before+' '+after))continue;
   out.push({count,source,path:row.path,excerpt:str(row.text,200)});
  }
 }
 return out;
}
function businessCountClaims(model){
 // Only the approved business model supplies the anchor for comparisons.
 if(!model?.approved)return [];
 const section=model.sections||{};
 return machineCountClaims({operations:section.operations,resources:section.resources,costs:section.costs,channels:section.channels,assumptions:model.assumptions},'businessModel');
}
export function auditCrossStageScale(snapshot){
 const business=businessCountClaims(snapshot?.businessModel);
 if(!business.length)return {issues:[],counts:{business:[],product:[],finance:[]}};
 const product=snapshot?.productDevelopment;
 const productClaims=product?.approved?machineCountClaims(product.draft,'productDevelopment'):[];
 const f=snapshot?.financialPlanning;
 const financialClaims=f?.plan?machineCountClaims({summary:f.plan.summary,base:f.plan.base,assumptions:f.plan.assumptions,operations:f.plan.operations,investment:f.plan.investment},'financialPlanning'):[];
 const unique=rows=>[...new Set(rows.map(x=>x.count))];
 const anchor=unique(business),issues=[];
 if(anchor.length===1){
  for(const [stage,claims] of [['productDevelopment',productClaims],['financialPlanning',financialClaims]]){
   for(const claim of claims){if(claim.count!==anchor[0])issues.push({code:'launch_scale_mismatch',severity:'blocking',stage,path:claim.path,expected:anchor[0],found:claim.count,message:`Zatwierdzony model biznesowy zakłada ${anchor[0]} urządzeń, a ${stage} opisuje ${claim.count}.`,evidence:claim.excerpt});}
  }
 }
 return {issues,counts:{business:unique(business),product:unique(productClaims),finance:unique(financialClaims)}};
}
/** Final project audit never mutates the saved stages. */
export function auditCompletedProject(snapshot){
 const ctx={project:snapshot,market:snapshot?.marketIntelligence,model:snapshot?.businessModel,product:snapshot?.productDevelopment?.draft?{name:snapshot.productDevelopment.draft.name}:null,brand:{name:snapshot?.brandDevelopment?.name},finance:snapshot?.financialPlanning?.plan,optimization:snapshot?.deepStages?.optimization?.report};
 const sections=[['marketing',snapshot?.marketingStrategy?.plan],['launch',snapshot?.businessLaunch?.plan],['reality',snapshot?.deepStages?.reality?.report],['optimization',snapshot?.deepStages?.optimization?.report],['guide',snapshot?.deepStages?.guide?.report]];
 const stages=[];
 for(const [stage,report] of sections){if(!report)continue;const r=auditStageIntegrity(stage,report,ctx);stages.push({stage,issues:r.issues});}
 const scale=auditCrossStageScale(snapshot);
 const final=auditFinalQuality(snapshot);
 return {checkedStages:stages.length,issues:[...stages.flatMap(s=>s.issues.map(x=>({...x,stage:s.stage}))),...scale.issues,...final.issues],scale:scale.counts,financeQuality:{blocking:final.blocking,warnings:final.warnings},guardSource:'stored_project',doesNotModifyResults:true};
}
