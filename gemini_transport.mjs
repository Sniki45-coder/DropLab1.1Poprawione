// DROP LAB TEST: controlled recovery from Gemini API HTTP 503 (provider overload).
// 429 (quota), authorization errors and invalid requests are NOT retried or routed elsewhere.
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const overloaded = response => response?.status === 503;
const validModelName = value => /^[a-z0-9][a-z0-9._-]{2,90}$/i.test(String(value||''));

/**
 * Creates a fetch wrapper for existing Gemini modules. Only server-side API calls
 * are retried. A fallback model is attempted only after persistent HTTP 503.
 * onExtraAttempt must debit the shared call budget before every extra request.
 */
export function makeResilientGeminiFetch({
  baseFetch=null, fallbackModel='', retryDelaysMs=[900,2000],
  pause=wait, onExtraAttempt=()=>true, onEvent=()=>{}
}={}){
  const fallback=validModelName(fallbackModel)?String(fallbackModel):'';
  // Resolve global fetch at request time so local API tests can mock it safely.
  const send=(...args)=>(baseFetch||fetch)(...args);
  return async (requestUrl, options={}) => {
    const originalUrl=String(requestUrl);
    let lastResponse;
    // First request already counts toward the local limit in server.mjs.
    lastResponse=await send(originalUrl, options);
    if(!overloaded(lastResponse))return lastResponse;
    const pauses=Array.isArray(retryDelaysMs)?retryDelaysMs.slice(0,3):[];
    for(const ms of pauses){
      if(options?.signal?.aborted || !onExtraAttempt())return lastResponse;
      onEvent({type:'retry', model:new URL(originalUrl).pathname, status:503});
      await pause(Math.min(10000,Math.max(0,Number(ms)||0)));
      if(options?.signal?.aborted)return lastResponse;
      lastResponse=await send(originalUrl, options);
      if(!overloaded(lastResponse))return lastResponse;
    }
    const u=new URL(originalUrl);
    const encoded=u.pathname.match(/^(.*\/models\/)([^/]+)(:generateContent)$/);
    if(fallback && encoded && decodeURIComponent(encoded[2])!==fallback && !options?.signal?.aborted && onExtraAttempt()){
      u.pathname=encoded[1]+encodeURIComponent(fallback)+encoded[3];
      onEvent({type:'fallback',model:fallback,status:503});
      return send(u.href,options);
    }
    return lastResponse;
  };
}
