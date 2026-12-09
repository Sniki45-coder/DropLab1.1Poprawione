/** DROP LAB v5.26.29 — request-level durable anti-loop gate.
 * SQL migration: supabase/003_ai_job_lease.sql. The service-role-only RPCs
 * provide atomic fencing, duplicate suppression and restart-safe progress.
 * This is not a background task queue: final-project workflow comes later.
 */
import crypto from 'node:crypto';

const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
export const fingerprintInput=({route,revision,body})=>digest(`${route}${(route==='/api/finance/generate'||route==='/api/product/generate')?'@service-contract-64.2':route==='/api/marketing/generate'?'@marketing-65.1':''}\0${Number(revision)}\0${Buffer.isBuffer(body)?body.toString('utf8'):String(body||'')}`);
export const normalizedFailure=(value)=>{
 const raw=String(value?.code||value?.message||value||'unknown').slice(0,1000);
 const normalized=raw.toLowerCase().replace(/(?:sk-[a-z0-9_-]{12,}|aiza[a-z0-9_-]{15,}|bearer\s+\S+)/gi,'[redacted]')
   .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi,'[uuid]').replace(/\b\d{4,}\b/g,'#')
   .replace(/\s+/g,' ').trim();
 return digest(normalized);
};
export const stableResultHash=value=>{
 const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>!['createdAt','updatedAt','timestamp','generatedAt','review'].includes(k)).map(k=>[k,sort(v[k])])):v;
 return digest(JSON.stringify(sort(value)));
};

const ROUTES={
 '/api/idea/next':'idea','/api/market/analyze':'market','/api/model/generate':'model',
 '/api/product/generate':'product','/api/brand/generate':'brand',
 '/api/marketing/generate':'marketing','/api/finance/generate':'finance',
 '/api/launch/generate':'launch',
 '/api/deep/reality':'reality','/api/deep/optimization':'optimization','/api/deep/guide':'guide','/api/report/final-judge':'final-pdf-judge'
};
export function guardedStageRoute(path){return ROUTES[path]||null;}

export class AiLoopGuard{
 constructor({rpc,clock=()=>Date.now(),heartbeatMs=25_000,leaseSeconds=600,log=console}={}){
  if(typeof rpc!=='function')throw Error('AiLoopGuard needs an RPC adapter.');
  this.rpc=rpc;this.clock=clock;this.heartbeatMs=heartbeatMs;this.leaseSeconds=leaseSeconds;this.log=log;
 }
 async acquire({userId,projectId,route,revision,body}){
  if(!guardedStageRoute(route))throw Error('Unsupported guarded AI route.');
  const fingerprint=fingerprintInput({route,revision,body}),token=crypto.randomUUID();
  const verdict=await this.rpc('dl_ai_job_begin',{p_user:userId,p_project:projectId,p_route:route,p_fingerprint:fingerprint,p_token:token,p_lease_seconds:this.leaseSeconds});
  if(!verdict?.state)throw Error('AI_GUARD_INVALID_DB_RESPONSE');
  const lease=verdict.state==='acquired'?{userId,projectId,route,fingerprint,token,startTime:this.clock(),lost:false,heartbeats:0}:null;
  return {...verdict,lease};
 }
 heartbeat(lease){
  if(!lease)return()=>{};
  let busy=false,failures=0;
  const timer=setInterval(async()=>{
   if(busy||lease.lost)return;
   busy=true;
   try{
    const result=await this.rpc('dl_ai_job_heartbeat',{p_user:lease.userId,p_project:lease.projectId,p_route:lease.route,p_token:lease.token,p_lease_seconds:this.leaseSeconds});
    if(result!==true){lease.lost=true;this.log.warn('[DROP LAB AI GUARD] lease lost route='+lease.route);}
    else{failures=0;lease.heartbeats++;}
   }catch(error){
    failures++;
    this.log.warn('[DROP LAB AI GUARD] heartbeat failed route='+lease.route+' count='+failures+'; no raw response logged');
    if(failures>=3)lease.lost=true;
   }finally{busy=false;}
  },this.heartbeatMs);
  timer.unref?.();return()=>clearInterval(timer);
 }
 async finish(lease,{status,payload}={}){
  if(!lease)return null;
  const succeeded=!lease.lost&&Number(status)>=200&&Number(status)<300;
  // The result is retained only for retry of a LOST HTTP response; there is
  // no second model charge. Never store responses bigger than the DB cap.
  const raw=succeeded?JSON.stringify(payload??{}):'';
  const cacheable=Buffer.byteLength(raw,'utf8')<=1_500_000;
  const completed=succeeded&&cacheable;
  const fingerprint=completed?null:normalizedFailure(lease.lost?'AI_GUARD_LEASE_LOST':status>=200&&status<300?'AI_GUARD_RESPONSE_TOO_LARGE':payload?.errorCode||payload?.error||`HTTP_${status||0}`);
  const response=await this.rpc('dl_ai_job_finish',{
   p_user:lease.userId,p_project:lease.projectId,p_route:lease.route,p_token:lease.token,
   p_success:completed,p_response:completed?payload:null,p_http_status:completed?status:Math.max(400,Number(status)||503),
   p_error_fingerprint:fingerprint
  });
  if(response?.state==='stale')this.log.warn('[DROP LAB AI GUARD] discarded late completion route='+lease.route);
  else this.log.info('[DROP LAB AI GUARD] route='+lease.route+' state='+response?.state+' attempts='+response?.attempts+' repeated='+response?.repeated+' elapsedMs='+(this.clock()-lease.startTime));
  return response;
 }
}
