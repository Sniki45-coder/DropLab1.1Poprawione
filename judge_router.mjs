/** DROP LAB v5.26.28 — one independent judge transport for all 11 stages.
 * Controlled Gemini fallback is opt-in. The original reviewer must never
 * turn a missing verdict into an approved stage.
 */
import {queryMistralJudge,DEFAULT_MISTRAL_JUDGE_MODEL} from './mistral_judge.mjs';

export async function routeJudge({provider='mistral',mistralApiKey='',mistralModel=DEFAULT_MISTRAL_JUDGE_MODEL,
 system='',prompt='',reserveRetry=()=>false,fetchFn=fetch,phase='judge',
 geminiFallback=false,geminiCall,allowFallbackCall=()=>false,onFallback=()=>{}}={}){
 if(provider==='gemini'){
  if(typeof geminiCall!=='function')throw Error('Gemini judge transport unavailable.');
  return {...await geminiCall(),_judgeProvider:'gemini'};
 }
 if(provider!=='mistral')throw Error('Unsupported independent judge provider: '+String(provider).slice(0,40));
 try{return await queryMistralJudge({apiKey:mistralApiKey,model:mistralModel,system,prompt,fetchFn,reserveRetry,phase});}
 catch(error){
  const reason=String(error?.code||error?.status||error?.name||'provider-error').slice(0,60);
  onFallback({provider:'mistral',model:mistralModel,reason,error});
  if(!geminiFallback)throw error;
  if(typeof geminiCall!=='function'||!allowFallbackCall()){
   const e=Error('Independent judge unavailable; no fallback AI call reserved.');e.code='JUDGE_FALLBACK_UNAVAILABLE';e.cause=error;throw e;
  }
  const result=await geminiCall();
  return {...result,_judgeProvider:'gemini-fallback',_judgeFallbackReason:reason};
 }
}
