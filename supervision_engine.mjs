import {traceJudge,changedFieldPaths} from './audit_trace.mjs';
import {stableResultHash,normalizedFailure} from './ai_loop_guard.mjs';
/** DROP LAB v5.26.7 — independent stage oversight from discovery to delivery.
 * No AI verdict can overwrite customer facts, change finance numbers, or bypass
 * the deterministic stage validator. Every review round consumes an API call.
 */
import {chooseWinner} from './comparative_ai.mjs';
import {enforceStageIntegrity} from './integrity_engine.mjs';
import {assertStagePrejudgeClear,stagePrejudgeDirective} from './prejudge_all_stages.mjs';

const short=v=>String(v?.message||v||'unknown').replace(/(?:sk-[a-zA-Z0-9_-]{12,}|AIza[a-zA-Z0-9_-]{20,})/g,'[redacted]').slice(0,240);
const billing=e=>/\b(?:HTTP\s*)?(?:401|402|403|429)\b|(?:billing|credit|quota|brak środków|limit zapytań)/i.test(short(e));
function evidenceForCorrection(verdict){return (verdict.corrections||[]).map(x=>`${x.path}: ${x.issue} (${x.evidence||'evidence missing'})`).join('\n').slice(0,2200);}
export function assertedApproval(verdict,stage){
 if(!verdict?.judgeVerified)throw Error(`Judge not available for ${stage}; stage is saved only after independent verification. ${short(verdict?.reason)}`);
 if(verdict.decision!=='accept')throw Error(`Judge did not approve ${stage}: ${short(verdict.reason)}. No unreviewed output will be committed.`);
 if(verdict.critical)throw Error(`Judge flagged a critical contradiction in ${stage}.`);
 return true;
}
export async function superviseStructuredStage({stage,context,produce,review,validate=(value)=>enforceStageIntegrity(stage,value,context),maxCorrections=2}){
 if(typeof produce!=='function'||typeof review!=='function')throw Error('Missing producer or independent judge.');
 const actions=[];let output=null,feedback='',previousReport=null,lastHash='',lastErrorFingerprint='',repeatErrorCount=0;
 for(let iteration=0;iteration<=Math.min(2,Math.max(0,Number(maxCorrections)||0));iteration++){
  try{output=await produce(feedback);}catch(error){
   const issue=normalizedFailure(error);
   repeatErrorCount=issue===lastErrorFingerprint?repeatErrorCount+1:1;
   lastErrorFingerprint=issue;
   if(repeatErrorCount>=2){const e=Error(`${stage} AI_LOOP_NO_PROGRESS: repeated producer failure; diagnostics required.`);e.code='AI_LOOP_NO_PROGRESS';throw e;}
   if(billing(error)||iteration>=maxCorrections)throw Error(`${stage} producer failed after internal recovery attempts: ${short(error)}`);
   feedback=`INTERNAL PRODUCER REPAIR: Previous answer failed parsing or validation: ${short(error)}. Regenerate the complete required JSON using confirmed client facts and the same schema.`;
   actions.push({iteration:iteration+1,type:'producer_retry',reason:short(error)});
   continue;
  }
  if(!output||!output.report||typeof output.report!=='object')throw Error(`Producer omitted ${stage} report.`);
  const reportHash=stableResultHash(output.report);
  if(previousReport){
   const changed=changedFieldPaths(previousReport,output.report);
   traceJudge({stage,attempt:iteration+1,phase:'producer_revision',provider:output.provider||'producer',changedPaths:changed,revalidated:null});
   if(reportHash===lastHash){const e=Error(`${stage} AI_LOOP_NO_PROGRESS: identical output after correction; diagnostics required.`);e.code='AI_LOOP_NO_PROGRESS';throw e;}
  }
  lastHash=reportHash;previousReport=structuredClone(output.report);
  try{validate(output.report);assertStagePrejudgeClear(stage,output.report,context);}catch(error){
   // A bad draft can receive an internal producer repair request. It cannot be
   // sent forward to downstream stages, nor labelled independently reviewed.
   if(iteration>=maxCorrections)throw Error(`${stage} failed deterministic validation after bounded internal repairs: ${short(error)}`);
   feedback=`DETERMINISTIC PRE-JUDGE VALIDATION FAILED: ${short(error)}. ${stagePrejudgeDirective(stage,context)} Correct your entire answer using only confirmed facts and the existing schema.`;
   actions.push({iteration:iteration+1,type:'deterministic_repair',reason:short(error)});
   continue;
  }
  const verdict=await review({stage,context,A:output.report,B:null});
  traceJudge({stage,attempt:iteration+1,provider:verdict?.judgeProvider,phase:'early_stage_review',verdict,revalidated:verdict?.judgeVerified&&verdict?.decision==='accept'&&!verdict?.critical});
  if(verdict?.judgeVerified&&verdict.decision==='accept'&&!verdict.critical){
   validate(output.report);assertStagePrejudgeClear(stage,output.report,context);
   return {...output,review:{mode:'single_independently_reviewed',judgeVerified:true,decision:'accept',judgeProvider:verdict.judgeProvider,reason:verdict.reason,corrections:actions,sourceVerification:'saved_excerpts_only_not_full_page_verification'}};
  }
  if(!verdict?.judgeVerified)throw Error(`Independent judge unavailable at ${stage}: ${short(verdict?.reason)}. The stage was not approved.`);
  if(iteration>=maxCorrections)throw Error(`Independent judge did not approve ${stage} after ${iteration} corrections: ${short(verdict.reason)}`);
  feedback=`INDEPENDENT JUDGE REQUIRES REVISION (do not hand correction to the customer):\n${evidenceForCorrection(verdict)||short(verdict.reason)}\nRegenerate the COMPLETE existing JSON schema with only the required internal corrections. Preserve all confirmed client constraints, currency, quantities and approved decisions. Do not invent sources or financial arithmetic.`;
  actions.push({iteration:iteration+1,type:'judge_revision',reason:short(verdict.reason),paths:(verdict.corrections||[]).map(c=>c.path).slice(0,7)});
  // The next loop iteration submits the targeted revision to the producer.
 }
 throw Error(`Stage ${stage} exhausted internal corrections.`);
}
/** DISCOVERY has no report schema: questions themselves are judged per generated
 * batch. Each correction is rerun through validateResult by the caller. */
export async function superviseIdeaBatch({context,produce,review,maxCorrections=2}){
 return superviseStructuredStage({stage:'idea',context,produce:async feedback=>({report:await produce(feedback)}),
  review,validate:report=>{if(!Array.isArray(report.questions))throw Error('Discovery questions are missing.');},maxCorrections})
  .then(({report,review:verdict})=>({...report,review:verdict}));
}
