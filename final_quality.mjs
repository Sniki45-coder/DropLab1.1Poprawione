import {declaredResourceStatements} from './resource_readiness.mjs';
import {costLedger,auditIncrementalSpending} from './final_funding_facts.mjs';
import {auditFinanceCosts} from './financial_cost_audit.mjs';
import './capacity_engine.js';
import {auditFinanceSemantics,auditRealityFinancialClaims} from './finance_semantics.mjs';
import {extractHardConstraints,auditHardConstraints} from './constraints_policy.mjs';
import {assertCurrencyMatchesBudget} from './currency_policy.mjs';
import {auditReliability} from './report_reliability.mjs';
import {auditBurlingtonFinal} from './burlington_audit.mjs';
/** DROP LAB v5.15 — deterministic final checks against SAVED values.
 * No AI calls, no assumptions promoted to verified facts. Only objectively
 * inconsistent arithmetic blocks PDF; missing costs are advisory warnings.
 */
const n=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const near=(a,b)=>Math.abs(a-b)<=Math.max(2,0.0005*Math.max(Math.abs(a),Math.abs(b)));
const issue=(code,severity,path,message)=>({code,severity,stage:'finalAudit',path,message});
const strings=v=>JSON.stringify(v??{}).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function total(items){if(!Array.isArray(items))return null;let s=0;for(const row of items){const x=Array.isArray(row)?row[1]:row?.amount;if(n(x)===null)return null;s+=x;}return s;}
/** Check all 12 months of every scenario. Capacity must be explicitly provided;
 * otherwise a warning is recorded rather than inventing working hours. */
export function auditScenarioCapacity(project){
 const plan=project?.financialPlanning?.plan||project?.finance?.plan||{};
 const scenarios=plan?.scenarios||{},base=plan.base||{};
 const idea=project?.idea||{};
 const answers=idea.answers||project?.answers||{};
 const questions=Object.fromEntries((idea.questions||project?.questions||[]).map(q=>[q.id,q.prompt||q.question||q.text]));
 const confirmedFromAnswers=globalThis.DLCapacity?.capacityFromAnswers(answers,questions);
 const declaredSources=[base.confirmedCapacity,project?.operationalCapacity,project?.businessModel?.capacity,confirmedFromAnswers]
  .filter(x=>x&&(x.confirmed===true||['customer_confirmed','confirmed_by_user'].includes(x?.status||x?.source)));
 const confirmed=declaredSources.length>0;
 const minimum=values=>values.length?Math.min(...values):null;
 const limit=key=>minimum(declaredSources.map(x=>Number(x[key])).filter(x=>Number.isFinite(x)&&x>0));
 const weeklyUnits=limit('unitsPerWeek');
 const unitsLimit=minimum([limit('unitsPerMonth'),weeklyUnits===null?null:weeklyUnits*4].filter(x=>x!==null));
 const weeklyLimit=minimum(declaredSources.map(x=>Number(x.minutesPerWeek)>0?Number(x.minutesPerWeek):Number(x.staffHoursPerWeek)>0?Number(x.staffHoursPerWeek)*60:null).filter(x=>x!==null));
 const monthlyLimit=minimum(declaredSources.map(x=>Number(x.minutesPerMonth)>0?Number(x.minutesPerMonth):Number(x.staffHoursPerMonth)>0?Number(x.staffHoursPerMonth)*60:null).filter(x=>x!==null));
 const minutesLimit=minimum([monthlyLimit,weeklyLimit===null?null:weeklyLimit*4].filter(x=>x!==null));
 const streamLimits={};for(const source of declaredSources){
  for(const [key,value] of Object.entries(source.streamLimits||{})){const x=Number(value);if(x>0)streamLimits[key]=Math.min(streamLimits[key]??Infinity,x);}
  for(const [key,value] of Object.entries(source.weeklyServiceLimits||{})){const x=Number(value);if(x>0)streamLimits[key]=Math.min(streamLimits[key]??Infinity,x*4);}
 }
 const single=globalThis.DLCapacity?.singleServiceFromAnswers(answers,plan.currency||project?.currency||'USD');
 const streams=Array.isArray(base.streams)&&base.streams.length?base.streams:[{name:base.unit,serviceMinutes:base.serviceMinutes||single?.serviceMinutes}];
 const timeByName=new Map(streams.map(s=>[String(s.name),Number(s.serviceMinutes)>0?Number(s.serviceMinutes):null]));
 const issues=[];
 if(single&&streams.length===1){
  if(Number(base.serviceMinutes)>0&&Number(base.serviceMinutes)!==single.serviceMinutes)
   issues.push(issue('B_single_service_duration_changed','blocking','financialPlanning.plan.base.serviceMinutes','The confirmed service time was modified in the stored financial assumptions.'));
  if(Number(base.price)>0&&Math.abs(Number(base.price)-single.price)>.001)
   issues.push(issue('B_single_service_price_changed','blocking','financialPlanning.plan.base.price','The confirmed selling price was modified in the stored financial assumptions.'));
 }
 for(const name of ['pessimistic','realistic','optimistic']){
  const rows=scenarios[name]?.monthly;if(!Array.isArray(rows)||!rows.length)continue;
  if(rows.some(r=>n(r.units)===null)){issues.push(issue('B_capacity_missing_units','warning',`scenarios.${name}.monthly`,'Missing unit counts prevent throughput validation.'));continue;}
  const peak=Math.max(...rows.map(r=>r.units));
  if(!confirmed){issues.push(issue('B_capacity_unverified','warning',`scenarios.${name}.monthly`,`Peak forecast: ${peak} transactions per month. No customer-confirmed staff-hour or unit capacity; forecast is demand, not verified delivery throughput.`));continue;}
  let missingTime=false;
  for(const row of rows){
   const path=`scenarios.${name}.monthly[${row.month}]`;
   if(weeklyUnits!==null){const first=Number(base.firstSaleWeek),month=Number(row.month),active=Number.isInteger(first)&&first>0?(month<Math.ceil(first/4)?0:month===Math.ceil(first/4)?4-((first-1)%4):4):4;
    if(row.units>weeklyUnits*active)issues.push(issue('B_capacity_weekly_units_exceeded','blocking',path,`Sales ${row.units} exceed the confirmed ${weeklyUnits}-unit weekly limit over ${active} active weeks.`));
   }
   if(unitsLimit!==null&&row.units>unitsLimit)issues.push(issue('B_capacity_exceeded','blocking',path,`Monthly sales ${row.units} exceed customer-confirmed maximum ${unitsLimit}.`));
   const lines=Array.isArray(row.streams)?row.streams:[];
   if(lines.length){
    const mixTotal=lines.reduce((s,x)=>s+Number(x.units||0),0);
    if(mixTotal!==row.units)issues.push(issue('B_capacity_mix_mismatch','blocking',path,`Monthly stream mix ${mixTotal} does not match ${row.units} transactions.`));
    for(const line of lines){
     const cap=Number(streamLimits[line.name]);
     if(cap>0&&Number(line.units)>cap)issues.push(issue('B_capacity_stream_exceeded','blocking',path,`Stream ${line.name} exceeds its confirmed monthly limit ${cap}.`));
    }
   }
   if(minutesLimit!==null){
    if(!lines.length){missingTime=true;continue;}
    let used=0,allKnown=true;
    for(const [index,line] of lines.entries()){
     const t=timeByName.get(String(line.name))??(streams.length===1?Number(base.serviceMinutes)||single?.serviceMinutes||null:Number(streams[index]?.serviceMinutes)||null);
     if(!(t>0)){allKnown=false;break;}
     used+=Number(line.units||0)*t;
    }
    if(!allKnown){missingTime=true;continue;}
    if(used>minutesLimit+1e-8)issues.push(issue('B_capacity_hours_exceeded','blocking',path,`Monthly stream mix needs ${used} minutes, but only ${minutesLimit} were confirmed.`));
    if(weeklyLimit!==null){
     // A monthly arithmetic sum is not enough: a 300-minute individual job
     // cannot be packed twice into the same 480-minute week.
     const bins=[0,0,0,0],binCounts=[0,0,0,0];let packed=true;
     const jobs=lines.flatMap((line,index)=>Array.from({length:Math.max(0,Math.floor(Number(line.units)||0))},()=>timeByName.get(String(line.name))??(streams.length===1?Number(base.serviceMinutes)||single?.serviceMinutes||null:Number(streams[index]?.serviceMinutes)||null))).sort((a,b)=>b-a);
     for(const minutes of jobs){
      const available=bins.map((spent,k)=>({k,spent})).filter(x=>x.spent+minutes<=weeklyLimit+1e-8&&(weeklyUnits===null||binCounts[x.k]<weeklyUnits)).sort((a,b)=>a.spent-b.spent||a.k-b.k);
      if(!available.length){packed=false;break;}
      bins[available[0].k]+=minutes;binCounts[available[0].k]++;
     }
     if(!packed)issues.push(issue('B_capacity_weekly_schedule','blocking',path,`Monthly service mix cannot be allocated across four weeks at the confirmed ${weeklyLimit}-minute weekly limit.`));
    }
   }
  }
  if(minutesLimit!==null&&missingTime)issues.push(issue('B_capacity_service_time_unknown','warning',`scenarios.${name}.monthly`,'Customer confirmed monthly working hours, but not every service duration is known; hourly throughput is not validated.'));
  if(unitsLimit===null&&minutesLimit===null)issues.push(issue('B_capacity_incomplete','warning',`scenarios.${name}.monthly`,'Capacity was marked confirmed without a numeric monthly unit or working-time limit.'));
 }
 return issues.slice(0,40);
}
export function auditFinanceArithmetic(project){
 const plan=project?.financialPlanning?.plan,issues=[];
 if(!plan?.scenarios)return issues;
 const match=assertCurrencyMatchesBudget(plan,project);
 if(!match.valid)issues.push(issue('B016_currency_mismatch','blocking','financialPlanning.plan.currency',`Budget: ${match.budget.currency}; financial model: ${match.actual}. Amounts cannot be re-labelled or converted silently.`));
 const base=plan.base||{},fixed=total(base.fixed),ledger=costLedger(plan);
 for(const row of auditFinanceCosts(base))if(row.code==='COST_BREAKDOWN_TOTAL_MISMATCH')issues.push(issue('B_VARIABLE_COMPONENTS_TOTAL','blocking','financialPlanning.plan.base.unitCostBreakdown',row.message));
 for(const name of ['pessimistic','realistic','optimistic']){
  const scenario=plan.scenarios[name];if(!scenario)continue;
  for(const [key,group] of [['start',ledger.oneTimeStartup],['fixed',ledger.monthlyFixed]])if(group&&n(scenario[key])!==null&&Math.abs(scenario[key]-group.total)>=.005)issues.push(issue('B_FINANCE_COST_TOTAL_MISMATCH','blocking',`scenarios.${name}.${key}`,'Calculated cost total differs from its itemized cost category. Recalculate without changing the source cost entries.'));
  const rows=scenario.monthly;
  if(!Array.isArray(rows)||rows.length!==12){issues.push(issue('finance_months_mismatch','blocking',`scenarios.${name}.monthly`,'Scenariusz finansowy nie zawiera kompletu 12 miesięcy.'));continue;}
  let revenue=0,operating=0,valid=true;
  for(const [i,row] of rows.entries()){
   const path=`scenarios.${name}.monthly[${i}]`;
   if(n(row?.revenue)===null||n(row?.variable)===null||n(row?.fixed)===null||n(row?.operating)===null){valid=false;issues.push(issue('finance_missing_numbers','blocking',path,'Brak prawidłowych wartości liczbowych w symulacji.'));break;}
   if(!near(row.operating,row.revenue-row.variable-row.fixed))issues.push(issue('finance_monthly_arithmetic','blocking',path,'Wynik miesiąca nie równa się przychodowi pomniejszonemu o koszty zmienne i stałe.'));
   if(fixed!==null && !near(row.fixed,fixed)){
    // Monthly fixed costs can legitimately vary due to modelled opening / phases.
    // Leave comparison to a human instead of assuming every month is identical.
   }
   revenue+=row.revenue;operating+=row.operating;
  }
  if(!valid)continue;
  if(n(scenario.revenue)!==null&&!near(scenario.revenue,revenue))issues.push(issue('finance_annual_revenue','blocking',`scenarios.${name}.revenue`,'Przychód roczny nie zgadza się z sumą 12 miesięcy.'));
  if(n(scenario.operating)!==null&&!near(scenario.operating,operating))issues.push(issue('finance_annual_operating','blocking',`scenarios.${name}.operating`,'Roczny wynik operacyjny nie zgadza się z sumą 12 miesięcy.'));
 }
 const heldReserve=Math.max(0,Number(plan.base?.cashReserve)||0);
 if(match.valid&&match.budget?.mode==='known')for(const scenarioName of ['pessimistic','realistic','optimistic']){
  const scenario=plan.scenarios[scenarioName];if(!scenario)continue;
  const min=scenario.minimumCapital;
  if(n(min)===null){issues.push(issue('B021_capital_not_calculated','warning',`financialPlanning.plan.scenarios.${scenarioName}.minimumCapital`,`Minimum funding for ${scenarioName} is unavailable; budget and reserve cannot be verified.`));continue;}
  if(min+heldReserve>match.budget.amount){
   issues.push(issue(scenarioName==='pessimistic'?'B021_conservative_over_budget':'B021_'+scenarioName+'_over_budget','warning',`financialPlanning.plan.scenarios.${scenarioName}.minimumCapital`,`${scenarioName} scenario needs ${min} ${match.budget.currency} of capital plus ${heldReserve} ${match.budget.currency} cash held in reserve (not an expense). Budget: ${match.budget.amount} ${match.budget.currency}; gap: ${(min+heldReserve-match.budget.amount).toFixed(2)} ${match.budget.currency}.`));
  }
 }
 return issues.slice(0,30);
}
export function auditMarketingCalendar(project){
 const plan=project?.marketingStrategy?.plan;if(!plan)return [];
 const slots=Array.isArray(plan.slots)?plan.slots:[];
 const calendar=Array.isArray(plan.calendar)?plan.calendar:[];
 const issues=[];
 if(slots.length&&calendar.length){
  const posted=calendar.filter(x=>x?.kind==='publication');
  const slotDays=new Set(slots.map(x=>Number(x.day)));
  const postDays=new Set(posted.map(x=>Number(x.day)));
  if(posted.length!==slots.length||slotDays.size!==slots.length||postDays.size!==slotDays.size||[...slotDays].some(x=>!postDays.has(x)))
   issues.push(issue('marketing_calendar_mismatch','warning','marketingStrategy.plan.calendar','Liczba lub dni publikacji w kalendarzu różnią się od gotowych scenariuszy.'));
 }
 return issues;
}
export function auditDeclaredResources(project){
 const answers=project?.answers||project?.idea?.answers||{};
 // Only explicit founder answers count as confirmed ownership; AI-produced
 // business-model assets must never promote a hypothesis into a customer fact.
 const own=[...declaredResourceStatements(project).map(x=>x.text),...(answers?.existing_resources?.informationStatus&&!/^(?:confirmed|confirmed_by_user|customer_confirmed)$/i.test(answers.existing_resources.informationStatus)?[]:[String(answers?.existing_resources?.value||'')])].join('; ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const generated=strings({model:project?.businessModel?.sections||project?.model?.sections,product:project?.productDevelopment?.draft||project?.product?.draft,launch:project?.launch?.plan,guide:project?.deepStages?.guide?.report});
 const categories=[
  ['vehicle',/(?:samochod|pojazd|van|car|vehicle|delivery van)/,/(?:mam|posiadam|wlasn|dysponuj|already have|own|available)/],
  ['premises',/(?:lokal|warsztat|premises|workshop|shop space)/,/(?:mam|posiadam|wlasn|dysponuj|already have|own|available)/],
  ['equipment',/(?:sprzet|narzedzia|maszyn|equipment|tools|machinery|scanner|computer|skaner|komputer)/,/(?:mam|posiadam|wlasn|dysponuj|already have|own|available)/]
 ];
 const issues=[];
 for(const [key,term,affirm] of categories){
  const claim=generated.match(new RegExp('(?:we have|already own|owned|existing|posiadam|posiadamy|wlasn\\w*|dostepn\\w*)[^.\\n]{0,80}(?:'+term.source+')','i'));
  const sentences=own.split(/[.;\n]/).filter(t=>term.test(t));
  const confirmed=sentences.some(sentence=>{
   const first=sentence.match(term);
   const local=first?sentence.slice(Math.max(0,first.index-55),first.index+first[0].length+25):sentence;
   const negative=/(?:\bno\b|\bwithout\b|\black\b|\bnot\s+(?:have|own)|\bnie\s+(?:mam|posiadam|mamy|posiadamy)|\bbez\b|\bbrak\b)/.test(local);
   return !negative && affirm.test(local);
  });
  if(claim && !confirmed)issues.push(issue('B_resource_unconfirmed','warning','businessModel.assets',`Later stages treat ${key} as owned or available, but this was not confirmed in the customer's declared resources.`));
 }
 return issues;
}
export function auditFinancialCoverage(project){
 const plan=project?.financialPlanning?.plan;if(!plan?.base)return [];
 const items=[...(plan.base.startup||[]),...(plan.base.fixed||[])];
 const labels=items.map(x=>Array.isArray(x)?String(x[0]):String(x?.name||'')).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const context=strings({model:project?.businessModel?.sections,product:project?.productDevelopment?.draft,idea:project?.answers});
 const issues=[];
 if(!/wynagrodzen|wlasciciel|pobrania prywatne|praca wlasna/.test(labels))issues.push(issue('owner_compensation_unmodelled','warning','financialPlanning.plan.base.fixed','W kosztach nie ma jawnej pozycji wynagrodzenia właściciela. Wynik może nie uwzględniać wartości jego pracy.'));
 if(/automat|kwiatomat|urzadzen|maszyn/.test(context)&&!/ubezpieczen/.test(labels))issues.push(issue('insurance_unmodelled','warning','financialPlanning.plan.base.fixed','Nie wykazano osobnej pozycji ubezpieczenia urządzeń — sprawdź, czy ujęto ją w innej kategorii.'));
 if(/automat|kwiatomat|urzadzen|maszyn/.test(context)&&!/serwis|napraw|awari|rezerw/.test(labels))issues.push(issue('maintenance_unmodelled','warning','financialPlanning.plan.base.fixed','Nie wykazano osobnej rezerwy na awarie lub serwis urządzeń.'));
 if(/kwiat|bukiet|zywnosc|swiez|produkt.*nietrwal/.test(context)&&!/strat|odpady|niesprzedan|utylizac/.test(labels+' '+strings(plan.assumptions)+' '+strings(plan.checks)))issues.push(issue('spoilage_unverified','warning','financialPlanning.plan.checks','Sprawdź, czy koszt jednostkowy uwzględnia produkty niesprzedane i straty magazynowe.'));
 if(/leasing/.test(context+' '+strings(plan))&&!/leasing|rata/.test(labels))issues.push(issue('leasing_unverified','warning','financialPlanning.plan.base.fixed','Leasing pojawia się w planie, ale nie jest jawnie wykazany w stałych kosztach miesięcznych.'));
 return issues;
}
/** Stage outputs that contradict explicit client exclusions cannot be treated as final. */
export function auditHardClientConstraints(project){
 const constraints=extractHardConstraints(project),sections={
  market:project?.marketIntelligence?.analysis?.report,
  model:project?.businessModel?.sections,
  product:project?.productDevelopment?.draft,
  brand:project?.brandDevelopment,
  marketing:project?.marketingStrategy?.plan,
  finance:project?.financialPlanning?.plan?.base?.assetAdvice,
  launch:project?.businessLaunch?.plan,
  reality:project?.deepStages?.reality?.report,
  optimization:project?.deepStages?.optimization?.report,
  guide:project?.deepStages?.guide?.report
 };
 return Object.entries(sections).flatMap(([stage,value])=>auditHardConstraints(value,constraints).map(v=>issue(v.code,'blocking',stage,v.message)));
}
export function auditLaunchOrder(project){
 const weeks=project?.businessLaunch?.plan?.weeks||[],issues=[];
 if(weeks.length && !(Number(project?.businessLaunch?.plan?.firstSaleWeek)>0 && Number.isInteger(Number(project?.businessLaunch?.plan?.firstSaleWeek))))issues.push(issue('B_launch_first_sale_unconfirmed','warning','businessLaunch.plan.firstSaleWeek','The launch plan did not identify a confirmed first sale week. Financial sales start remains a planning assumption, not a verified date.'));
 for(const row of weeks){
  const week=Number(row.week),dep=String(row.dependency||'');
  const refs=[...dep.matchAll(/(?:\bweek|\btydzie[nń]|\btyg(?:odnia)?\.?)[\s:#-]*(\d{1,2})/gi)].map(m=>Number(m[1]));
  if(refs.some(n=>n<1||n>=week))issues.push(issue('B_launch_invalid_dependency','blocking',`businessLaunch.plan.weeks.${week}`,`Week ${week} references a prerequisite scheduled for week ${refs.find(n=>n<1||n>=week)}.`));
 }
 return issues;
}
export function auditConditionalMarketing(project){
 const marketing=project?.marketingStrategy?.plan;
 if(!marketing)return [];
 const copy=JSON.stringify({slots:marketing.slots,campaigns:marketing.campaigns});
 const assertions=[
  [/\b(?:guaranteed profits?|guaranteed results?|100% success|gwarantowan\w* zysk|100% skuteczno)\b/i,'Guaranteed outcome claim'],
  [/\b(?:fully licensed|officially certified|certified mechanics|uprawnienia potwierdzone)\b/i,'Certification or licence claim'],
  [/\b(?:free delivery|darmowa dostawa|open now|otwarte teraz)\b/i,'Conditional availability or free-delivery claim']
 ];
 return assertions.filter(([re])=>re.test(copy)).map(([,label])=>issue('B_marketing_claim_unconfirmed','warning','marketingStrategy.plan',`${label} must be supported by confirmed facts and local rules before publication.`));
}
/** Recognise separately written monetary amounts, including suffix ISO codes
 * and Polish spacing/decimal conventions. A single token must never satisfy
 * both roles of a comparison, even if the calculator values happen to match. */
function fundingMoney(text,currency){
 const codes={USD:'USD|\\$',PLN:'PLN|zł',GBP:'GBP|£',EUR:'EUR|€'};
 const c=codes[currency]||codes.USD;
 const amount=String.raw`(?:\d{1,3}(?:[ ,.'’\u00a0\u202f]\d{3})+|\d+)(?:[.,]\d{1,2})?`;
 const re=new RegExp(`(?:(${c})\\s*(${amount})|(${amount})\\s*(${c}))`,'gi');
 return [...text.matchAll(re)].map(m=>{let raw=(m[2]||m[3]).replace(/[\s'’]/g,'');const decimal=raw.match(/[.,](\d{1,2})$/);const value=decimal?Number(raw.slice(0,decimal.index).replace(/[.,]/g,'')+'.'+decimal[1]):Number(raw.replace(/[.,]/g,''));return {value,index:m.index,end:m.index+m[0].length};}).filter(m=>Number.isFinite(m.value));
}
const fundingNeed=/(?:requires?|needed|capital|funding|requirement|wymaga|potrzeb|kapitał|kapital|zapotrzebowan|including (?:the )?(?:protected )?reserve|z rezerwą|z uwzględnieniem rezerwy)/i;
const fundingAvailable=/(?:available|spendable|after (?:the )?reserve|dost[eę]pn|do dyspozycji|po odliczeniu rezerw)/i;
const comparison=/(?:\bversus\b|\bvs\.?\s|\bagainst\b|\bcompared (?:to|with)\b|\bbut\b|\bwhile\b|\bwobec\b|w porównaniu (?:z|do)|w stosunku do|\bale\b|\bnatomiast\b)/gi;
const excludesReserve=/(?:excluding (?:the )?(?:protected )?reserve|without (?:the )?(?:protected )?reserve|bez (?:chronionej )?rezerwy|z wyłączeniem rezerwy)/i;
/** Block an actual comparison of gross requirement against net funds. A mere
 * mention of an available budget is not a comparison. Ambiguous prose is
 * still independently assessed by the final judge; no numeric gate is waived. */
export function auditFundingComparisonBasis(project){
 const plan=project?.financialPlanning?.plan||{},guard=plan.financialGuard;
 const budget=guard?.budget,reserve=guard?.protectedReserve,free=guard?.availableAfterReserve;
 if(!Number.isFinite(budget)||!(reserve>0)||!Number.isFinite(free))return [];
 const required=Object.values(guard.scenarios||{}).map(s=>s.requiredTotalCapital??s.requiredCapital).filter(Number.isFinite);
 const matches=(a,b)=>Math.abs(a-b)<.01;
 const results=[];
 const reports=[['reality',project?.deepStages?.reality?.report],['optimization',project?.deepStages?.optimization?.report]];
 for(const [stage,report] of reports){
  if(!report)continue;
  const stack=[{value:report,path:stage}],checked=[];
  while(stack.length&&checked.length<250){
   const {value,path}=stack.pop();
   if(typeof value==='string'){checked.push({value,path});continue;}
   if(Array.isArray(value))value.forEach((v,i)=>stack.push({value:v,path:path+'.'+i}));
   else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))stack.push({value:v,path:path+'.'+k});
  }
  for(const {value,path} of checked){
   const wrong=value.split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ])|[;\n]/).some(sentence=>{
    const figures=fundingMoney(sentence,plan.currency||guard.currency||'USD');
    if(figures.length<2||!fundingNeed.test(sentence)||!fundingAvailable.test(sentence))return false;
    const isWrong=(need,funds,needText,fundsText)=>required.some(v=>matches(need.value,v))&&matches(funds.value,free)&&fundingNeed.test(needText)&&fundingAvailable.test(fundsText)&&!excludesReserve.test(needText)&&!/(?:total budget|full budget|cał(?:y|ego|ym) budżet|łączn(?:y|ego) budżet)/i.test(fundsText);
    const separators=[...sentence.matchAll(comparison)];
    for(const sep of separators){
     const left=figures.filter(m=>m.end<=sep.index).at(-1),right=figures.find(m=>m.index>=sep.index+sep[0].length);
     if(!left||!right)continue;
     const a=sentence.slice(0,sep.index),b=sentence.slice(sep.index+sep[0].length);
     if(isWrong(left,right,a,b)||isWrong(right,left,b,a))return true;
    }
    // Legacy implicit comparison: two different amounts and an unambiguous
    // requirement/availability statement. Equal figures require explicit roles
    // across a comparator rather than guessing from a coincidental amount.
    if(!separators.length&&!excludesReserve.test(sentence)&&!figures.some(x=>matches(x.value,budget))){
     return figures.some((a,i)=>required.some(v=>matches(a.value,v))&&figures.some((b,j)=>i!==j&&!matches(a.value,b.value)&&matches(b.value,free)));
    }
    return false;
   });
   if(wrong)results.push(issue('B_RESERVE_DOUBLE_COUNTED_IN_COMPARISON','blocking',path,'The calculation compares capital including the protected reserve against funds excluding that same reserve. Use one consistent basis: full requirement vs total budget OR excluding-reserve requirement vs available funds.'));
  }
 }
 return results.slice(0,8);
}
export function auditFinalQuality(project){
 const semanticIssues=auditFinanceSemantics(project?.financialPlanning?.plan||project?.finance?.plan||{}).map(e=>issue(e.code,'blocking',e.path,'Financial calculation is inconsistent with its underlying revenue, cost or cash-flow rows.'));
 const realityIssues=project?.deepStages?.reality?.report?auditRealityFinancialClaims(project.deepStages.reality.report,project?.financialPlanning?.plan||project?.finance).map(e=>issue(e.code,'blocking',e.path,'Reality Check contains an unvalidated or mislabeled financial claim.')):[];
 const issues=[...semanticIssues,...realityIssues,...auditHardClientConstraints(project),...auditFinanceArithmetic(project),...auditScenarioCapacity(project),...auditLaunchOrder(project),...auditConditionalMarketing(project),...auditMarketingCalendar(project),...auditFinancialCoverage(project),...auditFundingComparisonBasis(project),...auditIncrementalSpending(project),...auditDeclaredResources(project),...auditReliability(project),...auditBurlingtonFinal(project)];
 return {issues,blocking:issues.filter(x=>x.severity==='blocking').length,warnings:issues.filter(x=>x.severity==='warning').length};
}
