import assert from 'node:assert/strict';
import {modelContext,normalizeModelOutput,queryModelGemini} from './model_ai.mjs';

let checks=0;
const verify=(msg,fn)=>{fn();checks++;console.log('✓',msg);};
const domains=['revenue','pricing','costs','channels','operations','resources'];
const keys=['minimal','standard','ambitious'];
const example={
 project:{answers:{idea_description:{value:'Chcę otworzyć piekarnię piekącą chleb na zakwasie w Lublinie.',informationStatus:'confirmed'},idea_industry:{value:'piekarnia'}}},
 market:{approved:true,scope:'local',region:'Lublin, Polska',searchUsed:true,
 report:{research:{summary:'Piekarnia będzie konkurować lokalnie, szczególnie rano.'},customer:{summary:'Mieszkańcy kupujący pieczywo do domu.'},opportunity:{summary:'Niszowy asortyment.'},swot:{strengths:['Własne wypieki'],weaknesses:['Brak urządzeń'],opportunities:['Sprzedaż na miejscu'],threats:['Straty niesprzedanego pieczywa']},limitations:['Brak weryfikacji lokalnych cen']},sources:[{title:'Przykład źródła',url:'https://example.org'}]},
 assets:'Piec, komputer',budget:'nie wiem',team:'solo'
};
function generated(){const variant=i=>({
  revenue:'Sprzedaż chleba na zakwasie na miejscu i przez zamówienia.',
  pricing:'Ustalanie ceny na podstawie kosztu surowców i strat pieczywa.',
  costs:[null,'Mąka i energia już posiadanego pieca, opakowania i straty krótkich serii.','Surowce, dodatkowa obsługa lokalnych zamówień i energia większej produkcji.','Zakup większych ilości surowca i koszty dodatkowych punktów dystrybucji.'][i],
  channels:[null,'Bezpośredni odbiór zamówionych bochenków przez klientów piekarni.','Odbiór zamówień i rezerwacje internetowe w wybranych godzinach.','Odbiór osobisty oraz dodatkowe punkty partnerskie, pod warunkiem popytu.'][i],
  operations:[null,'Wypiek dwóch niewielkich partii na zamówienie oraz spis strat każdego dnia.','Codzienne większe partie z rezerwacją i kontrolą zwrotów niesprzedanego pieczywa.','Koordynowanie wypieków i rozdzielenie dziennej produkcji między punkty odbioru.'][i],
  resources:[null,'Sam założyciel i istniejący piec, bez zatrudniania pracowników.','Założyciel z warunkowym dodatkowym wsparciem w godzinach szczytu.','Zewnętrzni partnerzy odbioru i dopiero po weryfikacji dodatkowy pracownik.'][i]
 });return {recommended:'minimal',reason:'Piekarnia ma ograniczone zasoby, więc na początek rozsądniejsze są mniejsze serie i ograniczony asortyment.',assumptions:['Koszt lokalu nie jest znany; wymaga zbadania.'],variants:{minimal:variant(1),standard:variant(2),ambitious:variant(3)}};}
const ctx=modelContext(example);
verify('Dane własne piekarni i rynku są dostępne w kontekście',()=>{assert.equal(ctx.assets,'Piec, komputer');assert.equal(ctx.market.region,'Lublin, Polska');assert.equal(ctx.answers.length,2);});
verify('Brak opisu pomysłu jest odrzucany',()=>assert.throws(()=>modelContext({project:{answers:{}},market:example.market})));
verify('Nie można generować modelu przed zatwierdzeniem rynku',()=>assert.throws(()=>modelContext({project:example.project,market:{...example.market,approved:false}})));
const report=normalizeModelOutput(generated());
verify('Rekomendacja może być inna niż standardowa',()=>assert.equal(report.recommended,'minimal'));
verify('Wszystkie warianty mają sześć sekcji',()=>assert.equal(keys.reduce((n,k)=>n+Object.keys(report.variants[k]).length,0),18));
verify('Brak jednego wariantu jest odrzucany',()=>{const r=generated();delete r.variants.ambitious;assert.throws(()=>normalizeModelOutput(r));});
verify('Pusta sekcja jest odrzucana',()=>{const r=generated();r.variants.standard.operations='nie';assert.throws(()=>normalizeModelOutput(r));});
verify('Brak uzasadnienia jest odrzucany',()=>{const r=generated();r.reason='';assert.throws(()=>normalizeModelOutput(r));});
verify('Brak założeń jest odrzucany',()=>{const r=generated();r.assumptions=[];assert.throws(()=>normalizeModelOutput(r));});
let calls=0;
const mockFetch=async (url,init)=>{
  calls++;
  assert.ok(String(url).includes('generativelanguage.googleapis.com'));
  const payload=JSON.parse(init.body);
  assert.equal(payload.generationConfig.responseMimeType,'application/json');
  assert.ok(JSON.stringify(payload).includes('piekarnię'));
  return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(generated())}]}}],usageMetadata:{promptTokenCount:1300,candidatesTokenCount:700}})};
};
const response=await queryModelGemini(ctx,{apiKey:'fake-test-key',fetchFn:mockFetch});
verify('Dane Gemini są sprawdzane przez walidator',()=>assert.equal(response.report.variants.standard.operations.includes('pieczywa'),true));
verify('Model zwraca wykorzystanie tokenów',()=>assert.equal(response.usage.outputTokens,700));
verify('Jeden przebieg modelu wykonuje jedno wywołanie',()=>assert.equal(calls,1));
console.log('PASS:',checks,'testów etapu 03 bez płatnego API.');
