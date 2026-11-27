import assert from 'node:assert/strict';
import {brandContext, BRAND_SYSTEM, auditBrandDirections, normalizeBrandOutput, queryBrandGemini} from './brand_ai.mjs';
const palette={accent:'#ca8d3f',secondary:'#fff5e3',surface:'#24211f'};
const variants={
 luxe:{title:'Rzemiosło z pochodzeniem',description:'Dla klientów kupujących chleb na specjalne okazje wskazujemy pochodzenie składników. Komunikację prowadzą krótkie opisy procesu.',rationale:'Dla piekarni z odbiorem osobistym to kierunek podkreślający receptury, bez udawania certyfikatów.',positioning:'Lokalny chleb na zamówienie z przejrzystym opisem receptury i odbiorem w sklepie.',tagline:'Chleb i receptura, bez tajemnic.',values:'Rzetelność receptur, czytelne informacje o składzie.',font:'serif',tone:'premium',logoStyle:'monogram',palette,applications:['Etykieta na bochenek','Witryna punktu odbioru','Karta oferty na ladzie']},
 clean:{title:'Praktyczny odbiór codzienny',description:'Klient szukający wypieków przed pracą otrzymuje czytelny wybór produktów. Ton komunikacji podkreśla godziny odbioru.',rationale:'Piekarnia może przetestować krótką ofertę i czytelne godziny, bez obietnic całodobowej dostępności.',positioning:'Pieczywo zamawiane przez mieszkańców na wybraną godzinę odbioru w punkcie.',tagline:'Odbierz świeże po drodze.',values:'Wygoda odbioru, przewidywalna oferta, jasne zasady.',font:'sans',tone:'friendly',logoStyle:'round',palette,applications:['Tablica godzin odbioru','Formularz zamówienia','Prosty cennik przy ladzie']},
 bold:{title:'Wypieki do odkrywania',description:'Osoby szukające nowych smaków poznają zmieniające się propozycje pieczywa. Komunikacja przedstawia konkretną ofertę tygodnia.',rationale:'Propozycja może różnicować lokalne wypieki dzięki ograniczonej kolekcji, bez obiecywania nieistniejącej dystrybucji.',positioning:'Piekarnia proponująca niewielką serię nowych smaków z odbiorem w lokalu.',tagline:'Co tydzień nowy wypiek.',values:'Eksperymentowanie z recepturą, ograniczanie marnowania.',font:'sans',tone:'energetic',logoStyle:'minimal',palette,applications:['Plakat tygodniowej oferty','Naklejka limitowanej serii','Karta degustacyjna w lokalu']}
};
const source={recommended:'clean',reason:'Dla lokalnej piekarni praktyczny model odbioru będzie prostszy do sprawdzenia niż kosztowne pozycjonowanie premium.',nameIdeas:[],directions:variants};
function fails(report,opts,pattern){assert.throws(()=>normalizeBrandOutput(report,opts),pattern);}
assert.deepEqual(Object.keys(normalizeBrandOutput(source).directions),['luxe','clean','bold']);
assert.ok(BRAND_SYSTEM.includes('niezweryfikowanej przewagi'));
assert.ok(BRAND_SYSTEM.includes('istniejące logo'));
fails({...source,directions:{...variants,bold:{...variants.bold,tagline:variants.clean.tagline}}},{},/tagline/);
fails({...source,directions:{...variants,bold:{...variants.bold,positioning:variants.clean.positioning}}},{},/positioning/);
fails({...source,directions:{...variants,bold:{...variants.bold,applications:['Plakat tygodniowej oferty','PLAKAT tygodniowej oferty','Karta degustacyjna w lokalu']}}},{},/applications/);
fails({...source,directions:{...variants,clean:{...variants.clean,palette:{...palette,secondary:'#777777'}}}},{},/Nieczytelny tekst/);
fails({...source,directions:{...variants,clean:{...variants.clean,palette:{...palette,accent:'#292828'}}}},{},/kontrast akcentu/);
const shared='Chleb z naszej piekarni';
const sharedDirections=Object.fromEntries(Object.entries(variants).map(([k,v])=>[k,{...v,tagline:shared}]));
assert.equal(normalizeBrandOutput({...source,directions:sharedDirections},{sharedTaglineAllowed:true}).directions.clean.tagline,shared);
const input={project:{answers:{idea_description:{value:'Lokalna piekarnia oferująca chleby na zamówienie',informationStatus:'confirmed'}}},product:{approved:true,draft:{name:'Chleb na zamówienie',description:'Chleb odbierany w piekarni',benefits:['Skład podany na etykiecie']}},brand:{name:'Piec Rodzinny',logoData:true,tagline:shared,allowNameIdeas:true}};
const ctx=brandContext(input);
assert.equal(ctx.brand.existingName,'Piec Rodzinny');assert.equal(ctx.brand.existingLogo,true);assert.equal(ctx.brand.allowNameIdeas,false);
assert.deepEqual(normalizeBrandOutput({...source,nameIdeas:['Inna marka']},{allowNameIdeas:ctx.brand.allowNameIdeas}).nameIdeas,[]);
let calls=0;
const r=await queryBrandGemini(ctx,{apiKey:'mock-key',fetchFn:async(_url,opt)=>{
 calls++;
 const body=JSON.parse(opt.body);
 assert.equal(body.generationConfig.responseMimeType,'application/json');
 assert.ok(body.contents[0].parts[0].text.includes('Piec Rodzinny'));
 if(calls===2)assert.ok(body.contents[0].parts[0].text.includes('Poprzednia odpowiedź'));
 const directions=calls===1?{...variants,clean:{...variants.clean,positioning:variants.luxe.positioning}}:sharedDirections;
 return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({...source,directions})}]}}],usageMetadata:{promptTokenCount:200,candidatesTokenCount:300}})};
}});
assert.equal(calls,2);assert.equal(r.usage.inputTokens,400);assert.equal(r.usage.outputTokens,600);
let failedCalls=0;
await assert.rejects(()=>queryBrandGemini(ctx,{apiKey:'mock',fetchFn:async()=>{failedCalls++;return {ok:false,status:429,json:async()=>({error:{message:'Limit dostawcy'}})};}}),/Limit dostawcy/);
assert.equal(failedCalls,1);
console.log('PASS 12 kontroli jakości BRAND DEVELOPMENT v5.5, w tym ponowienie wadliwej odpowiedzi i zachowanie sloganu.');
