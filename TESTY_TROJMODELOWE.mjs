import assert from 'node:assert/strict';
import {queryGroqJudge} from './groq_judge.mjs';
import {compareStage} from './comparative_ai.mjs';

const ok=(body,code=200)=>new Response(JSON.stringify(body),{status:code,headers:{'content-type':'application/json'}});
const verdict=(winner='B')=>ok({choices:[{message:{content:JSON.stringify({winner,reason:'Ten wariant lepiej uzasadnia założenia i ryzyka.'})}}]});
const unauthorized=ok({error:{message:'Bad key'}},401);
const overloaded=ok({error:{message:'Overloaded'}},503);
const stub={system:'Nie wymyślaj liczb.',prompt:()=> 'Kontekst testowy',normalize:x=>x,query:async()=>({report:{headline:'Wariant Gemini',risk:'Koszty wymagają potwierdzenia.'}})};
const withGroq=(options={})=>compareStage({stage:'reality',context:{name:'Usługa lokalna'},apiKey:'fake-gemini',primaryModel:'test-gemini',secondaryModel:'test-gemini',openRouterKey:'fake-openrouter',openRouterModel:'test-openrouter',judgeProvider:'groq',groqApiKey:'fake-groq',groqJudgeModel:'openai/gpt-oss-120b',reserve:()=>true,queryOverrides:{reality:stub},...options});
let count=0;
// 1) Direct Groq: endpoint, model, strict JSON and private header.
const direct=await queryGroqJudge({apiKey:'private-only',system:'System',prompt:'Prompt',fetchFn:async(url,config)=>{
 count++;
 assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
 assert.equal(config.headers.Authorization,'Bearer private-only');
 const request=JSON.parse(config.body);
 assert.equal(request.model,'openai/gpt-oss-120b');
 assert.equal(request.response_format.json_schema.strict,true);
 assert.equal(request.response_format.json_schema.schema.properties.winner.enum[1],'B');
 assert.equal(request.messages[1].content,'Prompt');
 return verdict();
}});
assert.equal(direct.winner,'B'); assert.equal(direct._judgeProvider,'groq');assert.equal(count,1);
// 2) Invalid key = never retry.
let retries=0;
await assert.rejects(queryGroqJudge({apiKey:'bad',prompt:'p',system:'s',fetchFn:async()=>{retries++;return unauthorized;},reserveRetry:()=>true}),/HTTP 401/);
assert.equal(retries,1);
// 3) 503 retry = consumes one more reserve.
let requested=0,spent=0;
const retry=await queryGroqJudge({apiKey:'bad',prompt:'p',system:'s',fetchFn:async()=>++requested===1?overloaded:verdict('A'),reserveRetry:()=>{spent++;return true;},delay:async()=>{}});
assert.equal(requested,2);assert.equal(spent,1);assert.equal(retry.winner,'A');
// 4) Strict malformed output must be rejected.
await assert.rejects(queryGroqJudge({apiKey:'k',prompt:'p',system:'s',fetchFn:async()=>ok({choices:[{message:{content:'{}'}}]})}),/niepoprawny werdykt/);
// 5) Full 3-engine flow: Gemini A + OpenRouter B + Groq judge B.
let orRequests=0, groqRequests=0, reserves=0;
const oldFetch=globalThis.fetch;
try{
 globalThis.fetch=async(url,init)=>{
  assert.match(url,/openrouter.ai/);orRequests++;
  const body=JSON.parse(init.body);assert.equal(body.model,'test-openrouter');
  return ok({choices:[{message:{content:JSON.stringify({headline:'Wariant OpenRouter',risk:'Potrzebny test popytu'})}}]});
 };
 const full=await withGroq({reserve:()=>{reserves++;return true;},groqFetchFn:async()=>{groqRequests++;return verdict('B');}});
 assert.equal(full.review.mode,'compared');assert.equal(full.review.judgeProvider,'groq');
 assert.equal(full.review.judgeVerified,true);assert.equal(full.report.headline,'Wariant OpenRouter');
 assert.equal(reserves,3);assert.equal(orRequests,1);assert.equal(groqRequests,1);
 // 6) Groq bad key, fallback OFF: do not claim verified output.
 const noFallback=await withGroq({groqFetchFn:async()=>unauthorized});
 assert.equal(noFallback.review.mode,'candidates_only');assert.equal(noFallback.review.judgeProvider,'none');
 assert.equal(noFallback.review.judgeVerified,false);
 // 7) Groq bad key, explicit Gemini fallback ON: accurate judge attribution.
 let fallbackCalls=0;
 const fallback=await withGroq({judgeGeminiFallback:true,groqFetchFn:async()=>unauthorized,fetchFn:async()=>{fallbackCalls++;return ok({candidates:[{content:{parts:[{text:JSON.stringify({winner:'B',reason:'Lepszy wariant'})}]}}]});}});
 assert.equal(fallback.review.mode,'compared');assert.equal(fallback.review.judgeProvider,'gemini-fallback');
 assert.equal(fallbackCalls,1);
 // 8) Neither judge works: still not falsely verified.
 const broken=await withGroq({judgeGeminiFallback:true,groqFetchFn:async()=>unauthorized,fetchFn:async()=>overloaded});
 assert.equal(broken.review.mode,'candidates_only');assert.equal(broken.review.judgeVerified,false);
}finally{globalThis.fetch=oldFetch;}
console.log('PASS 8 testów trzeciego AI: Groq JSON, autoryzacja, 503, 401, 3 silniki, brak cichego fallback, awaryjny Gemini, oba sędziowie nieczynni');
