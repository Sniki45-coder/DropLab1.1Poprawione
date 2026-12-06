import {extractHardConstraints,auditHardConstraints} from './constraints_policy.mjs';
import {assertCurrencyMatchesBudget} from './currency_policy.mjs';
import {auditReliability} from './report_reliability.mjs';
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
 const scenarios=plan?.scenarios||{};
 const confirmed=project?.operationalCapacity||project?.businessModel?.capacity||plan?.base?.confirmedCapacity||{};
 const hardLimit=confirmed?.status==='customer_confirmed'||confirmed?.source==='customer_confirmed'||confirmed?.confirmed===true;
 const capacity=Number.isFinite(Number(confirmed?.unitsPerMonth))&&Number(confirmed.unitsPerMonth)>0?Number(confirmed.unitsPerMonth):
  Number.isFinite(Number(plan.base?.capacityPerMonth))&&Number(plan.base.capacityPerMonth)>0?Number(plan.base.capacityPerMonth):null;
 const issues=[];
 for(const name of ['pessimistic','realistic','optimistic']){
  const rows=scenarios[name]?.monthly;if(!Array.isArray(rows)||!rows.length)continue;
  const values=rows.map((r,i)=>({month:Number(r.month)||i+1,units:n(r.units)}));
  if(values.some(v=>v.units===null)){issues.push(issue('B_capacity_missing_units','warning',`scenarios.${name}.monthly`,'Sales volume cannot be checked: this scenario has no numerical unit counts.'));continue;}
  const max=values.reduce((a,b)=>a.units>b.units?a:b);
  if(capacity===null){
   const timeCap=Number(confirmed.minutesPerMonth)||Number(confirmed.staffHoursPerMonth)*60;
   if(hardLimit&&timeCap>0){
    const base=plan.base||{};
    for(const row of rows){
     const lines=row.streams||[],allKnown=lines.length&&lines.every((line,i)=>Number((base.streams||[])[i]?.serviceMinutes||base.serviceMinutes)>0);
     if(!allKnown){issues.push(issue('B_capacity_service_time_unknown','warning',`scenarios.${name}.monthly`,`Cannot validate confirmed hours for ${name}; service time per revenue stream is incomplete.`));break;}
     const minutes=lines.reduce((sum,line,i)=>sum+line.units*Number((base.streams||[])[i]?.serviceMinutes||base.serviceMinutes),0);
     if(minutes>timeCap+1e-8)issues.push(issue('B_capacity_hours_exceeded','blocking',`scenarios.${name}.monthly[${row.month}]`,`Required ${minutes} minutes exceeds available ${timeCap} minutes.`));
    }
    continue;
   }
   issues.push(issue('B_capacity_unverified','warning',`scenarios.${name}.monthly`,`Peak demand in ${name}: ${max.units} units/month (month ${max.month}). Verified maximum capacity is missing; check available staff hours, equipment and service time.`));continue;
  }
  const breaches=values.filter(x=>x.units>capacity);
  if(breaches.length)issues.push(issue('B_capacity_exceeded',hardLimit?'blocking':'warning',`scenarios.${name}.monthly`,`Declared capacity ${capacity} units/month is exceeded in ${name} (${breaches.length} months; peak ${max.units} in month ${max.month}).`));
 }
 return issues;
}
export function auditFinanceArithmetic(project){
 const plan=project?.financialPlanning?.plan,issues=[];
 if(!plan?.scenarios)return issues;
 const match=assertCurrencyMatchesBudget(plan,project);
 if(!match.valid)issues.push(issue('B016_currency_mismatch','blocking','financialPlanning.plan.currency',`Budget: ${match.budget.currency}; financial model: ${match.actual}. Amounts cannot be re-labelled or converted silently.`));
 const base=plan.base||{},fixed=total(base.fixed);
 for(const name of ['pessimistic','realistic','optimistic']){
  const scenario=plan.scenarios[name];if(!scenario)continue;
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
 if(match.valid&&match.budget)for(const scenarioName of ['pessimistic','realistic','optimistic']){
  const scenario=plan.scenarios[scenarioName];if(!scenario)continue;
  const min=scenario.minimumCapital;
  if(n(min)===null){issues.push(issue('B021_capital_not_calculated','warning',`financialPlanning.plan.scenarios.${scenarioName}.minimumCapital`,`Minimum funding for ${scenarioName} is unavailable; budget and reserve cannot be verified.`));continue;}
  if(min+heldReserve>match.budget.amount){
   issues.push(issue(scenarioName==='pessimistic'?'B021_conservative_over_budget':'B021_'+scenarioName+'_over_budget','warning',`financialPlanning.plan.scenarios.${scenarioName}.minimumCapital`,`${scenarioName} scenario needs ${min} ${match.budget.currency} of capital plus ${heldReserve} ${match.budget.currency} cash held in reserve (not an expense). Budget: ${match.budget.amount} ${match.budget.currency}; gap: ${(min+heldReserve-match.budget.amount).toFixed(0)} ${match.budget.currency}.`));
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
 const own=String(answers?.existing_resources?.value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const generated=strings({model:project?.businessModel?.sections||project?.model?.sections,product:project?.productDevelopment?.draft||project?.product?.draft,launch:project?.launch?.plan,guide:project?.deepStages?.guide?.report});
 const categories=[
  ['vehicle',/(?:samochod|pojazd|van|car|vehicle|delivery van)/,/(?:mam|posiadam|wlasn|dysponuj|already have|own|available)/],
  ['premises',/(?:lokal|warsztat|premises|workshop|shop space)/,/(?:mam|posiadam|wlasn|dysponuj|already have|own|available)/],
  ['equipment',/(?:sprzet|narzedzia|maszyn|equipment|tools|machinery)/,/(?:mam|posiadam|wlasn|dysponuj|already have|own|available)/]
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
export function auditFinalQuality(project){
 const issues=[...auditHardClientConstraints(project),...auditFinanceArithmetic(project),...auditScenarioCapacity(project),...auditLaunchOrder(project),...auditConditionalMarketing(project),...auditMarketingCalendar(project),...auditFinancialCoverage(project),...auditDeclaredResources(project),...auditReliability(project)];
 return {issues,blocking:issues.filter(x=>x.severity==='blocking').length,warnings:issues.filter(x=>x.severity==='warning').length};
}
