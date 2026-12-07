/** DROP LAB — privacy-conscious backend trace for the Judge Engine pipeline.
 * Default emits bounded structured diagnostics without customer responses.
 * Full normalized verdict (including all corrections) is opt-in for a
 * restricted diagnostic session: DROP_LAB_AUDIT_FULL_VERDICTS=1.
 * Never log API keys, complete prompts, or whole customer project snapshots.
 */
const clean=value=>String(value??'').replace(/(?:sk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{15,}|Bearer\s+\S+)/g,'[REDACTED_SECRET]');
const cut=(x,n=350)=>clean(x).slice(0,n);
const safePath=x=>cut(x,180);
function safeCorrections(verdict){return Array.isArray(verdict?.corrections)?verdict.corrections.map(c=>({path:safePath(c?.path),issue:cut(c?.issue,280),evidence:cut(c?.evidence,180)})).slice(0,100):[];}
export function traceJudge({stage,attempt=1,provider='unknown',model='unknown',phase='review',verdict=null,reason='',changedPaths=[],revalidated=null,fallback='',error=null,projectId=''}={}){
 const status=error?'error':verdict?.decision||'event';
 const entry={component:'judge_pipeline',stage:cut(stage,35),attempt:Number(attempt)||1,provider:cut(provider,50),model:cut(model,85),phase:cut(phase,60),status,projectId:cut(projectId,50),judgeVerified:Boolean(verdict?.judgeVerified),critical:Boolean(verdict?.critical),correctionCount:safeCorrections(verdict).length,correctionPaths:safeCorrections(verdict).map(x=>x.path),changedPaths:changedPaths.map(safePath).slice(0,80),revalidated,reason:cut(reason||verdict?.reason,450),fallback:cut(fallback,120),error:error?cut(error?.message||error,500):undefined};
 if(process.env.DROP_LAB_AUDIT_FULL_VERDICTS==='1'&&verdict)entry.verdict={winner:cut(verdict.winner,8),decision:cut(verdict.decision,12),critical:Boolean(verdict.critical),reason:cut(verdict.reason,16000),corrections:(Array.isArray(verdict.corrections)?verdict.corrections:[]).slice(0,200).map(c=>({path:safePath(c?.path),issue:cut(c?.issue,6000),evidence:cut(c?.evidence,6000)}))};
 console.info('[DROP LAB TRACE]',JSON.stringify(entry));return entry;
}
export function changedFieldPaths(a,b,{max=80,depth=0,base=''}={}){
 if(Object.is(a,b))return [];
 if(depth>=6||typeof a!==typeof b||a===null||b===null||typeof a!=='object')return [base||'$'];
 const keys=new Set([...Object.keys(a),...Object.keys(b)]),out=[];
 for(const k of keys){if(out.length>=max)break;const sub=changedFieldPaths(a[k],b[k],{max:max-out.length,depth:depth+1,base:base?base+'.'+k:k});out.push(...sub);}
 return out.slice(0,max);
}
