/** DROP LAB v5.26.28 — Mistral independent judge transport.
 * JSON-schema output, fail-closed verdict validation, bounded retries,
 * hard-quota circuit breaker. No prompts, API keys, or response bodies in logs.
 */
import {paceProvider,rateRetryDecision,logRateEvent} from './provider_rate_control.mjs';

export const DEFAULT_MISTRAL_JUDGE_MODEL='mistral-large-4';
export const MISTRAL_JUDGE_ENDPOINT='https://api.mistral.ai/v1/chat/completions';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const circuits=new Map();
const circuitKey=model=>`mistral:${model}`;
const MAX_FAILURES=3;
const FAILURE_WINDOW_MS=120_000;
const OPEN_MS=60_000;
const HARD_QUOTA_OPEN_MS=10*60_000;

export const mistralVerdictSchema={
 type:'object',additionalProperties:false,
 properties:{
  winner:{type:'string',enum:['A','B']},
  decision:{type:'string',enum:['accept','revise','reject']},
  reason:{type:'string'},critical:{type:'boolean'},
  corrections:{type:'array',items:{type:'object',additionalProperties:false,properties:{path:{type:'string'},issue:{type:'string'},evidence:{type:'string'}},required:['path','issue','evidence']}}
 },required:['winner','decision','reason','critical','corrections']
};
function currentCircuit(model,now){
 const key=circuitKey(model),entry=circuits.get(key)||{failures:[],openUntil:0,kind:''};
 if(entry.openUntil&&now>=entry.openUntil){entry.openUntil=0;entry.failures=[];entry.kind='';}
 return entry;
}
export function mistralCircuitState(model=DEFAULT_MISTRAL_JUDGE_MODEL,now=Date.now()){
 const entry=currentCircuit(model,now);
 return{open:entry.openUntil>now,openUntil:entry.openUntil,reason:entry.kind,failures:entry.failures.length};
}
function recordFailure(model,kind,now=Date.now()){
 const entry=currentCircuit(model,now);
 entry.failures=entry.failures.filter(t=>now-t<FAILURE_WINDOW_MS);
 entry.failures.push(now);
 if(kind==='hard-quota'||kind==='auth-or-billing'){
  entry.openUntil=now+HARD_QUOTA_OPEN_MS;entry.kind=kind;
 }else if(entry.failures.length>=MAX_FAILURES){
  entry.openUntil=now+OPEN_MS;entry.kind='repeated-failure';
 }
 circuits.set(circuitKey(model),entry);
}
function recordSuccess(model){circuits.delete(circuitKey(model));}
export function resetMistralJudgeForTests(){circuits.clear();}
function safeError(status){
 const err=Error(`Mistral Judge HTTP ${status}`);err.status=status;err.provider='mistral';err.code='JUDGE_PROVIDER_HTTP_'+status;
 return err;
}
function extractContent(raw){
 const value=raw?.choices?.[0]?.message?.content;
 if(typeof value==='string')return value;
 if(Array.isArray(value))return value.filter(part=>part?.type==='text').map(part=>part.text||'').join('');
 return '';
}
function validateVerdict(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 if(!['A','B'].includes(value.winner)||!['accept','revise','reject'].includes(value.decision))return false;
 if(typeof value.reason!=='string'||!value.reason.trim()||typeof value.critical!=='boolean'||!Array.isArray(value.corrections))return false;
 if(value.corrections.length>100||value.corrections.some(c=>!c||typeof c.path!=='string'||!c.path.trim()||typeof c.issue!=='string'||!c.issue.trim()||typeof c.evidence!=='string'))return false;
 if(value.critical&&value.decision==='accept')return false;
 if(value.decision==='revise'&&!value.corrections.length)return false;
 return true;
}
/** Caller reserves the initial AI call. Additional network retries each consume
 * a fresh reservation. Errors always propagate, never count as approval.
 */
export async function queryMistralJudge({apiKey,model=DEFAULT_MISTRAL_JUDGE_MODEL,system,prompt,fetchFn=fetch,
 reserveRetry=()=>false,delay=wait,timeoutMs=80_000,rateRetryCount=2,rateMaxWaitMs=16_000,
 rateMinGapMs=1400,phase='judge',now=()=>Date.now()}={}){
 if(!apiKey){const e=Error('MISTRAL_API_KEY missing; independent judge is not configured.');e.code='JUDGE_MISSING_API_KEY';e.provider='mistral';throw e;}
 if(!model){const e=Error('MISTRAL_JUDGE_MODEL missing.');e.code='JUDGE_MISSING_MODEL';e.provider='mistral';throw e;}
 const state=mistralCircuitState(model,now());
 if(state.open){const e=Error('Mistral Judge circuit open; provider temporarily unavailable.');e.code='JUDGE_CIRCUIT_OPEN';e.provider='mistral';e.retryAfterMs=state.openUntil-now();throw e;}
 const payload=JSON.stringify({
  model,messages:[{role:'system',content:String(system||'')},{role:'user',content:String(prompt||'')}],
  temperature:0.1,max_tokens:2400,
  response_format:{type:'json_schema',json_schema:{name:'drop_lab_judge',strict:true,schema_definition:mistralVerdictSchema}}
 });
 let attempts=0;
 while(attempts<Math.max(1,rateRetryCount+1)){
  const i=attempts++;
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   await paceProvider('mistral',{minGapMs:rateMinGapMs,pause:delay});
   const response=await fetchFn(MISTRAL_JUDGE_ENDPOINT,{method:'POST',signal:controller.signal,
    headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},body:payload});
   const raw=await response.json().catch(()=>({}));
   if(!response.ok){
    const e=safeError(response.status);
    if(response.status===429){
     const plan=rateRetryDecision({response,body:raw,attempt:i,maxRetries:rateRetryCount,maxWaitMs:rateMaxWaitMs});
     logRateEvent({provider:'mistral',phase,model,attempt:i,kind:plan.kind,retryAfterMs:plan.retryAfterMs,retry:plan.retry});
     e.rateLimitKind=plan.kind;e.retryAfterMs=plan.retryAfterMs;
     // Permanent daily quota and long cool-down are not retryable inside a job.
     if(plan.kind==='hard-quota'||plan.kind==='long-cooldown')recordFailure(model,'hard-quota',now());
     if(plan.retry&&reserveRetry()){
      clearTimeout(timer);await delay(plan.delayMs);continue;
     }
     if(!['hard-quota','long-cooldown'].includes(plan.kind))recordFailure(model,'rate-limited',now());
    }else if(response.status===400||response.status===404||response.status===422){recordFailure(model,'invalid-request',now());}
    else if(response.status===401||response.status===402||response.status===403){recordFailure(model,'auth-or-billing',now());}
    else if(response.status>=500){
     if(i<rateRetryCount&&reserveRetry()){
      clearTimeout(timer);await delay(Math.min(5000,850*2**i));continue;
     }
     recordFailure(model,'provider-error',now());
    }
    throw e;
   }
   const content=extractContent(raw);
   let parsed;
   try{parsed=JSON.parse(content);}catch{
    const e=Error('Mistral Judge returned invalid JSON.');e.code='JUDGE_INVALID_JSON';e.provider='mistral';
    console.warn('[DROP LAB judge response] provider=mistral code=JUDGE_INVALID_JSON finishReason='+String(raw?.choices?.[0]?.finish_reason||'unknown').slice(0,40)+' responseChars='+content.length);
    recordFailure(model,'invalid-json',now());throw e;
   }
   if(!validateVerdict(parsed)){
    const e=Error('Mistral Judge returned an invalid or contradictory verdict.');e.code='JUDGE_INVALID_VERDICT';e.provider='mistral';
    recordFailure(model,'invalid-verdict',now());throw e;
   }
   recordSuccess(model);
   const usage=raw?.usage||{};
   const inputTokens=Number(usage.prompt_tokens),outputTokens=Number(usage.completion_tokens);
   console.info('[DROP LAB JUDGE USAGE]',JSON.stringify({provider:'mistral',phase,model,
    inputTokens:Number.isFinite(inputTokens)?inputTokens:null,outputTokens:Number.isFinite(outputTokens)?outputTokens:null,attempts}));
   return {...parsed,reason:parsed.reason.slice(0,300),_judgeProvider:'mistral',_judgeModel:model,
    _judgeUsage:{inputTokens:Number.isFinite(inputTokens)?inputTokens:null,outputTokens:Number.isFinite(outputTokens)?outputTokens:null}};
  }catch(error){
   if(error?.name==='AbortError'||error?.name==='TimeoutError'){
    recordFailure(model,'timeout',now());
    if(i<rateRetryCount&&reserveRetry()){
     clearTimeout(timer);await delay(Math.min(5000,850*2**i));continue;
    }
   }
   throw error;
  }finally{clearTimeout(timer);}
 }
 throw Error('Mistral Judge retry budget exhausted.');
}
