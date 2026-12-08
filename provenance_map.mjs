/** DROP LAB v5.26.30 — deterministic provenance and dependency impact index.
 * Derived only from the saved project snapshot. Metadata is NOT a source of facts,
 * and no AI text may become a confirmed customer fact through this index.
 * Browser + server compatible: no Node-only imports, no SQL migration.
 */

export const PROVENANCE_STAGES=Object.freeze([
 {number:1,id:'idea',label:'Idea Discovery',path:'answers',pdf:'idea',dependsOn:[]},
 {number:2,id:'market',label:'Market Intelligence',path:'marketIntelligence.analysis',pdf:'market',dependsOn:[1]},
 {number:3,id:'model',label:'Business Model',path:'businessModel',pdf:'model',dependsOn:[1,2]},
 {number:4,id:'product',label:'Product Development',path:'productDevelopment.draft',pdf:'product',dependsOn:[1,3]},
 {number:5,id:'brand',label:'Brand Development',path:'brandDevelopment',pdf:'brand',dependsOn:[1,3,4]},
 {number:6,id:'marketing',label:'Marketing Strategy',path:'marketingStrategy.plan',pdf:'marketing',dependsOn:[1,2,3,4,5]},
 {number:7,id:'finance',label:'Financial Planning',path:'financialPlanning.plan',pdf:'finance',dependsOn:[1,3,4,6]},
 {number:8,id:'launch',label:'Business Launch',path:'businessLaunch.plan',pdf:'launch',dependsOn:[1,3,4,6,7]},
 {number:9,id:'reality',label:'Reality Check',path:'deepStages.reality.report',pdf:'deepStages.reality.report',dependsOn:[1,2,3,4,6,7,8]},
 {number:10,id:'optimization',label:'Business Optimization',path:'deepStages.optimization.report',pdf:'deepStages.optimization.report',dependsOn:[1,3,4,6,7,8,9]},
 {number:11,id:'guide',label:'Execution Guide',path:'deepStages.guide.report',pdf:'deepStages.guide.report',dependsOn:[1,2,3,4,5,6,7,8,9,10]}
]);

const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const brief=x=>String(x??'').slice(0,200);
// Non-cryptographic change detection; never use fingerprints for authorization.
export function provenanceFingerprint(value){
 const src=JSON.stringify(value??null);let h=2166136261;
 for(let i=0;i<src.length;i++)h=Math.imul(h^src.charCodeAt(i),16777619)>>>0;
 return h.toString(16).padStart(8,'0');
}
const answerMap=x=>Array.isArray(x)?Object.fromEntries(x.filter(r=>r?.id).map(r=>[r.id,r])):isObject(x)?x:{};
const get=(root,path)=>path.split('.').reduce((value,key)=>value?.[key],root);
function stagePayloads(s){
 return [
 s.stageApproved?{answers:s.answers}:null,
 s.marketIntelligence?.approved?s.marketIntelligence.analysis:null,
 s.businessModel?.approved?s.businessModel:null,
 s.productDevelopment?.approved?s.productDevelopment.draft:null,
 s.brandDevelopment?.approved?s.brandDevelopment:null,
 s.marketingStrategy?.completed?s.marketingStrategy.plan:null,
 s.financialPlanning?.completed?s.financialPlanning.plan:null,
 s.businessLaunch?.completed?s.businessLaunch.plan:null,
 s.deepStages?.reality?.report||null,
 s.deepStages?.optimization?.report||null,
 s.deepStages?.guide?.report||null
 ];
}
function flatLeaves(value,path,stage,kind,out,{limit=210,depth=0}={}){
 if(out.length>=limit||depth>5||value===null||value===undefined)return;
 if(Array.isArray(value)){
  for(let i=0;i<Math.min(value.length,12)&&out.length<limit;i++)flatLeaves(value[i],`${path}[${i}]`,stage,kind,out,{limit,depth:depth+1});
  return;
 }
 if(isObject(value)){
  for(const [key,val] of Object.entries(value).slice(0,45)){
   if(/^(?:logoData|imageData|base64|password|token|key|apiKey|secret)$/i.test(key))continue;
   flatLeaves(val,`${path}.${key}`,stage,kind,out,{limit,depth:depth+1});
   if(out.length>=limit)return;
  }
  return;
 }
 if(typeof value==='string'&&(value.startsWith('data:image/')||value.length>15000))return;
 if(!['number','boolean','string'].includes(typeof value)||String(value).trim()==='')return;
 out.push({stage,sourcePath:path,kind,valueType:typeof value,hash:provenanceFingerprint(value)});
}
/** Downstream closure, not just immediate dependencies. */
export function dependentStageNumbers(stage){
 const origin=Number(stage),visited=new Set(),pending=[origin];
 while(pending.length){const current=pending.shift();for(const candidate of PROVENANCE_STAGES){
  if(candidate.dependsOn.includes(current)&&!visited.has(candidate.number)){visited.add(candidate.number);pending.push(candidate.number);}
 }}
 return [...visited].sort((a,b)=>a-b);
}
function parsePreviousImpacts(previous,versions){
 const old=previous?.projectProvenance;
 if(!old||old.version!==1||!Array.isArray(old.pendingImpacts))return [];
 return old.pendingImpacts.filter(p=>{
  const target=PROVENANCE_STAGES[p.targetStage-1];
  return target&&versions[target.number]&&versions[target.number]===p.targetHash;
 }).map(p=>({...p,reason:'upstream_stage_changed'})).slice(0,40);
}
/** The provenance index is regenerated server-side on each save and never taken from the browser. */
export function buildProjectProvenance(snapshot,{previous=null}={}){
 const s=isObject(snapshot)?snapshot:{};
 const values=stagePayloads(s);
 const stageReview=isObject(s.stageReview)?s.stageReview:{};
 const versions={};
 const stages=PROVENANCE_STAGES.map((stage,i)=>{
  const active=values[i]!==null&&values[i]!==undefined&&!stageReview[i];
  const hash=active?provenanceFingerprint(values[i]):null;
  versions[stage.number]=hash;
  return {number:stage.number,id:stage.id,sourcePath:stage.path,pdfChapter:`chapter-${stage.number}`,status:!active?(values[i]?'stale':'missing'):'active',hash,dependsOn:stage.dependsOn,downstream:dependentStageNumbers(stage.number)};
 });
 const records=[];
 for(const [key,row] of Object.entries(answerMap(s.answers)).slice(0,65)){
  const val=isObject(row)?row.value??row.answer:row;
  const status=String(isObject(row)?row.informationStatus||row.status||'confirmed':'confirmed').toLowerCase();
  const kind=/^(?:confirmed|confirmed_by_user|approved|potwierdzon|zatwierdzon)/.test(status)?'client_confirmed':'unconfirmed_answer';
  flatLeaves(val,`answers.${key}.value`,1,kind,records,{limit:140});
 }
 for(const stage of PROVENANCE_STAGES.slice(1)){
  const info=stages[stage.number-1];if(info.status!=='active')continue;
  const kind=stage.number===2?'research_context':stage.number===7?'calculated_estimate':stage.number===10?'unapproved_recommendation':'accepted_ai_output';
  const stageRecords=[];flatLeaves(get(s,stage.path),stage.path,stage.number,kind,stageRecords,{limit:32});records.push(...stageRecords);
 }
 const pending=parsePreviousImpacts(previous,versions),prior=previous?stagePayloads(previous):[];
 if(previous){
  for(let i=0;i<11;i++){
   const before=prior[i],after=values[i];
   if(before===null||before===undefined||after===null||after===undefined)continue;
   if(provenanceFingerprint(before)===provenanceFingerprint(after))continue;
   const origin=i+1;
   for(const targetStage of dependentStageNumbers(origin)){
    const oldTarget=prior[targetStage-1],newTarget=values[targetStage-1];
    if(oldTarget===null||oldTarget===undefined||newTarget===null||newTarget===undefined)continue;
    const oldHash=provenanceFingerprint(oldTarget),newHash=provenanceFingerprint(newTarget);
    // If target was actually updated in the same save it is not called stale.
    if(oldHash!==newHash)continue;
    const k=`${origin}:${targetStage}`;
    if(!pending.some(p=>`${p.originStage}:${p.targetStage}`===k))pending.push({originStage:origin,targetStage,sourceHash:versions[origin],targetHash:newHash,reason:'upstream_stage_changed'});
   }
  }
 }
 const unique=[...new Map(pending.map(x=>[`${x.originStage}:${x.targetStage}`,x])).values()].slice(0,40);
 return {version:1,stages,records:records.slice(0,450),pendingImpacts:unique,
  summary:{mappedFields:records.length,activeStages:stages.filter(s=>s.status==='active').length,pendingStageRechecks:[...new Set(unique.map(p=>p.targetStage))].sort((a,b)=>a-b)}};
}

/** A bounded, no-prose, no-full-snapshot pointer set added to AI context. */
export function provenanceContext(snapshot,currentStage){
 const index=buildProjectProvenance(snapshot);
 const target=PROVENANCE_STAGES.find(s=>s.id===currentStage)?.number||12;
 const related=new Set(PROVENANCE_STAGES.find(s=>s.number===target)?.dependsOn||[]);
 related.add(1);
 const relevant=index.records.filter(r=>r.kind==='client_confirmed'||(r.stage<target&&related.has(r.stage)));
 return {version:1,stage:target===12?null:target,confirmedFactPaths:relevant.filter(r=>r.kind==='client_confirmed').slice(0,26).map(r=>r.sourcePath),
  upstreamPaths:relevant.filter(r=>r.kind!=='client_confirmed').slice(0,18).map(r=>({stage:r.stage,path:r.sourcePath,kind:r.kind})),
  stagePaths:PROVENANCE_STAGES.filter(s=>s.number===target||related.has(s.number)).map(s=>({stage:s.number,path:s.path})),
  rule:'Source paths identify where to verify a claim; they do not prove that the claim is true. User-confirmed answers override generated assumptions. Never invent or overwrite user facts.'};
}

/** PDF chapter IDs are stable even when section text is localized. */
export function pdfProvenanceIndex(snapshot){
 const index=buildProjectProvenance(snapshot);
 return {version:1,chapters:index.stages.map(s=>({chapter:s.pdfChapter,stage:s.number,sourcePath:s.sourcePath,hash:s.hash,status:s.status})),pendingImpacts:index.pendingImpacts};
}
