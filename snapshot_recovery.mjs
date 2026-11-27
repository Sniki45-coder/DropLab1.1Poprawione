// Pure helpers: protect generated AI results when an autosave is interrupted.
// A backup is only eligible for its own project and the same original idea.
export function progressScore(s){
 if(!s||typeof s!=='object')return -1;
 const b=[
  !!s.stageApproved,
  !!s.marketIntelligence?.analysis,
  !!s.marketIntelligence?.approved,
  !!s.businessModel?.generated,
  !!s.businessModel?.approved,
  !!s.productDevelopment?.generated,
  !!s.productDevelopment?.approved,
  !!s.brandDevelopment?.aiResult,
  !!s.brandDevelopment?.approved,
  !!s.marketingStrategy?.completed && !!s.marketingStrategy?.plan,
  !!s.financialPlanning?.completed && !!s.financialPlanning?.plan,
  !!s.businessLaunch?.completed && !!s.businessLaunch?.plan,
  !!s.deepStages?.reality?.report,
  !!s.deepStages?.optimization?.report,
  !!s.deepStages?.guide?.report,
  !!s.finalizedAt
 ];
 return b.reduce((sum,v)=>sum+Number(Boolean(v)),0);
}
export function sameProjectAndIdea(remote,local){
 if(!remote||!local||remote.version!=='2.2'||local.version!=='2.2')return false;
 if(!remote.id||!local.id||remote.id!==local.id)return false;
 // A user could modify early-stage decisions on a second device; never overwrite them with stale backups.
 const a=remote.answers||{},b=local.answers||{};
 for(const [key,value] of Object.entries(a)){
  if(!Object.prototype.hasOwnProperty.call(b,key))return false;
  if(JSON.stringify(b[key])!==JSON.stringify(value))return false;
 }
 return true;
}
export function shouldRecover(remote,local){
 if(!sameProjectAndIdea(remote,local)||progressScore(local)<=progressScore(remote))return false;
 // A more complete but older browser copy must not undo newer client edits
 // in Supabase. updatedAt is updated on meaningful changes (trace events).
 const cloudTime=Date.parse(remote.updatedAt||'');
 const backupTime=Date.parse(local.updatedAt||'');
 if(Number.isFinite(cloudTime)&&Number.isFinite(backupTime)&&backupTime<cloudTime)return false;
 return true;
}
export function pickSafestSnapshot(remote,backup){
 return shouldRecover(remote,backup)?{snapshot:backup,recovered:true}:{snapshot:remote,recovered:false};
}
