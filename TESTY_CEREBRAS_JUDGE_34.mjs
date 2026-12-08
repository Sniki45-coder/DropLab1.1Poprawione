import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {queryCerebrasJudge,resetCerebrasJudgeForTests,cerebrasCircuitState,probeCerebrasJudge} from './cerebras_judge.mjs';
import {resetProviderPacingForTests} from './provider_rate_control.mjs';
import {routeJudge} from './judge_router.mjs';
const accepted={winner:'A',decision:'accept',critical:false,reason:'Evidence supports A',corrections:[]};
const response=(value=accepted,finish='stop')=>Response.json({choices:[{finish_reason:finish,message:{content:JSON.stringify(value),reasoning:'not part of verdict'}}],usage:{prompt_tokens:120,completion_tokens:70}});
const base={apiKey:'fixture',system:'s',prompt:'p',rateMinGapMs:0,delay:async()=>{}};
async function test(name,fn){resetCerebrasJudgeForTests();resetProviderPacingForTests();await fn();console.log('PASS',name);}
await test('Cerebras API strict schema and reasoning token budget',async()=>{
 const result=await queryCerebrasJudge({...base,fetchFn:async(url,req)=>{
  assert.equal(url,'https://api.cerebras.ai/v1/chat/completions');assert.equal(req.headers.Authorization,'Bearer fixture');const b=JSON.parse(req.body);
  assert.equal(b.model,'gpt-oss-120b');assert.equal(b.reasoning_effort,'medium');assert.equal(b.max_completion_tokens,4096);assert.equal(b.response_format.json_schema.strict,true);assert.ok(b.response_format.json_schema.schema);assert.equal(b.response_format.json_schema.schema_definition,undefined);return response();}});
 assert.equal(result._judgeProvider,'cerebras');assert.equal(result._judgeUsage.outputTokens,70);
});
await test('429 retry consumes exactly one additional reservation',async()=>{let calls=0,reserved=0;await queryCerebrasJudge({...base,fetchFn:async()=>++calls===1?Response.json({error:'rate limit'},{status:429,headers:{'retry-after':'1'}}):response(),reserveRetry:()=>{reserved++;return true;}});assert.equal(calls,2);assert.equal(reserved,1);});
await test('403 opens circuit and does not retry',async()=>{let calls=0;const args={...base,fetchFn:async()=>{calls++;return Response.json({error:'forbidden'},{status:403});},reserveRetry:()=>{throw Error('must not retry');}};await assert.rejects(queryCerebrasJudge(args),e=>e.status===403);assert.equal(cerebrasCircuitState().reason,'auth-or-billing');await assert.rejects(queryCerebrasJudge(args),e=>e.code==='JUDGE_CIRCUIT_OPEN');assert.equal(calls,1);});
await test('truncated and contradictory results cannot approve',async()=>{await assert.rejects(queryCerebrasJudge({...base,fetchFn:async()=>response(accepted,'length')}),e=>e.code==='JUDGE_INCOMPLETE_RESPONSE');await assert.rejects(queryCerebrasJudge({...base,fetchFn:async()=>response({...accepted,critical:true})}),e=>e.code==='JUDGE_INVALID_VERDICT');});
await test('malformed JSON cannot approve',async()=>{await assert.rejects(queryCerebrasJudge({...base,fetchFn:async()=>Response.json({choices:[{finish_reason:'stop',message:{content:'{broken'}}]})}),e=>e.code==='JUDGE_INVALID_JSON');});
await test('missing key fails before request',async()=>{await assert.rejects(queryCerebrasJudge({...base,apiKey:'',fetchFn:async()=>{throw Error('no network expected');}}),e=>e.code==='JUDGE_MISSING_API_KEY');});
await test('router uses Cerebras and final audit budget',async()=>{const r=await routeJudge({provider:'cerebras',cerebrasApiKey:'fixture',phase:'final-pdf-judge',fetchFn:async(_,opts)=>{assert.equal(JSON.parse(opts.body).max_completion_tokens,4096);return response();}});assert.equal(r._judgeProvider,'cerebras');});
await test('fallback remains opt-in and reserved',async()=>{let n=0;const args={provider:'cerebras',cerebrasApiKey:'fixture',fetchFn:async()=>Response.json({}, {status:403}),geminiCall:async()=>{n++;return accepted;},allowFallbackCall:()=>true};await assert.rejects(routeJudge(args));assert.equal(n,0);assert.equal((await routeJudge({...args,geminiFallback:true}))._judgeProvider,'gemini-fallback');assert.equal(n,1);});
await test('startup probe synthetic verdict only',async()=>{assert.equal((await probeCerebrasJudge({apiKey:'fixture',fetchFn:async(_,opts)=>{assert.match(opts.body,/2\+2=4/);return response();}})).ok,true);});
await test('stage judge paths pass Cerebras credentials; final export does not call AI',async()=>{const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');const deep=readFileSync(new URL('./comparative_ai.mjs',import.meta.url),'utf8');assert.equal((server.match(/routeJudge\(\{provider:judgeProvider,cerebrasApiKey,cerebrasModel:cerebrasJudgeModel/g)||[]).length,1);assert.match(server,/compareStage\(\{[^\n]+cerebrasApiKey,cerebrasJudgeModel/);assert.match(deep,/routeJudge\(\{provider:judgeProvider,cerebrasApiKey,cerebrasModel:cerebrasJudgeModel/);});
console.log('CEREBRAS JUDGE 34: 10/10 PASS');
