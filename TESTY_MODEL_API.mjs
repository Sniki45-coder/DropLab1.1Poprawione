/** Local HTTP integration test. Gemini responses are mocked; no network and no API charges. */
import assert from 'node:assert/strict';
process.env.DROP_LAB_TEST='1';
process.env.DROP_LAB_PROVIDER='gemini';
process.env.GEMINI_API_KEY='fake-local-test-key';
process.env.DROP_LAB_MAX_CALLS='3';
const nativeFetch=globalThis.fetch;
const base={project:{answers:{idea_description:{value:'Chcę otworzyć piekarnię z chlebem na zakwasie.'}}},market:{approved:true,scope:'local',region:'Lublin',report:{research:{summary:'Świeżość chleba'},customer:{summary:'Mieszkańcy'},opportunity:{summary:'Przedsprzedaż'},swot:{strengths:['Lokalność'],weaknesses:['Zapas'],opportunities:['Zamówienia'],threats:['Straty']}}},assets:'',budget:'',team:'unknown'};
const keys=['revenue','pricing','costs','channels','operations','resources'];
const v=i=>Object.fromEntries(keys.map(k=>[k,{
 revenue:'Sprzedaż chleba przez zamówienia i w lokalu piekarni.',
 pricing:'Cena na podstawie zużytej mąki, opakowań i strat produkcyjnych.',
 costs:['','Koszt mąki i zużycie własnego pieca przy krótkich partiach.','Koszt dodatkowej zmiany pieczenia i opakowań do zamówień.','Koszt zapasów i koordynowania większej liczby punktów odbioru.'][i],
 channels:['','Odbiór w piekarni po telefonicznym zamówieniu bochenka.','Odbiór w lokalu oraz zamówienie przez formularz internetowy.','Odbiór w lokalu i sieć partnerskich punktów wydawania chleba.'][i],
 operations:['','Mały poranny wypiek i odbiór osobisty w piekarni.','Dwie partie wypieku i podział chleba na wcześniejsze rezerwacje.','Planowanie większej produkcji i koordynowanie zewnętrznych odbiorów.'][i],
 resources:['','Założyciel używa posiadanego pieca i sam obsługuje odbiór.','Założyciel i warunkowe wsparcie przy wydawaniu zamówień.','Partnerzy odbioru i dodatkowa obsługa po weryfikacji popytu.'][i]
 }[k]]));
const report={recommended:'standard',reason:'Klient szuka rozsądnego kompromisu między kosztami a codzienną sprzedażą pieczywa w lokalnej piekarni.',assumptions:['Lokalizacja i wydatki na urządzenia nie zostały jeszcze sprawdzone.'],variants:{minimal:v(1),standard:v(2),ambitious:v(3)}};
let realCalls=0,bad=false;
globalThis.fetch=async(url,options={})=>{
 if(String(url).includes('generativelanguage.googleapis.com')){
  realCalls++;
  if(bad)return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"invalid":true}'}]}}]})};
  return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(report)}]}}],usageMetadata:{promptTokenCount:900,candidatesTokenCount:800}})};
 }
 return nativeFetch(url,options);
};
const {server}=await import('./server.mjs');
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const baseURL=`http://127.0.0.1:${server.address().port}`;
const post=async(body)=>{
 const response=await nativeFetch(baseURL+'/api/model/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 return {status:response.status,body:await response.json()};
};
let checks=0;
try{
 const status=await nativeFetch(baseURL+'/api/status').then(r=>r.json());
 assert.equal(status.active,true);checks++;
 const invalid=await post({...base,market:{approved:false}});
 assert.equal(invalid.status,400);checks++;
 const good=await post(base);
 assert.equal(good.status,200);
 assert.equal(good.body.report.recommended,'standard');checks++;
 assert.equal(good.body.usage.outputTokens,800);checks++;
 bad=true;
 const broken=await post(base);
 assert.equal(broken.status,502);checks++;
 const remaining=await nativeFetch(baseURL+'/api/status').then(r=>r.json());
 assert.equal(remaining.remainingCalls,1);checks++;
 assert.equal(realCalls,2);checks++;
 console.log('PASS backend HTTP:',checks,'checks; no provider network calls.');
}finally{await new Promise(r=>server.close(r));}
