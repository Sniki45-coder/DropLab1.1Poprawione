import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {queryMistralJudge,resetMistralJudgeForTests,mistralCircuitState,DEFAULT_MISTRAL_JUDGE_MODEL} from './mistral_judge.mjs';
import {routeJudge} from './judge_router.mjs';
const accepted={winner:'A',decision:'accept',reason:'All verified client constraints match.',critical:false,corrections:[]};
const resp=(status,body,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json',...headers}});
const ok=(usage={prompt_tokens:120,completion_tokens:27})=>resp(200,{choices:[{message:{content:JSON.stringify(accepted)},finish_reason:'stop'}],usage});
async function test(name,run){resetMistralJudgeForTests();await run();console.log('PASS',name);}
await test('Mistral 200 strict schema, usage and provider metadata',async()=>{
 let calls=0;
 const result=await queryMistralJudge({apiKey:'fixture',system:'system',prompt:'prompt',rateMinGapMs:0,fetchFn:async(url,request)=>{
  calls++;assert.equal(url,'https://api.mistral.ai/v1/chat/completions');
  const body=JSON.parse(request.body);
  assert.equal(body.model,DEFAULT_MISTRAL_JUDGE_MODEL);
  assert.equal(body.response_format.type,'json_schema');
  assert.equal(body.response_format.json_schema.strict,true);
  assert.equal(body.response_format.json_schema.schema_definition.required.length,5);
  assert.ok(request.headers.Authorization.includes('fixture'));
  return ok();
 }});
 assert.equal(calls,1);assert.equal(result._judgeProvider,'mistral');assert.equal(result._judgeUsage.inputTokens,120);
});
await test('Mistral 429 Retry-After retries once with reservation',async()=>{
 let calls=0,charged=0;const delays=[];
 const result=await queryMistralJudge({apiKey:'fixture',system:'system',prompt:'prompt',rateMinGapMs:0,
  delay:async ms=>delays.push(ms),reserveRetry:()=>{charged++;return true;},fetchFn:async()=>++calls===1?resp(429,{error:{message:'Requests per minute limit'}},{'Retry-After':'2'}):ok()});
 assert.equal(result._judgeProvider,'mistral');assert.equal(calls,2);assert.equal(charged,1);assert.deepEqual(delays,[2000]);
});
await test('Daily hard quota immediately opens circuit and never repeats request',async()=>{
 let calls=0,charged=0;
 const quota=()=>resp(429,{error:{message:'Requests per day quota exhausted'}});
 await assert.rejects(queryMistralJudge({apiKey:'fixture',system:'s',prompt:'p',rateMinGapMs:0,fetchFn:async()=>{calls++;return quota();},reserveRetry:()=>{charged++;return true;}}),e=>e.status===429);
 assert.equal(calls,1);assert.equal(charged,0);assert.equal(mistralCircuitState().open,true);
 await assert.rejects(queryMistralJudge({apiKey:'fixture',system:'s',prompt:'p',fetchFn:async()=>{calls++;return ok();}}),e=>e.code==='JUDGE_CIRCUIT_OPEN');
 assert.equal(calls,1);
});
await test('Missing credentials do not trigger external requests',async()=>{
 let calls=0;await assert.rejects(queryMistralJudge({apiKey:'',system:'s',prompt:'p',fetchFn:async()=>{calls++;return ok();}}),e=>e.code==='JUDGE_MISSING_API_KEY');assert.equal(calls,0);
});
await test('Malformed/contradictory JSON cannot receive judgeVerified',async()=>{
 const malformed=resp(200,{choices:[{message:{content:'{broken'}}]});
 await assert.rejects(queryMistralJudge({apiKey:'fixture',system:'s',prompt:'p',rateMinGapMs:0,fetchFn:async()=>malformed}),e=>e.code==='JUDGE_INVALID_JSON');
 const conflict=resp(200,{choices:[{message:{content:JSON.stringify({...accepted,critical:true})}}]});
 await assert.rejects(queryMistralJudge({apiKey:'fixture',system:'s',prompt:'p',rateMinGapMs:0,fetchFn:async()=>conflict}),e=>e.code==='JUDGE_INVALID_VERDICT');
});
await test('HTTP 503 bounded extra attempts and then circuit opens',async()=>{
 let calls=0,charged=0;const down=()=>resp(503,{});
 for(let t=0;t<3;t++){
  await assert.rejects(queryMistralJudge({apiKey:'fixture',system:'s',prompt:'p',rateMinGapMs:0,
   reserveRetry:()=>false,fetchFn:async()=>{calls++;return down();}}),e=>e.status===503);
 }
 assert.equal(calls,3);assert.equal(mistralCircuitState().open,true);
 await assert.rejects(queryMistralJudge({apiKey:'fixture',system:'s',prompt:'p',fetchFn:async()=>{calls++;return ok();}}),e=>e.code==='JUDGE_CIRCUIT_OPEN');
 assert.equal(calls,3);assert.equal(charged,0);
});
await test('Fallback requires opt-in and separate reservation',async()=>{
 let fallbackCalls=0,charged=0,fetchCalls=0;
 const base={provider:'mistral',mistralApiKey:'fixture',system:'s',prompt:'p',
  fetchFn:async()=>{fetchCalls++;return resp(401,{error:'bad token'});},
  geminiCall:async()=>{fallbackCalls++;return accepted;},allowFallbackCall:()=>{charged++;return true;}};
 await assert.rejects(routeJudge({...base,geminiFallback:false}));
 assert.equal(fallbackCalls,0);assert.equal(charged,0);
 const result=await routeJudge({...base,geminiFallback:true});
 assert.equal(result._judgeProvider,'gemini-fallback');assert.equal(result._judgeFallbackReason,'JUDGE_CIRCUIT_OPEN');
 assert.equal(fallbackCalls,1);assert.equal(charged,1);assert.equal(fetchCalls,1);
});
await test('Provider selection rejects unsupported choices; direct Gemini explicit',async()=>{
 await assert.rejects(routeJudge({provider:'groq'}),/Unsupported/);
 const result=await routeJudge({provider:'gemini',geminiCall:async()=>accepted});
 assert.equal(result._judgeProvider,'gemini');
});
await test('Both early and deep stages use the same judge router; no live Groq branch',async()=>{
 const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 const deep=readFileSync(new URL('./comparative_ai.mjs',import.meta.url),'utf8');
 assert.match(server,/routeJudge\(/);assert.match(deep,/routeJudge\(/);
 assert.doesNotMatch(server,/queryGroqJudge\(/);assert.doesNotMatch(deep,/queryGroqJudge\(/);
 const deploy=readFileSync(new URL('./render.yaml',import.meta.url),'utf8');
 assert.match(deploy,/DROP_LAB_JUDGE_PROVIDER\s*\n\s*value: cerebras/);
 assert.match(deploy,/CEREBRAS_API_KEY\s*\n\s*sync: false/);
});
console.log('MISTRAL JUDGE 28: 9/9 PASS');
