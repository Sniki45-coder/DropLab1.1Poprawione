/** Deterministic cost coherency checks. Never infer costs by changing currencies or inventing purchases. */
const money=n=>Math.round(Number(n)*100)/100;
export const COST_PARTS=Object.freeze(['purchase','shipping','platformFees','packaging','other']);
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const list=rows=>(Array.isArray(rows)?rows:[]).map(r=>Array.isArray(r)?{name:r[0],amount:r[1]}:r);
export function parseUnitCostBreakdown(value,unitCost){
 if(value===undefined||value===null)return null;
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('unitCostBreakdown must be an object.');
 const result={};let rawSum=0;for(const key of COST_PARTS){const v=value[key]??0;if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>20000000)throw Error('Invalid cost component '+key);rawSum+=v;result[key]=money(v);}
 if(Math.abs(rawSum-Number(unitCost))>0.015)throw Error('Variable unit cost components must add up to unitCost BEFORE rounding.');
 const sum=money(Object.values(result).reduce((a,b)=>a+b,0));
 if(Math.abs(sum-money(unitCost))>.03)throw Error('Variable unit cost components must add up to unitCost, without including warranty reserve twice.');
 return result;
}
export function likelyPerOrderFixed(name){
 const s=norm(name);
 if(/subscription|retainer|abonament|stala oplata|fixed contract|licence|software|membership|platform access|dostep do platformy/.test(s))return false;
 return /(?:^|\b)(shipping|postage|parcel delivery|courier delivery|order fulfilment|fulfillment per order|transaction fee|marketplace commission|payment processing|wysylka|przesylka|kurier|pakowanie|prowizja od sprzedazy|oplata za transakcje)(?:\b|$)/.test(s);
}
export function auditFinanceCosts(base){
 const issues=[];
 const add=(code,message)=>issues.push({code,message});
 const streams=Array.isArray(base?.streams)&&base.streams.length>1?base.streams:[{name:String(base?.unit||'Sales'),unitCost:base?.unitCost,unitCostBreakdown:base?.unitCostBreakdown,warrantyReservePerUnit:base?.warrantyReservePerUnit,initialUnits:base?.initialUnits}];
 const suspicious=list(base?.fixed).filter(r=>likelyPerOrderFixed(r.name));
 if(suspicious.length)add('VARIABLE_COST_IN_FIXED','Per-order charges appear in monthly fixed costs: '+suspicious.map(x=>x.name).join(', ')+'. Confirm a per-sale rate and move them into the variable cost breakdown. Do not silently add an extra variable charge.');
 const materialFixed=list(base?.fixed).filter(r=>/(?:^|\b)(materials?|consumables?|parts? for (?:each|every|individual) (?:sale|order|job)|materiały|części (?:do|na) (?:zamówień|zleceń)|surowce|zakup towaru)(?:\b|$)/i.test(norm(r.name)) && !/(?:storage|inventory management|warehouse|magazynowanie)/i.test(norm(r.name)));
 if(materialFixed.length && streams.some(x=>Number(x.unitCostBreakdown?.purchase)>0))add('MATERIALS_FIXED_AND_VARIABLE','Material purchase costs may be present both in monthly overhead and in per-unit direct costs ('+materialFixed.map(x=>x.name).join(', ')+'). Verify which costs are truly recurring and avoid double-counting.');
 for(const row of streams){
  if(!row.unitCostBreakdown){add('COST_BREAKDOWN_MISSING','The variable cost for '+row.name+' is not itemised into purchase, shipping, fees, packaging and other direct costs.');continue;}
  const partsTotal=COST_PARTS.reduce((sum,key)=>sum+Number(row.unitCostBreakdown[key]||0),0);
  const warranty=Number(row.warrantyReservePerUnit??(streams.length===1?base?.warrantyReservePerUnit:0))||0;
  if(Number.isFinite(Number(row.unitCost))&&Math.abs(partsTotal+warranty-Number(row.unitCost))>.015)
   add('COST_BREAKDOWN_TOTAL_MISMATCH','Detailed costs plus separately identified warranty reserve must equal the actual per-unit variable cost used by the calculator for '+row.name+'.');
 }
 const inventory=base?.inventory;
 if(inventory){
  const initialCost=Number(inventory.initialStockCost);
  const units=Number(inventory.initialUnits);
  const applies=Array.isArray(inventory.streamNames)?streams.filter(x=>inventory.streamNames.includes(x.name)):streams;
  if(!Number.isInteger(units)||units<=0)add('STOCK_UNIT_COUNT_MISSING','Initial inventory has a price but no confirmed number of units. It is not possible to compare first-batch price with per-unit purchase cost.');
  else if(applies.length!==1)add('STOCK_MULTIPLE_STREAMS','Initial inventory spans multiple revenue streams: allocate the quantities and purchase costs separately before asserting a unit-cost match.');
  else {
   const stream=applies[0];
   const perStock=money(initialCost/units);
   const current=stream.unitCostBreakdown?Number(stream.unitCostBreakdown.purchase):Number(stream.unitCost)*Number(inventory.variableCostShare);
   if(!Number.isFinite(current)||current<0)add('STOCK_UNIT_COST_UNKNOWN','The purchase portion of variable unit cost is not identifiable.');
   else if(Math.abs(perStock-current)>Math.max(.05,.05*Math.max(perStock,current))){
    const note=String(inventory.unitCostDifferenceExplanation||'').trim();
    add(note?'STOCK_UNIT_COST_DIFFERENCE_EXPLAINED':'STOCK_UNIT_COST_MISMATCH',`Initial stock works out to ${perStock.toFixed(2)} per unit while assumed purchase cost is ${money(current).toFixed(2)} per unit. ${note?'Explanation supplied (not independently verified): '+note:'No explanation was provided; the figures must be reconciled before relying on the forecast.'}`);
   }
  }
 }
 return issues;
}

/** Cross-stage cost coverage. Advisory only: never invent a charge or alter a
 * confirmed amount solely because a text recommendation mentions an activity. */
export function additionalCostChecks(project,en=false){
 const plan=project?.financialPlanning?.plan||project?.finance?.plan||{},base=plan.base||{};
 const context=norm(JSON.stringify({answers:project?.answers||project?.idea?.answers,model:project?.businessModel||project?.model,marketing:project?.marketingStrategy?.plan||project?.marketing?.plan,launch:project?.businessLaunch?.plan||project?.launch?.plan,guide:project?.deepStages?.guide?.report}));
 const costs=norm(JSON.stringify({startup:base.startup,fixed:base.fixed,streams:base.streams,unitCostBreakdown:base.unitCostBreakdown}));
 const out=[];
 const travel=/\b(?:travel|mileage|fuel|parking|transport|handover|pick.up|drop.off|dojazd\w*|paliw\w*|odbior\w*|przekazani\w*)\b/;
 const travelCost=/\b(?:travel|mileage|fuel|parking|transport|dojazd\w*|paliw\w*)\b/;
 const referral=/\b(?:referral|refer.a.friend|polecen\w*|program rekomendacji)\b/;
 const hosting=/\b(?:hosting|web.host|hosted website|serwer\w*|domena|domain renewal)\b/;
 if(travel.test(context)&&!travelCost.test(costs))out.push(en?'Travel/handovers: estimate necessary journeys × distance or fare, parking and frequency. No separately identified travel cost was found. Check existing cost lines before adding it; recalculate scenarios before spending.':'Dojazdy i przekazania: oszacuj liczbę przejazdów × dystans lub cenę biletu, parking i częstotliwość. Brak odrębnej pozycji dojazdów; sprawdź istniejące koszty, aby ich nie zdublować, i przelicz scenariusze przed wydatkiem.');
 if(referral.test(context)&&!referral.test(costs))out.push(en?'Referral programme: if rewards or discounts are offered, estimate reward per successful referral × expected redemptions (or reduce revenue for discounts). Do not promise rewards until costed; unpaid recommendations do not require a reward budget.':'Polecenia: jeśli przewidujesz nagrody lub rabaty, oszacuj nagrodę × liczbę wykorzystanych poleceń (lub zmniejsz przychód o rabat). Nie obiecuj nagród przed wyceną; bezpłatne rekomendacje nie wymagają budżetu nagród.');
 if(hosting.test(costs)||hosting.test(context))out.push(en?'Hosting: confirm whether an actual paid website, domain or hosted system is required. If the approved channels work without it, treat hosting as optional and recalculate before removing any budgeted cost.':'Hosting: potwierdź, czy potrzebna jest płatna strona, domena lub system. Jeśli zatwierdzone kanały działają bez niego, potraktuj hosting jako opcjonalny i przelicz prognozę przed usunięciem zaplanowanej pozycji.');
 return out;
}
