/** Shared PL/EN input policy. Numeric representation is not a business fact.
 * Never invent a price, cost, demand or currency; only unverified forecast
 * growth/scenario multipliers may be replaced by a disclosed modelling policy.
 */
export function numericInput(value){
 if(typeof value==='number')return value;
 if(typeof value!=='string')return value;
 const s=value.trim();
 // No currency, thousands separators, exponent, ranges or ambiguous grouping.
 if(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s))return Number(s);
 if(/^[+-]?\d+,\d{1,2}$/.test(s))return Number(s.replace(',','.'));
 return value;
}
function rateInput(value){
 if(typeof value==='string'){
  const s=value.trim();
  if(/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)\s*%$/.test(s))return Number(s.replace('%','').trim().replace(',','.'))/100;
  if(/^[+-]?\d+,\d+$/.test(s))return Number(s.replace(',','.'));
 }
 return numericInput(value);
}
const ranges={pessimistic:[.25,.99,.1,1],realistic:[.85,1.15,.85,1.15],optimistic:[1.01,2,1,2]};
const names=Object.keys(ranges);
const defaults={pessimistic:[.7,.75],realistic:[1,1],optimistic:[1.3,1.2]};
const desc={en:{pessimistic:'Lower estimated demand and slower growth than the base case.',realistic:'Base-case demand and growth are unverified planning assumptions.',optimistic:'Higher estimated demand and growth, subject to capacity and validation.'},pl:{pessimistic:'Niższy szacowany popyt i wolniejszy wzrost niż w wariancie bazowym.',realistic:'Bazowy popyt i wzrost to niezweryfikowane założenia planistyczne.',optimistic:'Wyższy szacowany popyt i wzrost, zależne od przepustowości i weryfikacji.'}};
export function scenarioPolicy(raw,language){
 const factors={};let valid=true;
 for(const name of names){
  const row=raw?.[name];const q=rateInput(row?.quantity),g=rateInput(row?.growth);const [lo,hi,glo,ghi]=ranges[name];
  if(typeof q!=='number'||!Number.isFinite(q)||q<lo||q>hi||typeof g!=='number'||!Number.isFinite(g)||g<glo||g>ghi)valid=false;
  factors[name]={quantity:q,growth:g,description:typeof row?.description==='string'&&row.description.trim().length>=18?row.description.trim().slice(0,260):desc[language==='en'?'en':'pl'][name]};
 }
 if(valid){const [p,r,o]=names.map(n=>factors[n]);valid=p.quantity<r.quantity&&r.quantity<o.quantity&&p.growth<=r.growth&&r.growth<=o.growth;}
 if(valid)return {factors,defaulted:false};
 return {factors:Object.fromEntries(names.map(n=>[n,{quantity:defaults[n][0],growth:defaults[n][1],description:desc[language==='en'?'en':'pl'][n]}])),defaulted:true};
}
export function forecastGrowth(value,factors){
 const proposed=rateInput(value),limit=.25/Math.max(1,...Object.values(factors).map(x=>x.growth));
 // No inference that bare 5 means 5%. An absent/ambiguous/negative rate
 // is replaced by a transparent no-growth simulation, not a market estimate.
 if(typeof proposed!=='number'||!Number.isFinite(proposed)||proposed<0||proposed>1)return {value:0,adjusted:true};
 return {value:Math.min(proposed,limit),adjusted:proposed>limit};
}
const scalarKeys=['price','unitCost','initialUnits','serviceMinutes','warrantyReservePerUnit','cashReserve','monthsBeforeFirstSale','variableCostShare'];
export function normalizeNumericFields(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return raw;
 const out={...raw};for(const k of scalarKeys)if(Object.hasOwn(out,k))out[k]=numericInput(out[k]);
 if(out.unitCostBreakdown&&typeof out.unitCostBreakdown==='object'&&!Array.isArray(out.unitCostBreakdown))out.unitCostBreakdown=Object.fromEntries(Object.entries(out.unitCostBreakdown).map(([k,v])=>[k,numericInput(v)]));
 if(Array.isArray(out.seasonality))out.seasonality=out.seasonality.map(numericInput);
 for(const k of ['startup','fixed'])if(Array.isArray(out[k]))out[k]=out[k].map(r=>r&&typeof r==='object'&&!Array.isArray(r)?{...r,amount:numericInput(r.amount)}:r);
 for(const k of ['streams','estimates'])if(Array.isArray(out[k]))out[k]=out[k].map(normalizeNumericFields);
 if(out.inventory&&typeof out.inventory==='object'&&!Array.isArray(out.inventory))out.inventory=normalizeNumericFields(out.inventory);
 return out;
}
export const financeNumericContract=language=>language==='en'?
 'COMMON NUMERIC CONTRACT: growth is a monthly decimal fraction (0 to 0.25, e.g. 0.05 = 5%). initialUnits is a positive whole number. For scenarioFactors, quantity ranges: pessimistic 0.25–0.99, realistic 0.85–1.15, optimistic 1.01–2; growth multipliers respectively 0.1–1, 0.85–1.15, 1–2. Both sets must be ordered; combined monthly growth must not exceed 0.25. If uncertain, omit scenarioFactors; the calculator uses explicitly hypothetical standard scenarios. Never put absolute sales counts into multipliers. Provide actual estimated prices, costs and initial demand, not invented placeholders.':
 'WSPÓLNY KONTRAKT LICZBOWY: growth to miesięczny ułamek dziesiętny (0 do 0.25, np. 0.05 = 5%). initialUnits to dodatnia liczba całkowita. W scenarioFactors zakresy quantity: pessimistic 0.25–0.99, realistic 0.85–1.15, optimistic 1.01–2; mnożniki growth odpowiednio 0.1–1, 0.85–1.15, 1–2. Oba zestawy muszą być uporządkowane; łączny wzrost miesięczny nie może przekraczać 0.25. W razie niepewności pomiń scenarioFactors; kalkulator zastosuje jawnie hipotetyczne warianty standardowe. Nie wpisuj liczby sprzedaży jako mnożnika. Podaj rzeczywiste szacunki cen, kosztów i popytu, nie zmyślone wartości zastępcze.';
