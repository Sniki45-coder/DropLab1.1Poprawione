import assert from 'node:assert/strict';
import {compareStage} from './comparative_ai.mjs';
import {makeResilientGeminiFetch} from './gemini_transport.mjs';
const report={headline:'Audyt realnej wykonalności przedsiębiorstwa',summary:'Przed uruchomieniem konieczne jest sprawdzenie kosztów i dostępnych zasobów.',findings:Array.from({length:4},(_,i)=>({issue:'Nieweryfikowane założenie biznesowe numer '+i,evidence:'W projekcie nie ma dokumentu potwierdzającego ten koszt lub zasób.',severity:'medium',action:'Zebrać niezależne wyceny i zweryfikować dane przed wydatkiem.'})),nextSteps:['Zbierz potwierdzone cenniki dostawców','Policz przepustowość i czas pracy','Zrób pilotażową sprzedaż lub test popytu']};
const okGemini=(obj=report)=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(obj)}]}}]}),{status:200,headers:{'Content-Type':'application/json'}});
const fail=(status,message='error')=>new Response(JSON.stringify({error:{message}}),{status,headers:{'Content-Type':'application/json'}});
// Regression: stages 09-11 now actually use the same resilient fetch as earlier Gemini stages.
let primaryCalls=0, secondaryCalls=0, judgeCalls=0, remaining=20;
const wrapped=makeResilientGeminiFetch({baseFetch:async url=>{
 if(String(url).includes('primary-model'))return ++primaryCalls===1?fail(503,'High demand'):okGemini();
 if(String(url).includes('secondary-model')){secondaryCalls++;return okGemini();}
 if(String(url).includes('judge-model')){judgeCalls++;return okGemini({winner:'A',reason:'Kompletna analiza'});}
 throw new Error('Unexpected model in test: '+url);
},retryDelaysMs:[0],pause:async()=>{},onExtraAttempt:()=>--remaining>=0});
const result=await compareStage({stage:'reality',context:{sample:true},apiKey:'fake',primaryModel:'primary-model',secondaryModel:'secondary-model',judgeModel:'judge-model',reserve:()=>--remaining>=0,fetchFn:wrapped});
assert.equal(primaryCalls,2); assert.equal(secondaryCalls,1);assert.equal(judgeCalls,1);assert.equal(result.review.mode,'compared');
// Error message must identify the two providers independently and reveal no key.
const originalFetch=globalThis.fetch;
try{
 globalThis.fetch=async url=>{if(String(url).startsWith('https://openrouter.ai'))return fail(401,'Invalid API key');throw new Error('Unexpected URL');};
 await assert.rejects(compareStage({stage:'reality',context:{},apiKey:'fake',primaryModel:'primary-model',secondaryModel:'primary-model',openRouterKey:'sk-secret-test-not-real',openRouterModel:'test/free',reserve:()=>true,fetchFn:async()=>fail(503,'High demand')}),e=>{
  assert.match(e.message,/A \(Gemini\): HTTP 503/);assert.match(e.message,/B \(OpenRouter\): HTTP 401/);assert.doesNotMatch(e.message,/sk-secret/);return true;
 });
}finally{globalThis.fetch=originalFetch;}
console.log('PASS etap 09: retry Gemini HTTP 503, użycie osobnych modeli, bezpieczna diagnostyka OpenRouter');
