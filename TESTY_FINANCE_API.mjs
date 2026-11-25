import assert from 'node:assert/strict';
import http from 'node:http';
process.env.DROP_LAB_TEST='1';process.env.DROP_LAB_PROVIDER='gemini';process.env.GEMINI_API_KEY='fake-do-not-use';process.env.DROP_LAB_MAX_CALLS='5';
const raw={startup:[{name:'Pierwsze wyposażenie',amount:2000},{name:'Startowa reklama',amount:600},{name:'Materiały do sklepu',amount:1000}],fixed:[{name:'Koszty lokalu',amount:1500},{name:'Marketing lokalny',amount:300},{name:'Administracja firmy',amount:350}],price:1800,unitCost:1100,initialUnits:8,growth:.045,unit:'rowerów',assetAdvice:'Nie potwierdzono stanu sprzętu, więc istniejące aktywa trzeba sprawdzić w rzeczywistości.',rationale:'Wybrana jednostka oznacza jeden rower, a koszty zmienne uwzględniają towar i przygotowanie do wydania klientowi.',assumptions:['Wartości bez sprawdzonych faktur za zakup.','Brak sezonowości w uproszczonym modelu.','Nie znamy cen serwisu i części.','Nie uwzględniono rozliczeń podatkowych.'],checks:['Porównaj rzeczywiste hurtowe ceny rowerów.','Zweryfikuj koszty lokalu i media.','Ustal koszty pozostałych usług serwisowych.','Sprawdź możliwą liczbę sprzedaży miesięcznie.'],scenarioFactors:{pessimistic:{quantity:.6,growth:.6,description:'Mniej sprzedaży i spowolniony wzrost lokalnego popytu.'},realistic:{quantity:1,growth:1,description:'Wariant bazowy osiem rowerów w pierwszym miesiącu.'},optimistic:{quantity:1.25,growth:1.2,description:'Więcej klientów i większe zainteresowanie w regionie.'}}};
let providerCalls=0;
global.fetch=async (_url,_options)=>{providerCalls++;return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(raw)}]}}],usageMetadata:{promptTokenCount:700,candidatesTokenCount:400}}),{status:200});};
const {server}=await import('./server.mjs');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const port=server.address().port;
async function post(endpoint,data){return await new Promise((resolve,reject)=>{const req=http.request({hostname:'127.0.0.1',port,path:endpoint,method:'POST',headers:{'Content-Type':'application/json'}},res=>{let text='';res.on('data',s=>text+=s);res.on('end',()=>resolve({status:res.statusCode,data:JSON.parse(text)}));});req.on('error',reject);req.end(JSON.stringify(data));});}
const input={project:{answers:{idea_description:{value:'Sprzedaż rowerów holenderskich i serwis pogwarancyjny'}},questionTexts:{idea_description:'Co jest pomysłem?'}},market:{region:'Hrubieszów'},model:{assets:'Narzędzia do serwisu',sections:{revenue:'Sprzedaż rowerów i serwis'}},product:{approved:true,draft:{name:'Pakiet rowerowy',description:'Sklep rowerowy'}},brand:{approved:true,name:'Rowery Tomasza'},marketing:{completed:true,plan:{channels:[{name:'Facebook'}],slots:[{day:4}]}}};
try{
 const res=await post('/api/finance/generate',input);
 assert.equal(res.status,200,JSON.stringify(res));assert.equal(res.data.report.version,2);assert.equal(res.data.report.base.price,1800);assert.equal(res.data.report.brandName,'Rowery Tomasza');assert.ok(providerCalls>=1 && providerCalls<=3);const successfulCalls=providerCalls;
 const bad=await post('/api/finance/generate',{...input,marketing:{completed:false}});assert.equal(bad.status,400);assert.equal(providerCalls,successfulCalls);
 const incomplete=await post('/api/finance/generate',{...input,brand:{approved:false,name:'Rowery Tomasza'}});assert.equal(incomplete.status,400);
 console.log('PASS 7 finance HTTP API checks (mocked Gemini)');
}finally{await new Promise(resolve=>server.close(resolve));}
