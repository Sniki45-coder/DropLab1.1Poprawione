// DROP LAB v5.26.10: bounded 429 recovery, preserving existing HTTP 503 handling.
// Daily quota exhaustion and unsupported Retry-After windows are not retried.
import {paceProvider,rateRetryDecision,responseErrorPayload,logRateEvent} from './provider_rate_control.mjs';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const overloaded=response=>response?.status===503;
const validModelName=value=>/^[a-z0-9][a-z0-9._-]{2,90}$/i.test(String(value||''));
export function makeResilientGeminiFetch({
  baseFetch=null,fallbackModel='',retryDelaysMs=[900,2000],
  rateRetryCount=2,rateMaxWaitMs=16000,rateBaseMs=1600,rateMinGapMs=0,
  pause=wait,onExtraAttempt=()=>true,onEvent=()=>{}
}={}){
  const fallback=validModelName(fallbackModel)?String(fallbackModel):'';
  const send=(...args)=>(baseFetch||fetch)(...args);
  return async(requestUrl,options={})=>{
    const originalUrl=String(requestUrl);
    const model=/\/models\/([^/:]+)/.exec(originalUrl)?.[1]||'unknown';
    const dispatch=async url=>{
      await paceProvider('gemini',{minGapMs:rateMinGapMs,pause});
      let response=await send(url,options);
      for(let attempt=0;response?.status===429;attempt++){
        const body=await responseErrorPayload(response);
        const plan=rateRetryDecision({response,body,attempt,maxRetries:rateRetryCount,maxWaitMs:rateMaxWaitMs,baseMs:rateBaseMs});
        logRateEvent({provider:'gemini',phase:'ai-request',model,attempt,kind:plan.kind,retryAfterMs:plan.retryAfterMs,retry:plan.retry});
        onEvent({type:'rate_limit',provider:'gemini',model,status:429,attempt:attempt+1,kind:plan.kind,retry:plan.retry,retryAfterMs:plan.retryAfterMs});
        if(!plan.retry||options?.signal?.aborted)return response;
        await pause(plan.delayMs);
        if(options?.signal?.aborted||!onExtraAttempt())return response;
        await paceProvider('gemini',{minGapMs:rateMinGapMs,pause});
        response=await send(url,options);
      }
      return response;
    };
    let lastResponse=await dispatch(originalUrl);
    if(!overloaded(lastResponse))return lastResponse;
    const pauses=Array.isArray(retryDelaysMs)?retryDelaysMs.slice(0,3):[];
    for(const ms of pauses){
      if(options?.signal?.aborted||!onExtraAttempt())return lastResponse;
      onEvent({type:'retry',provider:'gemini',model,status:503});
      await pause(Math.min(10000,Math.max(0,Number(ms)||0)));
      if(options?.signal?.aborted)return lastResponse;
      lastResponse=await dispatch(originalUrl);
      if(!overloaded(lastResponse))return lastResponse;
    }
    const u=new URL(originalUrl);
    const encoded=u.pathname.match(/^(.*\/models\/)([^/]+)(:generateContent)$/);
    if(fallback&&encoded&&decodeURIComponent(encoded[2])!==fallback&&!options?.signal?.aborted&&onExtraAttempt()){
      u.pathname=encoded[1]+encodeURIComponent(fallback)+encoded[3];
      onEvent({type:'fallback',provider:'gemini',model:fallback,status:503});
      return dispatch(u.href);
    }
    return lastResponse;
  };
}
