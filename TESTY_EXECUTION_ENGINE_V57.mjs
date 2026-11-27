import assert from 'node:assert/strict';
import {validateDeep,compareStage,chooseWinner} from './comparative_ai.mjs';

const tasks=[
 ['Potwierdź dostępność zasobów','Spisz narzędzia dostępne na starcie, sprawdź ich sprawność i zestaw brakujące elementy z planem operacyjnym.','Lista sprawdzonych zasobów i braków sprzętowych.','Zapisany wykaz zasobów z Business Model.'],
 ['Zbierz rzeczywiste oferty dostaw','Wyślij zapytania do kilku dostawców, porównaj koszt zakupu i transportu oraz sprawdź budżet przed decyzją.','Zestawienie wycen i kosztów całkowitych dostawy.','Krok 1 oraz określony zakres niezbędnych zakupów.'],
 ['Przeprowadź próbę obsługi','Przetestuj przyjęcie jednego przykładowego zamówienia, zanotuj czynności, czas pracy i napotkane trudności.','Lista etapów obsługi z rzeczywistym czasem realizacji.','Krok 2 i potwierdzony dostęp do materiałów na próbę.'],
 ['Przygotuj kanał kontaktu','Skonfiguruj dostępny kanał sprzedaży, opisz produkt i przetestuj ścieżkę kontaktu z klientem bez zakupów reklam.','Gotowa, przetestowana procedura przyjmowania zgłoszeń.','Krok 3 i uzgodniony zakres oferty oraz terminy realizacji.'],
 ['Sprawdź zainteresowanie ofertą','Pokaż przygotowaną ofertę potencjalnym klientom, zapisz pytania o cenę i bariery oraz zlicz reakcje.','Zestawienie uzyskanych odpowiedzi i najczęstszych obiekcji.','Krok 4 oraz działający kanał przyjmowania zapytań.'],
 ['Zdecyduj o dalszych działaniach','Porównaj zebrane dane testowe z kosztami operacyjnymi i dostępnym czasem, wybierz zmianę do sprawdzenia.','Decyzja o dalszym teście z uzasadnieniem na danych.','Krok 5 i wyniki testu zainteresowania klientów.']
];
const report={headline:'Wdrożenie oferty na małej skali',summary:'Instrukcja rozpoczyna się od weryfikacji zasobów i kosztów, następnie przechodzi przez test oraz ocenę wyników.',steps:tasks.map(([title,how,result,dependsOn])=>({title,how,result,dependsOn})),firstAction:'Sprawdź listę istniejących zasobów i zapisz braki potrzebne do pierwszej próby.',checkpoints:['Koszty zostały zweryfikowane pisemnymi ofertami.','Jedno zgłoszenie przeszło próbny proces obsługi.','Wnioski z testu zainteresowania zostały zapisane.']};
assert.deepEqual(Object.keys(validateDeep('guide',report)),['headline','summary','steps','firstAction','checkpoints']);
assert.deepEqual(Object.keys(validateDeep('guide',report).steps[0]),['title','how','result','dependsOn']);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===1?{...v,how:report.steps[0].how}:v)}),/Powtórzona instrukcja/);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===1?{...v,title:'Krok 2: '+report.steps[0].title}:v)}),/Powtórzony cel/);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===2?{...v,result:report.steps[0].result}:v)}),/Powtórzony rezultat/);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===0?{...v,dependsOn:'Najpierw wykonaj krok 3 i potwierdź koszty.'}:v)}),/kolejność zależności/);
assert.throws(()=>validateDeep('guide',{...report,steps:report.steps.map((v,i)=>i===0?{...v,how:'Skonfiguruj stronę.'}:v)}),/Zbyt ogólna instrukcja/);
assert.throws(()=>validateDeep('guide',{...report,checkpoints:[...report.checkpoints.slice(0,2),report.checkpoints[0]]}),/Powtórzony punkt kontrolny/);

const context={idea:{description:'Serwis rowerów',budget:'4000 zł',assets:'Podstawowe narzędzia'},businessModel:{team:'Solo',assets:'Narzędzia',budget:'4000 zł'},finance:{price:150,unitCost:45,breakEvenUnits:20},launch:{weeks:[{week:1,title:'Przygotowanie',tasks:['Sprawdź dostawców']}]},reality:{headline:'Niepewny popyt'},optimization:{headline:'Mała skala na start'}};
let inspectSystem='', inspectPrompt='';
const mockFetch=async (url,options)=>{
 const body=JSON.parse(options.body); const sys=body.systemInstruction?.parts?.[0]?.text||'';
 if(String(url).includes('primary-model')){
  inspectSystem=sys;
  inspectPrompt=body.contents?.[0]?.parts?.[0]?.text||'';
 }
 const payload=String(url).includes('judge-model')?{winner:'A',reason:'Działania A są wykonalne przy zasobach.'}:report;
 return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(payload)}]}}]}),{status:200,headers:{'Content-Type':'application/json'}});
};
let calls=0;
const output=await compareStage({stage:'guide',context,apiKey:'test',primaryModel:'primary-model',secondaryModel:'secondary-model',judgeModel:'judge-model',reserve:()=>++calls<=10,fetchFn:mockFetch});
assert.equal(output.report.steps.length,6);
assert.equal(output.review.mode,'compared');
assert.match(inspectSystem,/12-tygodniowy harmonogram/);
assert.match(inspectSystem,/nie.*(?:kroku|krok).*przyszłego/i);
assert.match(inspectPrompt,/Serwis rowerów/);
let judgePrompt='';
await chooseWinner({stage:'guide',context,A:report,B:report,judge:async ({prompt})=>{judgePrompt=prompt;return{winner:'B',reason:'Kolejność jest poprawna.'};}});
assert.match(judgePrompt,/płatną promocją/);
assert.match(judgePrompt,/przy faktycznie podanym budżecie/);
console.log('PASS etap 11 v5.7: schemat API, konkretne instrukcje, duplikaty, zależności, zgodność kontekstu, porównanie AI');
