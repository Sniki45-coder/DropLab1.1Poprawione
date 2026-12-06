/** DROP LAB v5.26.10 — bounded provider rate-limit handling.
 * No API keys, prompts, user data or response bodies are ever logged.
 * This is a per-process pacing aid, NOT a cross-instance global quota solution.
 */
const slots=new Map();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function retryAfterMs(value, now=Date.now()){
 if(value===null||value===undefined||String(value).trim()==='')return null;
 const input=String(value).trim();
 if(/^\d+(?:\.\d+)?$/.test(input))return Math.max(0,Math.ceil(Number(input)*1000));
 const time=Date.parse(input);
 return Number.isFinite(time)?Math.max(0,time-now):null;
}
export function responseRetryAfterMs(response,now=Date.now()){
 const h=response?.headers;
 const get=name=>typeof h?.get==='function'?h.get(name):h?.[name]??h?.[name.toLowerCase()];
 const standard=retryAfterMs(get('retry-after'),now);
 if(standard!==null)return standard;
 // Provider-specific reset headers often contain seconds, but not all do;
 // avoid guessing their units or treating a timestamp as a duration.
 return null;
}
export function hardQuota429(payload){
 const value=typeof payload==='string'?payload:JSON.stringify(payload??{});
 return /(?:requests?\s+per\s+day|daily\s+quota|per-day|daily\s+limit|quota\s+(?:limit|exhausted).*day|free\s+tier\s+limit|billing\s+(?:required|disabled)|insufficient\s+credits|out\s+of\s+credits)/i.test(value.slice(0,1800));
}
export async function responseErrorPayload(response){
 try{
  if(typeof response?.clone==='function')return await response.clone().json();
 }catch{}
 return null;
}
export function rateRetryDecision({response,body,attempt=0,maxRetries=2,now=Date.now(),maxWaitMs=16000,baseMs=1600}={}){
 const requestedMs=responseRetryAfterMs(response,now);
 const hard=hardQuota429(body);
 const delayMs=requestedMs===null?Math.min(maxWaitMs,baseMs*Math.pow(2,attempt)):requestedMs;
 const retry=attempt<maxRetries&&!hard&&delayMs<=maxWaitMs;
 return {retry,delayMs:retry?delayMs:null,retryAfterMs:requestedMs,kind:hard?'hard-quota':requestedMs!==null&&requestedMs>maxWaitMs?'long-cooldown':'transient-or-unknown'};
}
/** Space out starts of requests to the same provider on this server instance. */
export async function paceProvider(provider,{minGapMs=0,now=()=>Date.now(),pause=wait}={}){
 if(minGapMs<=0)return;
 const start=now();const due=Math.max(start,slots.get(provider)||start);
 slots.set(provider,due+minGapMs);
 if(due>start)await pause(due-start);
}
export function resetProviderPacingForTests(){slots.clear();}
export function logRateEvent({provider,phase='request',model='',attempt=0,kind='',retryAfterMs=null,retry=false}={}){
 const safe=x=>String(x||'unknown').replace(/[^a-zA-Z0-9._/-]/g,'').slice(0,90);
 console.warn(`[DROP LAB provider 429] provider=${safe(provider)} phase=${safe(phase)} model=${safe(model)} attempt=${attempt+1} class=${safe(kind)} retry=${retry?'yes':'no'} retryAfterMs=${retryAfterMs===null?'missing':Math.round(retryAfterMs)}`);
}
