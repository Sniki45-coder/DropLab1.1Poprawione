import {traceJudge,changedFieldPaths} from './audit_trace.mjs';
import {stableResultHash,normalizedFailure} from './ai_loop_guard.mjs';
/** DROP LAB v5.26.7 — independent stage oversight from discovery to delivery.
 * No AI verdict can overwrite customer facts, change finance numbers, or bypass
 * the deterministic stage validator. Every review round consumes an API call.
 */
import {stageRevisionFeedback,stageRecoveryFeedback} from './independent_review.mjs';
import {enforceStageIntegrity} from './integrity_engine.mjs';
import {assertStagePrejudgeClear,stagePrejudgeDirective} from './prejudge_all_stages.mjs';

const short=v=>String(v?.message||v||'unknown').replace(/(?:sk-[a-zA-Z0-9_-]{12,}|AIza[a-zA-Z0-9_-]{20,})/g,'[redacted]').slice(0,240);
const billing=e=>/\b(?:HTTP\s*)?(?:401|402|403|429)\b|(?:billing|credit|quota|brak środków|limit zapytań|limit wywołań|brak GEMINI_API_KEY)/i.test(short(e));
const safeCode=e=>/^[A-Z][A-Z0-9_]{2,79}$/.test(String(e?.code||''))?e.code:(e?.name==='SyntaxError'?'PRODUCER_INVALID_JSON':e?.name==='AbortError'?'PRODUCER_TIMEOUT':'PRODUCER_FAILURE');
function producerFailure(stage,error,attempt){const e=Error(`${stage} producer failed after ${attempt} attempt(s): ${short(error)}`,{cause:error});e.code=safeCode(error);return e;}
export function assertedApproval(verdict,stage){
 if(!verdict?.judgeVerified)throw Error(`Judge not available for ${stage}; stage is saved only after independent verification. ${short(verdict?.reason)}`);
 if(verdict.decision!=='accept')throw Error(`Judge did not approve ${stage}: ${short(verdict.reason)}. No unreviewed output will be committed.`);
 if(verdict.critical)throw Error(`Judge flagged a critical contradiction in ${stage}.`);
 return true;
}
export async function superviseStructuredStage({stage,context,produce,review,validate=(value)=>enforceStageIntegrity(stage,value,context),maxCorrections=2,maxProducerAttempts=5}){
 if(typeof produce!=='function'||typeof review!=='function')throw Error('Missing producer or independent judge.');
 const actions=[];let output=null,feedback='',previousReport=null,lastErrorFingerprint='',repeatErrorCount=0,judgeCorrections=0,recoveryUsed=false,freshNext=false,lastVerdict=null;
 const seen=new Set();
 const recover=(iteration)=>{if(stage==='idea'||recoveryUsed||correctionLimit===0||iteration+1>=attempts||!lastVerdict?.judgeVerified)return false;recoveryUsed=true;freshNext=true;feedback=stageRecoveryFeedback(lastVerdict);actions.push({iteration:iteration+1,type:'conservative_recovery',reason:'fresh draft after unresolved review'});console.info('[DROP LAB STAGE RECOVERY]',JSON.stringify({stage,method:'fresh-conservative'}));return true;};
 const correctionLimit=Math.min(2,Math.max(0,Number(maxCorrections)||0));
 const attempts=Math.min(5,Math.max(1,Math.floor(Number(maxProducerAttempts)||5)));
 for(let iteration=0;iteration<attempts;iteration++){
  const fresh=freshNext;freshNext=false;
  try{output=await produce(feedback,fresh?null:previousReport);if(!output||!output.report||typeof output.report!=='object')throw Object.assign(Error(`Producer omitted ${stage} report.`),{code:'PRODUCER_MISSING_REPORT'});}catch(error){
   const issue=normalizedFailure(error);
   repeatErrorCount=issue===lastErrorFingerprint?repeatErrorCount+1:1;
   lastErrorFingerprint=issue;
   console.warn('[DROP LAB producer retry]',JSON.stringify({stage,attempt:iteration+1,code:safeCode(error),repeated:repeatErrorCount}));
   if(fresh||billing(error)||/^GEMINI_HTTP_5\d\d$/.test(safeCode(error))||iteration+1>=attempts)throw producerFailure(stage,error,iteration+1);
   const strategy=repeatErrorCount===1?'Correct only the failing field or format.':repeatErrorCount===2?'Simplify the output and omit optional content.':'Start a fresh minimal valid response from confirmed facts; do not repeat rejected content.';
   feedback=`${feedback.slice(0,1600)}\nINTERNAL PRODUCER REPAIR: ${short(error)}. ${strategy} Use the existing schema, preserve confirmed facts.`;
   actions.push({iteration:iteration+1,type:'producer_retry',reason:short(error)});
   continue;
  }
  const reportHash=stableResultHash(output.report);
  if(previousReport){
   const changed=changedFieldPaths(previousReport,output.report);
   traceJudge({stage,attempt:iteration+1,phase:'producer_revision',provider:output.provider||'producer',changedPaths:changed,revalidated:null});
   if(seen.has(reportHash)){if(recover(iteration))continue;const e=Error(`${stage} AI_LOOP_NO_PROGRESS: identical or cyclic output after correction; diagnostics required.`);e.code='AI_LOOP_NO_PROGRESS';throw e;}
  }
  seen.add(reportHash);previousReport=structuredClone(output.report);
  try{validate(output.report);assertStagePrejudgeClear(stage,output.report,context);}catch(error){
   // A bad draft can receive an internal producer repair request. It cannot be
   // sent forward to downstream stages, nor labelled independently reviewed.
   if(fresh||iteration+1>=attempts){const e=producerFailure(stage,error,iteration+1);e.code='DETERMINISTIC_VALIDATION_FAILED';throw e;}
   feedback=`DETERMINISTIC PRE-JUDGE VALIDATION FAILED: ${short(error)}. ${stagePrejudgeDirective(stage,context)} Correct your entire answer using only confirmed facts and the existing schema.`;
   actions.push({iteration:iteration+1,type:'deterministic_repair',reason:short(error)});
   continue;
  }
  const verdict=await review({stage,context,A:output.report,B:null});lastVerdict=verdict;
  traceJudge({stage,attempt:iteration+1,provider:verdict?.judgeProvider,phase:'early_stage_review',verdict,revalidated:verdict?.judgeVerified&&verdict?.decision==='accept'&&!verdict?.critical});
  if(verdict?.judgeVerified&&verdict.decision==='accept'&&!verdict.critical){
   validate(output.report);assertStagePrejudgeClear(stage,output.report,context);
   return {...output,review:{mode:'single_independently_reviewed',judgeVerified:true,decision:'accept',judgeProvider:verdict.judgeProvider,reason:verdict.reason,corrections:actions,sourceVerification:'saved_excerpts_only_not_full_page_verification'}};
  }
  if(!verdict?.judgeVerified)throw Error(`Independent judge unavailable at ${stage}: ${short(verdict?.reason)}. The stage was not approved.`);
  if(fresh||recoveryUsed||judgeCorrections>=correctionLimit||iteration+1>=attempts){if(recover(iteration))continue;throw Error(`Independent judge did not approve ${stage} after ${judgeCorrections} corrections: ${short(verdict.reason)}`);}
  judgeCorrections++;
  feedback=stageRevisionFeedback(verdict);
  actions.push({iteration:iteration+1,type:'judge_revision',reason:short(verdict.reason),paths:(verdict.corrections||[]).map(c=>c.path).slice(0,7)});
  // The next loop iteration submits the targeted revision to the producer.
 }
 throw Error(`Stage ${stage} exhausted internal corrections.`);
}
/** DISCOVERY has no report schema: questions themselves are judged per generated
 * batch. Each correction is rerun through validateResult by the caller. */
export async function superviseIdeaBatch({context,produce,review,maxCorrections=2}){
 return superviseStructuredStage({stage:'idea',context,produce:async (feedback,previous)=>({report:await produce(feedback,previous)}),
  review,validate:report=>{if(!Array.isArray(report.questions))throw Error('Discovery questions are missing.');},maxCorrections})
  .then(({report,review:verdict})=>({...report,review:verdict}));
}
