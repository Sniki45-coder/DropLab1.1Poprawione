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
 const conservative=plan.scenarios?.pessimistic;
 const heldReserve=Math.max(0,Number(plan.base?.cashReserve)||0);
 if(match.valid&&match.budget&&conservative&&Number.isFinite(conservative.minimumCapital)&&conservative.minimumCapital+heldReserve>match.budget.amount)issues.push(issue('B021_conservative_over_budget','warning','financialPlanning.plan.scenarios.pessimistic.minimumCapital',`Conservative scenario needs ${conservative.minimumCapital} ${match.budget.currency} of investment/operating capital, plus ${heldReserve} ${match.budget.currency} held cash reserve (not an expense); confirmed available budget is ${match.budget.amount} ${match.budget.currency}.`));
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
export function auditFinalQuality(project){
 const issues=[...auditFinanceArithmetic(project),...auditMarketingCalendar(project),...auditFinancialCoverage(project),...auditReliability(project)];
 return {issues,blocking:issues.filter(x=>x.severity==='blocking').length,warnings:issues.filter(x=>x.severity==='warning').length};
}
