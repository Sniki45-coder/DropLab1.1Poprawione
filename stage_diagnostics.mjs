/** Privacy-aware developer diagnostics for stage failures. Never log client data,
 * payloads, external provider responses, environment secrets or full prompts. */
import crypto from 'node:crypto';
const safe=x=>String(x??'').replace(/(?:sk-[a-zA-Z0-9_-]{8,}|AIza[a-zA-Z0-9_-]{15,})/g,'[REDACTED]').slice(0,180);
export function logStageFailure(stage,error){
 const diagnosticId=crypto.randomBytes(5).toString('hex');
 const code=safe(error?.code||error?.name||'STAGE_FAILURE');
 // Keep stack LOCATIONS only; never stringify the payload or provider message.
 const frames=String(error?.stack||'').split('\n').slice(1,7).filter(line=>/\s+at\s/.test(line)).map(s=>s.trim().replace(/\?.*?(?=:\d+:\d+|$)/g,'').slice(0,190));
 console.error('[DROP LAB stage error]',JSON.stringify({stage:safe(stage),diagnosticId,code,frames}));
 return diagnosticId;
}
