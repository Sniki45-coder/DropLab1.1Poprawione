/** Privacy-aware developer diagnostics for stage failures. Never log client data,
 * payloads, external provider responses, environment secrets or full prompts. */
import crypto from 'node:crypto';
const safe=x=>String(x??'').replace(/(?:sk-[a-zA-Z0-9_-]{8,}|AIza[a-zA-Z0-9_-]{15,})/g,'[REDACTED]').slice(0,180);
// A stable, non-sensitive classification for wrapped errors that otherwise
// appear only as "Error". Never log the full model response or prompt.
export function stageFailureCode(error){
 const message=String(error?.message||'');
 const explicit=String(error?.code||'');
 if(/^[A-Z][A-Z0-9_]{2,79}$/.test(explicit))return explicit;
 const http=message.match(/\bHTTP\s+(401|402|403|408|413|429|500|502|503|504)\b/i);
 if(http)return 'UPSTREAM_HTTP_'+http[1];
 if(/circuit open/i.test(message))return 'JUDGE_CIRCUIT_OPEN';
 if(/missing.*api.key|api.key.*missing|brak aktywnego gemini/i.test(message))return 'MISSING_API_KEY';
 if(/AI_LOOP_NO_PROGRESS/i.test(message))return 'AI_LOOP_NO_PROGRESS';
 if(/Independent judge unavailable/i.test(message))return 'JUDGE_UNAVAILABLE';
 if(/Independent review did not approve/i.test(message))return 'JUDGE_REVIEW_UNRESOLVED';
 if(/Pre-Judge Validation/i.test(message))return 'PREJUDGE_VALIDATION_FAILED';
 if(/JSON/i.test(message))return 'INVALID_JSON';
 if(error?.name==='TimeoutError'||error?.name==='AbortError')return 'UPSTREAM_TIMEOUT';
 return 'STAGE_FAILURE';
}
export function logStageFailure(stage,error){
 const diagnosticId=crypto.randomBytes(5).toString('hex');
 const code=stageFailureCode(error);
 // Keep stack LOCATIONS only; never stringify the payload or provider message.
 const frames=String(error?.stack||'').split('\n').slice(1,7).filter(line=>/\s+at\s/.test(line)).map(s=>s.trim().replace(/\?.*?(?=:\d+:\d+|$)/g,'').slice(0,190));
 console.error('[DROP LAB stage error]',JSON.stringify({stage:safe(stage),diagnosticId,code,frames}));
 return diagnosticId;
}
