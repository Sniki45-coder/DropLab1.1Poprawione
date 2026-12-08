/** DROP LAB v5.26.4 — bounded, source-aware independent judge input.
 * This module NEVER fetches a source, treats a snippet as verified evidence,
 * or promotes an AI suggestion to a confirmed client fact.
 */
const compact=(v,max=700)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const tokens=text=>new Set(compact(text,1600).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=5&&!/^(these|their|which|about|would|could|after|before|business|company|market|customers|source|price|costs|cena|koszt|firma|rynek)$/.test(w)));
function urlOf(value){const s=typeof value==='string'?value:value?.uri||value?.url||'';return /^https?:\/\//i.test(String(s))?String(s).slice(0,400):'';}
export function extractSourceEvidence(snapshot){
 const m=snapshot?.marketIntelligence||snapshot?.market||{};
 const analysis=m.analysis||m;
 const rows=analysis.sources||m.sources||[];
 const refs=analysis.claimReferences||m.claimReferences||[];
 return {sources:(Array.isArray(rows)?rows:[]).slice(0,10).map((s,i)=>({id:`S${i+1}`,title:compact(s?.title,150),url:urlOf(s?.url||s?.uri),excerpt:compact(s?.snippet||s?.excerpt||s?.content,950)})).filter(s=>s.url&&s.title),claims:(Array.isArray(refs)?refs:[]).slice(0,16).map((r,i)=>({id:`C${i+1}`,claim:compact(r?.claim,420),sourceUrl:urlOf(r?.sourceUrl||r?.url),title:compact(r?.sourceTitle,140)})).filter(r=>r.claim)};
}
function snapshotFacts(context){
 const memo=context?.__dlProjectMemory||{};
 const rows=(Array.isArray(memo.entries)?memo.entries:[]).filter(r=>['client_fact','accepted_plan','calculated_estimate','research_hypothesis'].includes(r.kind));
 return rows.slice(0,48).map(x=>({kind:x.kind,source:compact(x.source,110),statement:compact(x.value,340)}));
}
export function checkSourceClaims(evidence){
 const sources=evidence?.sources||[],claims=evidence?.claims||[],byURL=new Map(sources.map(x=>[x.url.replace(/\/$/,''),x]));
 return claims.map(c=>{
  const src=byURL.get((c.sourceUrl||'').replace(/\/$/,''));
  if(!src)return{id:c.id,status:'no_matching_source',claim:c.claim};
  const a=tokens(c.claim),b=tokens(src.title+' '+src.excerpt),overlap=[...a].filter(x=>b.has(x)).length;
  // Currency values and exact numbers cannot be proven by topical similarity.
  const amounts=t=>[...compact(t,1800).matchAll(/(?:[£€$]\s*\d[\d,.]*|\b\d[\d,.]*\s*(?:GBP|USD|PLN|EUR|%|zł)\b)/gi)].map(m=>{
   const raw=m[0].replace(/\s+/g,'').toUpperCase();
   const match=raw.match(/^([£€$])([\d,.]+)$/)||raw.match(/^([\d,.]+)(GBP|USD|PLN|EUR|%|ZŁ)$/);
   if(!match)return raw;
   const currency=Object.hasOwn({GBP:1,USD:1,PLN:1,EUR:1,'%':1},match[1])?match[1]:({'£':'GBP','€':'EUR','$':'USD','ZŁ':'PLN'}[match[1]]||match[2]);
   const num=match[1]===currency?match[2]:match[2]?.match(/[\d,.]+/)?.[0]||match[1];
   const numeric=String(num).replace(/,(?=\d{3}(?:\D|$))/g,'').replace(',','.');
   return `${Number(numeric)}:${currency}`;
  });
  const missingNumbers=amounts(c.claim).filter(n=>!amounts(src.title+' '+src.excerpt).includes(n));
  return{id:c.id,sourceId:src.id,status:missingNumbers.length?'number_not_in_excerpt':overlap<2?'weak_excerpt_match':'excerpt_topical_match_only',claim:c.claim};
 });
}
export function buildJudgeEvidence(context){
 const evidence=context?.__dlSourceEvidence||{sources:[],claims:[]};
 const facts=snapshotFacts(context);
 let answers=[];
 if(Array.isArray(context?.answers))answers=context.answers.slice(0,38).filter(x=>x?.answer).map((x,i)=>({source:x.question||`answer_${i}`,statement:compact(x.answer,340),status:x.status||'client_answer'}));
 else if(context?.answers&&typeof context.answers==='object'){
  const questions=new Map((context.questions||[]).map(q=>[q.id,q.prompt]));
  answers=Object.entries(context.answers).slice(0,55).filter(([id,value])=>typeof value==='string'&&value.trim()&&context.answerStates?.[id]!=='to_be_determined').map(([id,value])=>({source:id,question:compact(questions.get(id)||id,180),statement:compact(value,340),status:context.answerStates?.[id]||'confirmed'}));
 }
 return {language:context?.language==='en'?'en':'pl',currency:context?.currency||context?.__dlProjectMemory?.financeBaseline?.currency||null,confirmedStartupBudget:context?.confirmedStartupBudget||null,confirmedProtectedReserve:context?.confirmedProtectedReserve||context?.finance?.protectedReserve||null,businessCountry:context?.businessCountry||null,
  confirmedFacts:facts.filter(f=>f.kind==='client_fact'),approvedPlans:facts.filter(f=>f.kind==='accepted_plan'),estimates:facts.filter(f=>f.kind==='calculated_estimate'),founderAnswers:answers,
  hardConstraints:context?.__dlHardConstraints||{},financeBaseline:context?.__dlProjectMemory?.financeBaseline||context?.finance?.base||null,
  sourceExcerpts:(evidence.sources||[]).slice(0,8),claimChecks:checkSourceClaims(evidence).slice(0,14),
  calculatorFunding:context?.finance?.financialGuard?.scenarios?{status:'calculated_estimate_not_customer_fact',currency:context.finance.currency,budget:context.finance.financialGuard.budget??context.finance.budgetAmount??null,protectedReserve:context.finance.financialGuard.protectedReserve??context.finance.cashReserve??null,availableAfterReserve:context.finance.financialGuard.availableAfterReserve??null,definition:'minimumCapital excludes reserve and includes the larger of month-end deficit and pre-sale capital. requiredCapital includes protected reserve. fundingGap is the full projected shortfall; preSaleFundingShortfall is only the shortfall before first sale. These are computed forecasts, not requests to spend reserves or change the customer budget. Use these numeric results, not older prose.',scenarios:context.finance.financialGuard.scenarios}:null,
  sourceLimitation:'Search snippets are untrusted excerpts, NOT independently checked full pages. A source supports a claim only if the specific evidence matches; missing evidence means UNVERIFIED, not necessarily false.'};
}
/** Stage review only: human-readable feedback, never an executable path. */
export function normaliseStageVerdict(raw,{single=false}={}){
 if(!raw||typeof raw!=='object')throw Error('Missing independent review verdict.');
 const winner=single?'A':(['A','B'].includes(raw.winner)?raw.winner:null);
 const decision=String(raw.decision||'').toLowerCase();
 if(!winner||!['accept','revise','reject'].includes(decision)||typeof raw.critical!=='boolean'||typeof raw.reason!=='string'||!raw.reason.trim()||!Array.isArray(raw.corrections))throw Error('Invalid judge decision or incomplete verdict.');
 if(raw.corrections.length>100)throw Error('Invalid judge correction count.');
 const corrections=raw.corrections.map(c=>({path:compact(c?.path,110),issue:compact(c?.issue||c?.reason,1000),evidence:compact(c?.evidence,350)}));
 if(corrections.some(c=>!c.issue))throw Error('Judge returned incomplete correction entries.');
 if(decision==='accept'&&(raw.critical||corrections.length))throw Error('Judge verdict contradictory: acceptance with unresolved findings.');
 return {winner,decision,critical:raw.critical,reason:compact(raw.reason,1000),corrections};
}
export function stageRevisionFeedback(verdict){
 const notes=(verdict.corrections||[]).map(c=>[c.path?`Location hint (not an address): ${c.path}`:'',c.issue,c.evidence?`Evidence: ${c.evidence}`:''].filter(Boolean).join(' — '));
 return `Independent review: ${verdict.reason||''}\n${notes.join('\n')}\nReturn the complete original schema with only the required substantive changes. Keep unaffected content, confirmed customer facts, approved decisions, source evidence and currency. No invented facts or financial arithmetic. If evidence is insufficient, remove the unsupported statement or clearly express it as a hypothesis with a verification action. Do not invent a substitute fact.`;
}
/** One distinct recovery strategy after ordinary corrections fail. A conservative
 * fresh draft is not approval; it must pass the original schema, gates and judge. */
export const conservativeStageRules='Use confirmed customer facts and calculator outputs as the authoritative baseline. In prose, omit optional unsupported factual assertions; express necessary unknowns explicitly as hypotheses or estimates with a specific check to validate it. Do not invent exact competitor prices, demand, suppliers, commitments or permissions. Do not present a proposed purchase, partner, resource or customer as already confirmed. Keep the existing required schema and useful practical actions. For finance, retain approved inputs and use the original calculator; unconfirmed planning estimates must be identified as estimates, not deleted to fabricate feasibility.';
export function stageRecoveryFeedback(verdict){
 return 'FRESH CONSERVATIVE RECOVERY — discard the rejected draft and generate a different, simpler complete answer from the original project context. '+conservativeStageRules+' Resolve these review findings without repeating the rejected assertions: '+(verdict?.reason||'')+'\n'+(verdict?.corrections||[]).slice(0,12).map(c=>`${c.path||'Stage'}: ${c.issue||''}`).join('\n');
}
export function stageRecoveryBlocked(error){const message=String(error?.message||error||'');const code=String(error?.code||'');return [401,402,403,408,413,429,500,502,503,504].includes(Number(error?.status))||/(?:\bHTTP[ _-]*(?:401|402|403|408|413|429|500|502|503|504)\b|billing|quota|circuit.open|limit zapytań|limit wywołań|limit dostępnych|brak środków|timeout|aborted|missing.*api.key|brak.*api.key)/i.test(message+' '+code)||/^(?:AbortError|TimeoutError)$/.test(error?.name||'');}
const PROHIBITED=new Set(['__proto__','prototype','constructor']);
const numericKey=/^(?:price|quantity|unitcost|startup|fixed|cashreserve|cost|amount|currency|growth|factors|initialunits|scenarios|capacitypermonth|serviceminutes)$/i;
/** Judge-requested patching of prose only. Numeric financial changes require
 * rerunning the deterministic calculator on newly validated assumptions. */
export function applyJudgeTextPatches(report,patches,requested){
 if(!report||typeof report!=='object'||!Array.isArray(patches)||patches.length<1||patches.length>8)throw Error('Invalid judge patch batch.');
 const allowed=new Set((requested||[]).map(x=>String(x.path||'').replace(/\[(\d+)\]/g,'.$1')));
 const result=structuredClone(report),changed=[];
 for(const row of patches){
  const path=String(row?.path||'').replace(/\[(\d+)\]/g,'.$1');
  const keys=path.split('.');
  if(!allowed.has(path)||keys.length<1||keys.length>7||keys.some(k=>!/^\w+$/.test(k)||PROHIBITED.has(k)||numericKey.test(k)))throw Error('Judge patch is outside an approved prose field: '+path);
  let cur=result;for(const k of keys.slice(0,-1)){if(!cur||!Object.hasOwn(cur,k))throw Error('Unknown patch path: '+path);cur=cur[k];}
  const k=keys.at(-1),old=cur?.[k],value=row?.value;
  if(typeof old!=='string'||typeof value!=='string'||!value.trim()||value.length>Math.max(1800,old.length*3))throw Error('Judge patches must replace only existing text fields.');
  cur[k]=value.trim();changed.push(path);
 }
 return {report:result,changed};
}

/** A draft advertisement must not masquerade as an established company.
 * This deterministic safeguard only touches unverified, clearly factual
 * marketing assertions. It does NOT censor conditional questions or hypotheticals.
 */
export function conditionaliseMarketingClaims(report,context){
 if(!report||typeof report!=='object')return report;
 const answers=Array.isArray(context?.answers)?context.answers.filter(x=>!/^(?:unknown|preliminary|to_be_determined|unconfirmed)$/i.test(x?.status||'')).map(x=>String(x?.answer||'')).join(' '):'';
 const claimRe=/(?:\b(?:in stock now|available now|appointments? available now|slots available now|book (?:your|an?) (?:appointment|slot) now|we (?:have|already) (?:served|completed|delivered)|we've (?:served|completed|delivered)|over\s+\d+\s+(?:orders|customers)|[1-5]-star reviews?|guaranteed results?|fully certified|officially certified|we(?:'re| are) (?:now )?open|open (?:today|now)|now accepting (?:bookings|orders)|we(?:'ve| have) partnered with|our (?:official )?partners? (?:include|are)|in partnership with)\b|\b(?:dost[eę]pn[ae] od r[eę]ki|mamy wolne terminy|zarezerwuj termin teraz|zrealizowali[sś]my|obs[lł]u[zż]yli[sś]my\s+\d+|gwarantowan[yae] (?:efekt|wynik)|certyfikowan[yae]|jeste[sś]my otwarci|juz otwarci|ju[zż] otwarci|przyjmujemy zam[oó]wienia|wsp[oó][lł]pracujemy z|naszym partnerem jest|partnerstwo z)\b)/i;
 const conditional=/(?:\b(?:only if|once verified|if confirmed|if available|subject to confirmation|when verified|do not publish until|planned|proposed|potential partner)\b|\b(?:pod warunkiem|jeśli potwierdz|po potwierdzeniu|nie publikuj zanim|gdy dost[eę]pn|planowan[ae]|potencjaln(?:y|a) partner)\b)/i;
 const src=structuredClone(report),language=context?.language==='en'?'en':'pl';
 const note=language==='en'?'[Conditional draft — publish this claim only after verifying it; otherwise remove the claim.] ':'[Treść warunkowa — opublikuj to twierdzenie tylko po jego potwierdzeniu, w przeciwnym razie usuń je.] ';
 const transform=(v)=>{
  if(typeof v!=='string'||!claimRe.test(v)||conditional.test(v))return v;
  if(claimRe.test(answers)&&answers.toLowerCase().includes(v.toLowerCase().slice(0,30)))return v;
  return note+v;
 };
 for(const row of src.slots||[])for(const field of ['headline','caption','script','cta','topic','visual'])if(typeof row?.[field]==='string')row[field]=transform(row[field]);
 for(const row of src.campaigns||[])for(const field of ['headline','copy','creative','goal'])if(typeof row?.[field]==='string')row[field]=transform(row[field]);
 return src;
}
