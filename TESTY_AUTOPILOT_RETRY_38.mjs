/** Test actual browser function from index.html, virtual clock/no paid requests. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {stageFailureCode} from './stage_diagnostics.mjs';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('async function autoPost(url,context){'),html.indexOf('async function runAutopilot()'));
const routes=['/api/marketing/generate','/api/finance/generate','/api/launch/generate','/api/deep/reality','/api/deep/optimization','/api/deep/guide'];
const report={version:3,base:{},scenarioFactors:{},headline:'fixture',calendar:Array(30).fill({})};
const ok={status:200,payload:{report}};
const failure={status:502,payload:{error:'Pre-Judge Validation: both candidates failed',failureCode:'PREJUDGE_VALIDATION_FAILED',diagnosticId:'original-502',retryAfterSeconds:5}};
const pending={status:409,payload:{code:'AI_JOB_PENDING',retryAfterSeconds:25,error:'Waiting'}};
const run=async(route,queue)=>{
 const waits=[],calls=[],logs=[];let output,error;
 const fn=vm.runInNewContext(source+'\nautoPost',{
  fetch:async(url,options)=>{calls.push({url,body:options.body});const item=queue.shift();if(!item)throw Error('Unexpected request');if(item.network)throw Error('Network failed');return{status:item.status,ok:item.status===200,headers:{get:()=>item.header||null},json:async()=>item.payload};},
  setTimeout:(resolve,ms)=>{waits.push(ms);resolve();},AbortSignal,console:{warn:(...x)=>logs.push(x)},validLaunchReport:x=>x===report
 });
 try{output=await fn(route,{language:'en',revision:52});}catch(e){error=e;}
 assert.ok(calls.every(c=>c.url===route&&c.body===calls[0].body));
 return{waits,calls,logs,output,error};
};
for(const route of routes){
 const r=await run(route,[failure,pending,ok]);assert.equal(r.error,undefined);assert.deepEqual(r.waits,[5250,25250]);assert.equal(r.calls.length,3);assert.equal(r.logs[1][1].originalFailure.diagnosticId,'original-502');
 console.log('PASS 502 -> cooldown -> 200: '+route);
}
{
 const r=await run(routes[1],[failure,{...failure,payload:{...failure.payload,retryAfterSeconds:25}},ok]);assert.deepEqual(r.waits,[5250,25250]);assert.equal(r.calls.length,3);assert.equal(r.error,undefined);
 console.log('PASS retry budget and progressive backoff');
}
{
 const r=await run(routes[1],[failure,failure,failure]);assert.equal(r.calls.length,3);assert.equal(r.error.diagnosticId,'original-502');assert.equal(r.waits.length,2);
 const p=await run(routes[1],[failure,...Array(7).fill(pending)]);assert.equal(p.calls.length,8);assert.equal(p.error.diagnosticId,'original-502');assert.equal(p.error.status,502);
 console.log('PASS bounded retries, pending exhaustion preserves original failure');
}
{
 const r=await run(routes[0],[{...pending,header:'40'},ok]);assert.deepEqual(r.waits,[40250]);assert.equal(r.error,undefined);
 const p=await run(routes[0],[{...pending,payload:{...pending.payload,retryAfterSeconds:800}},ok]);assert.equal(p.calls.length,1);assert.equal(p.waits.length,0);assert.equal(p.error.status,409);
 console.log('PASS Retry-After header and bounded waiting; no premature retry');
}
{
 const r=await run(routes[1],[{status:503,payload:{code:'JUDGE_TEMPORARILY_UNAVAILABLE',error:'Saved answers and credit are preserved.',retryAfterSeconds:60}},ok]);assert.deepEqual(r.waits,[60250]);assert.equal(r.error,undefined);
 console.log('PASS explicit temporary judge unavailability');
}
for(const item of [{status:401,payload:{}},{status:402,payload:{}},{status:403,payload:{}},{status:429,payload:{}},{status:423,payload:{code:'AI_REQUIRES_DIAGNOSTICS'}},{status:409,payload:{code:'OTHER'}},{status:503,payload:{code:'AI_GUARD_DB_UNAVAILABLE'}},{status:502,payload:{}},{status:502,payload:{...failure.payload,failureCode:'UPSTREAM_HTTP_403'}},{status:502,payload:{...failure.payload,error:'Independent judge unavailable: Cerebras HTTP 429'}},{status:502,payload:{...failure.payload,failureCode:'AI_LOOP_NO_PROGRESS'}},{network:true},{status:200,payload:{report:{}}}]){
 const r=await run(routes[1],[item,ok]);assert.equal(r.calls.length,1);assert.equal(r.waits.length,0);assert.ok(r.error);
}
console.log('PASS no retries for auth, payment, quota, diagnostics, unknown gateway, network or invalid cached report');
assert.equal(stageFailureCode(Error('Independent judge unavailable: Cerebras HTTP 403')),'UPSTREAM_HTTP_403');
assert.equal(stageFailureCode(Error('Pre-Judge Validation: both candidates failed')),'PREJUDGE_VALIDATION_FAILED');
assert.equal(stageFailureCode(Object.assign(Error('private'),{code:'GEMINI_INVALID_JSON'})),'GEMINI_INVALID_JSON');
assert.equal(stageFailureCode(Error('private client data')),'STAGE_FAILURE');
console.log('PASS privacy-safe original diagnostic classifications');
