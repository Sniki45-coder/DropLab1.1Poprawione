import assert from 'node:assert/strict';
import {retryAfterMs,rateRetryDecision,paceProvider,resetProviderPacingForTests} from './provider_rate_control.mjs';
import {makeResilientGeminiFetch} from './gemini_transport.mjs';
import {queryGroqJudge} from './groq_judge.mjs';
import {chooseWinner} from './comparative_ai.mjs';
let total=0;
async function test(name,fn){await fn();console.log('PASS',++total,name);}
const headers=retryAfter=>new Headers(retryAfter===null?{}:{'Retry-After':retryAfter});
const error=(status,body,{retryAfter=null}={})=>new Response(JSON.stringify(body),{status,headers:headers(retryAfter)});
const goodVerdict={winner:'A',decision:'accept',critical:false,reason:'Complete and supported marketing plan.',corrections:[]};
const groqOk=()=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(goodVerdict)}}]}),{status:200});
const geminiOk=()=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(goodVerdict)}]}}]}),{status:200});
const endpoint='https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent';
await test('Retry-After supports seconds and HTTP dates',()=>{
 assert.equal(retryAfterMs('2.5',0),2500);
 assert.equal(retryAfterMs('Fri, 02 Jan 1970 00:00:10 GMT',0),86410000); // HTTP date converts to milliseconds
 assert.equal(retryAfterMs('garbage'),null);
});
await test('Long Retry-After or daily quota is not blindly retried',()=>{
 const long={status:429,headers:headers('80')};
 assert.equal(rateRetryDecision({response:long,attempt:0}).retry,false);
 assert.equal(rateRetryDecision({response:{status:429,headers:headers('1')},body:{error:'Daily quota reached'},attempt:0}).retry,false);
});
await test('Groq 429 retries with Retry-After and charges every extra request',async()=>{
 resetProviderPacingForTests();let calls=0,charged=0;const delays=[];
 const result=await queryGroqJudge({apiKey:'fixture',system:'judge',prompt:'test',rateMinGapMs:0,delay:async(ms)=>delays.push(ms),reserveRetry:()=>{charged++;return true;},fetchFn:async()=>{calls++;return calls===1?error(429,{error:{message:'Requests per minute limit'}},{retryAfter:'2'}):groqOk();}});
 assert.equal(result._judgeProvider,'groq');assert.equal(calls,2);assert.equal(charged,1);assert.deepEqual(delays,[2000]);
});
await test('Groq persistent 429 stops after bounded attempts and never returns approval',async()=>{
 resetProviderPacingForTests();let calls=0,charged=0;
 await assert.rejects(queryGroqJudge({apiKey:'fixture',system:'judge',prompt:'test',rateMinGapMs:0,delay:async()=>{},reserveRetry:()=>{charged++;return true;},fetchFn:async()=>{calls++;return error(429,{error:{message:'Rate limit'}},{retryAfter:'0'});}}),e=>e.status===429&&e.provider==='groq');
 assert.equal(calls,3);assert.equal(charged,2);
});
await test('Groq hard quota and long provider cooldown do not retry',async()=>{
 resetProviderPacingForTests();for(const payload of [{error:{message:'Requests per day quota exhausted'}},{error:'Rate limit'}]){
  let calls=0;
  await assert.rejects(queryGroqJudge({apiKey:'fixture',system:'judge',prompt:'test',rateMinGapMs:0,delay:async()=>{},reserveRetry:()=>true,fetchFn:async()=>{calls++;return error(429,payload,{retryAfter:'65'});}}),/Groq HTTP 429/);
  assert.equal(calls,1);
 }
});
await test('Gemini 429 uses bounded retry and consumes request budget',async()=>{
 let calls=0,charged=0;const delays=[];const events=[];
 const transport=makeResilientGeminiFetch({baseFetch:async()=>{calls++;return calls===1?error(429,{error:{message:'RPM exceeded'}},{retryAfter:'1'}):geminiOk();},pause:async(ms)=>delays.push(ms),onExtraAttempt:()=>{charged++;return true;},onEvent:e=>events.push(e)});
 const response=await transport(endpoint,{method:'POST'});
 assert.equal(response.status,200);assert.equal(calls,2);assert.equal(charged,1);assert.deepEqual(delays,[1000]);assert.equal(events[0].provider,'gemini');
});
await test('Gemini long Retry-After does not block or consume quota on extra calls',async()=>{
 let calls=0,charged=0;const transport=makeResilientGeminiFetch({baseFetch:async()=>{calls++;return error(429,{error:'RPM exceeded'},{retryAfter:'120'});},pause:async()=>{throw Error('Must not wait 120 seconds');},onExtraAttempt:()=>{charged++;return true;}});
 const response=await transport(endpoint,{method:'POST'});assert.equal(response.status,429);assert.equal(calls,1);assert.equal(charged,0);
});
await test('Gemini daily quota does not trigger retries',async()=>{
 let calls=0;
 const transport=makeResilientGeminiFetch({baseFetch:async()=>{calls++;return error(429,{error:'Requests per day limit reached'},{retryAfter:'1'});},pause:async()=>{throw Error('Must not retry');},onExtraAttempt:()=>true});
 assert.equal((await transport(endpoint,{method:'POST'})).status,429);assert.equal(calls,1);
});
await test('Judge failure 429 cannot be accepted as a completed marketing stage',async()=>{
 const outcome=await chooseWinner({stage:'marketing',context:{language:'en'},A:{slots:[]},judge:async()=>{const e=Error('Groq HTTP 429');e.provider='groq';e.status=429;throw e;}});
 assert.equal(outcome.judgeVerified,false);assert.equal(outcome.judgeProvider,'none');assert.match(outcome.reason,/GROQ HTTP 429/);
});
console.log(`PASS all ${total} Providence HTTP 429 regression tests.`);
