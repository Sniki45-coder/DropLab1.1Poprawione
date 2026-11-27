import assert from 'node:assert/strict';
import {MODEL_SYSTEM,modelContext,normalizeModelOutput,queryModelGemini} from './model_ai.mjs';
import {PRODUCT_SYSTEM,productContext,normalizeProductOutput,queryProductGemini} from './product_ai.mjs';

let checks=0;
function test(name,fn){fn();checks++;console.log('✓',name);}
const operational=['revenue','pricing','costs','channels','operations','resources'];
const base=Object.fromEntries(operational.map(x=>[x,'Piekarnia produkuje i sprzedaje kolorowy chleb na zakwasie odbierany osobiście w lokalnym punkcie.']));
function goodModel(){return {
 recommended:'minimal',reason:'Potwierdzony piec i praca jednej osoby uzasadniają rozpoczęcie od krótkich serii kolorowego chleba.',
 assumptions:['Weryfikacja kosztów mąki i zamówień przed zakupem surowców.'],
 variants:{
 minimal:{...base,costs:'Mąka i opakowania dla partii na zamówienie, energia własnego pieca.',channels:'Odbiór osobisty po zamówieniu telefonicznym pieczywa.',operations:'Rano przygotuj jedną partię wypieków i rozdziel wcześniejsze zamówienia.',resources:'Założyciel z własnym piecem i dostępem do stanowiska pieczenia.'},
 standard:{...base,costs:'Surowce na dwie partie, dodatkowe opakowania i praca przy obsłudze.',channels:'Odbiór osobisty i rezerwacje przez formularz na stronie piekarni.',operations:'Zorganizuj dwa wypieki w ciągu dnia oraz ewidencję rezerwacji.',resources:'Założyciel i okresowe wsparcie przy wydawaniu pieczywa.'},
 ambitious:{...base,costs:'Partie na większą skalę i koszt dostarczania chleba do punktów odbioru.',channels:'Odbiór osobisty oraz partnerskie punkty sprzedaży po testach popytu.',operations:'Plan partii i koordynacja przesunięć pieczywa pomiędzy punktami.',resources:'Właściciel, dodatkowy koordynator i partnerzy punktów odbioru po testach.'}
 }
};}
const detail=(s)=>`Kolorowy chleb na zakwasie dla mieszkańców okolicy: ${s}. Utrzymuj małe partie i kontroluj odrzuty.`;
const benefits=['Świeży lokalny wypiek, umożliwiający odbiór tego samego dnia.','Możliwość wyboru wersji pieczywa, dopasowanej do preferencji klienta.','Przejrzysty odbiór w punkcie, bez niepotwierdzonych obietnic dostawy.'];
const tasks=['Sprawdź koszt składników u dostawcy i przygotuj kartę kosztową.','Przygotuj próbny wypiek i zbierz uwagi o jakości pieczywa.','Spisz proces przyjęcia zamówienia i wybierz prosty kanał kontaktu.','Zaproponuj odbiór niewielkiej liczbie zainteresowanych i zanotuj reakcje.'];
const unknowns=['Koszt opakowania i poszczególnych surowców do weryfikacji.','Deklarowany popyt na lokalny wypiek pozostaje niepotwierdzony.','Dostępność miejsca spełniającego warunki wypieku do sprawdzenia.'];
function productVariant(type){const difference={
 focused:{name:'Kolorowy chleb na zamówienie',variants:'Jedna wersja kolorowego chleba na zakwasie, wypiek tylko w potwierdzonej małej partii.',delivery:'Przyjmij zamówienie przed wypiekiem, przygotuj małą partię i wydaj osobiście w punkcie.'},
 balanced:{name:'Chleb kolorowy i próbny zestaw',variants:'Dwie wersje barwionego chleba o różnych składach oraz mały zestaw próbny na życzenie.',delivery:'Rozdziel zamówienia według wersji chleba, wypiecz dwie partie i przygotuj zestawy odbioru.'},
 extended:{name:'Chleb, zestawy i odbiór partnerski',variants:'Trzy wersje kolorowego chleba, zestawy degustacyjne i opcjonalny pakiet dla lokalnych partnerów.',delivery:'Zaplanować partie trzech produktów i warunkowo uzgodnić wydawanie części zestawów w punktach partnerskich.'}
 }[type];return {...difference,description:detail(type),benefits:[...benefits],pricing:'Zsumuj składniki, opakowanie, energię i czas, następnie przetestuj akceptowalną cenę.',resources:'Piec potwierdzony w projekcie oraz surowce i opakowania do sprawdzenia.',tasks:[...tasks],unknowns:[...unknowns]};}
function goodProduct(){return {recommended:'focused',reason:'Jedna wersja chleba pozwala testować zainteresowanie przy ograniczonym personelu i znanym piecu.',variants:{focused:productVariant('focused'),balanced:productVariant('balanced'),extended:productVariant('extended')}};}

const market={approved:true,report:{research:{summary:'Hipoteza popytu na pieczywo lokalne.'},customer:{summary:'Klienci w okolicy.'},opportunity:{summary:'Rezerwacja chleba.'},swot:{strengths:'TO NIE JEST TABLICA',weaknesses:null,opportunities:[],threats:[]},limitations:'zła forma'},sources:[null]};
// Correctly shaped data remains compatible; malformed optional lists cannot crash the server.
test('03: niepoprawne opcjonalne listy źródeł i SWOT nie przerywają analizy',()=>{
 const ctx=modelContext({project:{answers:{idea_description:{value:'Piekarnia kolorowego chleba',informationStatus:'confirmed'}}},market,assets:'Piec',budget:'Kwota nieznana',team:'solo'});
 assert.equal(ctx.market.swot.strengths.length,0); assert.equal(ctx.market.sources.length,1);
});
test('03: prawidłowe warianty zachowują dokładny schemat',()=>{
 const out=normalizeModelOutput(goodModel());assert.deepEqual(Object.keys(out),['recommended','reason','assumptions','variants']);
 assert.deepEqual(Object.keys(out.variants.minimal),operational);
});
test('03: nazwanie kopii wariantami 1/2/3 nie przechodzi',()=>{
 const r=goodModel(); for(const [i,key] of ['minimal','standard','ambitious'].entries())r.variants[key]={...base,...Object.fromEntries(operational.map(f=>[f,base[f]+' Wariant '+(i+1)+'.']))};
 assert.throws(()=>normalizeModelOutput(r),/zbyt mało różnią/);
});
test('03: brak odrębnych procesów i zasobów blokuje skopiowany model',()=>{
 const r=goodModel();for(const f of ['costs','channels','operations','resources'])r.variants.standard[f]=r.variants.minimal[f];
 assert.throws(()=>normalizeModelOutput(r),/zbyt mało różnią/);
});
test('03: rekomendacja oparta na zasobach i warunkowość wpisane w instrukcje',()=>{
 assert.match(MODEL_SYSTEM,/WEWNĘTRZNE sprawdzenie spójności/);
 assert.match(MODEL_SYSTEM,/nie każ kupować ich ponownie/);
 assert.match(MODEL_SYSTEM,/potwierdzonych danych klienta/i);
});
test('04: prawidłowe warianty zachowują dokładny schemat',()=>{
 const out=normalizeProductOutput(goodProduct());
 assert.deepEqual(Object.keys(out),['recommended','reason','variants']);
 assert.deepEqual(Object.keys(out.variants.focused),['name','description','variants','pricing','delivery','resources','benefits','tasks','unknowns']);
});
test('04: identyczne produkty pod zmienioną nazwą nie przechodzą',()=>{
 const r=goodProduct();r.variants.balanced.variants=r.variants.focused.variants;
 assert.throws(()=>normalizeProductOutput(r),/niemal to samo/);
});
test('04: dopisanie jednego słowa do długiego opisu oferty nie wystarcza',()=>{
 const r=goodProduct();r.variants.balanced.variants=r.variants.focused.variants+' dodatkowy.';
 assert.throws(()=>normalizeProductOutput(r),/niemal to samo/);
});
test('04: te same zadania w jednym wariancie nie przechodzą',()=>{
 const r=goodProduct();r.variants.focused.tasks[1]=r.variants.focused.tasks[0];
 assert.throws(()=>normalizeProductOutput(r),/Powtarzające się elementy/);
});
test('04: te same korzyści nie przechodzą',()=>{
 const r=goodProduct();r.variants.focused.benefits[1]=r.variants.focused.benefits[0];
 assert.throws(()=>normalizeProductOutput(r),/Powtarzające się elementy/);
});
test('04: trzy różne niewiadome są wymagane w istniejącym schemacie',()=>{
 const r=goodProduct();r.variants.focused.unknowns.pop();
 assert.throws(()=>normalizeProductOutput(r),/Za mało/);
});
test('04: nie można podmienić wybranego modelu biznesowego',()=>{
 assert.match(PRODUCT_SYSTEM,/WYBRANYM modelem biznesowym/);
 assert.match(PRODUCT_SYSTEM,/nie proponuj modelu operacyjnego/);
 assert.match(PRODUCT_SYSTEM,/WEWNĘTRZNIE sprawdź/);
});
// Verify validators do not silently create extra report fields.
test('04: treść niezwiązana ze schematem nie jest dopisywana do raportu',()=>{
 const r=goodProduct();r.extra='niedozwolony klucz';r.variants.focused.newSection='inna sekcja';
 const norm=normalizeProductOutput(r);assert.equal('extra' in norm,false);assert.equal('newSection' in norm.variants.focused,false);
});

console.log('PASS:',checks,'testów v5.8; bez płatnych wywołań API.');
