import assert from 'node:assert/strict';
import {validateDeep, compareStage} from './comparative_ai.mjs';

// Model output can legitimately omit prerequisites or write "Brak" / "Krok 1".
// This case used to fail in both model paths despite a valid step sequence.
const names=['Ustal zasoby','Zweryfikuj koszty','Przygotuj ofertę','Przetestuj obsługę','Pokaż ofertę','Podsumuj pilotaż'];
const hows=[
 'Spisz obecne zasoby, sprawdź ich dostępność i porównaj je z wymaganiami projektu przed dalszymi działaniami.',
 'Zbierz informacje o kosztach, porównaj z budżetem i zaznacz kwoty wymagające potwierdzenia u dostawcy.',
 'Przygotuj opis produktu, wybierz realny zakres sprzedaży oraz określ sposób kontaktu z potencjalnym klientem.',
 'Przeprowadź próbne zamówienie, zanotuj wszystkie czynności i sprawdź, czy procedura jest wystarczająco czytelna.',
 'Przedstaw ofertę małej grupie odbiorców, poproś o opinie i zapisz najczęściej zgłaszane pytania.',
 'Porównaj otrzymane wyniki z kosztami i dostępnym czasem, a następnie zdecyduj, co wymaga poprawy.'
];
const results=[
 'Potwierdzony wykaz zasobów potrzebnych do startu.',
 'Zestawienie kosztów do sprawdzenia przed wydatkami.',
 'Gotowy opis oferty wraz ze sposobem kontaktu.',
 'Lista wyników próbnego zamówienia i uwag.',
 'Zapis najczęstszych pytań i opinii odbiorców.',
 'Lista decyzji wraz z uzasadnieniem na danych.'
];
const report={
 headline:'Wdrożenie projektu od przygotowania do pierwszych testów',
 summary:'Plan przeprowadza klienta przez przygotowanie zasobów, weryfikację kosztów, test oraz ocenę zainteresowania.',
 steps:names.map((title,i)=>({title,how:hows[i],result:results[i],dependsOn:['Brak','Krok 1','Brak','', 'Krok 3',null][i]})),
 firstAction:'Sprawdź dostępne zasoby i zapisz te, których jeszcze brakuje.',
 checkpoints:['Potwierdzenie zasobów zapisane w notatkach.','Koszty zostały zestawione z posiadanym budżetem.','Wyniki pilotażu i wnioski są zapisane.']
};
// Missing field is also normal in AI output with no prerequisites.
delete report.steps[0].dependsOn;
const normalized=validateDeep('guide',report);
assert.equal(normalized.steps[0].dependsOn,'Brak');
assert.equal(normalized.steps[1].dependsOn,'Krok 1');
assert.equal(normalized.steps[2].dependsOn,'Brak');
assert.equal(normalized.steps[3].dependsOn,'Brak');
assert.equal(normalized.steps[4].dependsOn,'Krok 3');
assert.equal(normalized.steps[5].dependsOn,'Brak');
assert.deepEqual(Object.keys(normalized.steps[0]),['title','how','result','dependsOn']);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===1?{...v,dependsOn:'Krok 2'}:v)}),/kolejność zależności/);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===2?{...v,dependsOn:'Wykonaj krok 5 zanim przejdziesz dalej'}:v)}),/kolejność zależności/);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===1?{...v,dependsOn:'z'.repeat(1401)}:v)}),/Zbyt długie pole/);

// End-to-end candidates: both Gemini and OpenRouter accept short prerequisites.
let geminiCalls=0,routerCalls=0,judgeCalls=0;
const geminiResponse=x=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(x)}]}}]}),{status:200,headers:{'Content-Type':'application/json'}});
const originalFetch=globalThis.fetch;
try{
 globalThis.fetch=async (url,options)=>{
  assert.match(String(url),/openrouter\.ai/);
  assert.ok(JSON.parse(options.body).messages);
  routerCalls++;
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(report)}}]}),{status:200,headers:{'Content-Type':'application/json'}});
 };
 let count=0;
 const result=await compareStage({stage:'guide',context:{idea:'Przykład usługi'},apiKey:'dummy',primaryModel:'first-model',openRouterKey:'dummy',openRouterModel:'second-model',judgeModel:'judge-model',reserve:()=>++count<10,fetchFn:async (url)=>{
  if(String(url).includes('judge-model')){judgeCalls++;return geminiResponse({winner:'B',reason:'Wykonalne kroki.'});}
  geminiCalls++;
  return geminiResponse(report);
 }});
 assert.equal(result.review.mode,'compared');
 assert.equal(result.review.winner,'B');
 assert.equal(result.report.steps[0].dependsOn,'Brak');
 assert.equal(result.report.steps[1].dependsOn,'Krok 1');
 assert.equal(geminiCalls,1);
 assert.equal(routerCalls,1);
 assert.equal(judgeCalls,1);
}finally{globalThis.fetch=originalFetch;}
console.log('PASS v5.8.1: Brak/Krok 1/puste dependsOn, ochrona kolejności, Gemini + OpenRouter');
