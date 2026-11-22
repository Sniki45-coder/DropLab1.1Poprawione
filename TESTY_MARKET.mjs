import assert from 'node:assert/strict';
import {marketContext,marketPrompt,parseMarketJson,normalizeMarketReport,groundingSources,queryMarketGemini} from './market_ai.mjs';

let checks=0;
const test=(name,fn)=>Promise.resolve().then(fn).then(()=>{checks++;console.log('✓',name);});
const report={
 research:{summary:'Piekarnia opiera się na lokalnym ruchu i częstotliwości zakupów.',signals:['Poranne zakupy pieczywa','Świeżość wyrobów'],competition:['Inne punkty piekarnicze','Sklepy spożywcze z pieczywem']},
 customer:{summary:'Klienci kupują pieczywo do codziennego spożycia.',segments:[{name:'Klient codzienny',need:'Wygodny zakup rano'},{name:'Zamówienia specjalne',need:'Dostępność pieczywa na zamówienie'}]},
 opportunity:{summary:'Można testować ofertę małych partii.',directions:['Sprawdź preferowane godziny','Testuj zamówienia z odbiorem']},
 swot:{strengths:['Możliwość świeżego wypieku'],weaknesses:['Straty niesprzedanych bochenków'],opportunities:['Oferta na zamówienie'],threats:['Koszt energii i składników']},
 limitations:['Lokalizacja piekarni nie została wskazana.']
};
const ctx=marketContext({answers:{idea_description:{value:'Piekarnia wypiekająca chleb',informationStatus:'confirmed'},idea_industry:{value:'Piekarnictwo',informationStatus:'confirmed'}}},'local','Lublin, Polska');
await test('Kontekst projektu zawiera pomysł i lokalizację',()=>{assert.equal(ctx.region,'Lublin, Polska');assert.equal(ctx.answers.length,2);});
await test('Tryb bez wyszukiwania jest opisany jako hipotezy',()=>{assert.match(marketPrompt(ctx,false),/tylko hipotezy/);});
await test('Odczyt JSON w bloku markdown',()=>{assert.deepEqual(parseMarketJson('```json\n'+JSON.stringify(report)+'\n```'),report);});
await test('Kontrola kompletności',()=>{assert.equal(normalizeMarketReport(report).customer.segments.length,2);assert.throws(()=>normalizeMarketReport({...report,swot:{strengths:[]}}));});
await test('Odrzucenie potencjalnie niebezpiecznych adresów źródeł',()=>{
 const meta={groundingChunks:[{web:{uri:'javascript:alert(1)',title:'bad'}},{web:{uri:'https://example.org/report',title:'Example'}},{web:{uri:'https://example.org/report',title:'Duplicate'}}]};
 assert.equal(groundingSources(meta).length,1);
});
const fakeFetch=async(_url,options)=>{
 const body=JSON.parse(options.body);
 assert.equal(options.headers['x-goog-api-key'],'test_secret');
 if(body.tools){assert.equal(body.tools[0].googleSearch!==undefined,true);assert.equal(body.generationConfig.responseMimeType,undefined);}
 else assert.equal(body.generationConfig.responseMimeType,'application/json');
 return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(report)}]},groundingMetadata:{webSearchQueries:['piekarnia Lublin'],groundingChunks:[{web:{uri:'https://example.org/report',title:'Źródło demonstracyjne'}}]}}],usageMetadata:{promptTokenCount:210,candidatesTokenCount:300}})};
};
await test('Analiza Gemini bez wyszukiwania nie pokazuje źródeł',async()=>{
 const output=await queryMarketGemini(ctx,{apiKey:'test_secret',searchEnabled:false,fetchFn:fakeFetch});
 assert.equal(output.sources.length,0);assert.equal(output.mode,'gemini_no_search');
});
await test('Wyszukiwanie zwraca tylko źródła z metadanych dostawcy',async()=>{
 const output=await queryMarketGemini(ctx,{apiKey:'test_secret',searchEnabled:true,fetchFn:fakeFetch});
 assert.equal(output.sources.length,1);assert.equal(output.mode,'gemini_search');assert.equal(output.searchUsed,true);
});
await test('Błędna struktura analizy jest odrzucana',async()=>{
 const fetchBad=async()=>({ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"wrong":1}'}]}}]})});
 await assert.rejects(()=>queryMarketGemini(ctx,{apiKey:'test_secret',fetchFn:fetchBad}),/niekompletna/);
});
console.log(`PASS: ${checks} kontroli Market Intelligence. Bez zewnętrznych wywołań API.`);
