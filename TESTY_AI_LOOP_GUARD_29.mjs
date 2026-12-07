import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AiLoopGuard,guardedStageRoute,fingerprintInput,normalizedFailure,stableResultHash} from './ai_loop_guard.mjs';
import {superviseStructuredStage} from './supervision_engine.mjs';

const log={info(){},warn(){},error(){}};
const P='11111111-2222-4333-8444-555555555555',U='66666666-7777-4888-8999-aaaaaaaaaaaa';
const route='/api/deep/guide';
const state=new Map();let now=1000000;let generationCount=0;
const key=(p,r)=>p+'|'+r;
// In-memory fixture mirrors the SQL transition contract. This test is NOT a
// substitute for a live Supabase migration/RLS test.
async function rpc(name,args){
 const k=key(args.p_project,args.p_route),row=state.get(k);
 if(name==='dl_ai_job_begin'){
  if(row?.status==='running'&&row.leaseUntil>now)return{state:'busy',retryAfterSeconds:Math.ceil((row.leaseUntil-now)/1000)};
  if(!row||row.fingerprint!==args.p_fingerprint){state.set(k,{fingerprint:args.p_fingerprint,status:'idle',attempts:0,repeated:0,lastError:null,until:0});}
  const r=state.get(k);
  if(r.status==='complete')return{state:'cached',response:r.response,httpStatus:200};
  if(r.status==='diagnostics')return{state:'diagnostics'};
  if(r.until>now)return{state:'cooldown',retryAfterSeconds:Math.ceil((r.until-now)/1000)};
  if(r.status==='running'&&r.leaseUntil<=now){r.repeated=r.lastError==='LEASE_EXPIRED'?r.repeated+1:1;r.lastError='LEASE_EXPIRED';if(r.repeated>=3){r.status='diagnostics';return{state:'diagnostics'};}}
  Object.assign(r,{status:'running',token:args.p_token,leaseUntil:now+args.p_lease_seconds*1000,attempts:r.attempts+1});
  return{state:'acquired',attempts:r.attempts};
 }
 if(name==='dl_ai_job_heartbeat'){
  if(!row||row.status!=='running'||row.token!==args.p_token||row.leaseUntil<=now)return false;
  row.leaseUntil=now+args.p_lease_seconds*1000;return true;
 }
 if(name==='dl_ai_job_finish'){
  if(!row||row.status!=='running'||row.token!==args.p_token||row.leaseUntil<=now)return{state:'stale'};
  if(args.p_success){Object.assign(row,{status:'complete',response:args.p_response,repeated:0});return{state:'complete',attempts:row.attempts};}
  row.repeated=row.lastError===args.p_error_fingerprint?row.repeated+1:1;
  row.lastError=args.p_error_fingerprint;row.status=row.repeated>=3?'diagnostics':'retry';row.until=now+(row.repeated===1?5000:25000);
  return{state:row.status,attempts:row.attempts,repeated:row.repeated};
 }
 throw Error('Unexpected mocked RPC '+name);
}
const guard=new AiLoopGuard({rpc,clock:()=>now,heartbeatMs:999999,leaseSeconds:600,log});
const args={userId:U,projectId:P,route,revision:7,body:Buffer.from('{"idea":"Spokane"}')};
const a=await guard.acquire(args);assert.equal(a.state,'acquired');generationCount++;
const b=await guard.acquire(args);assert.equal(b.state,'busy');assert.equal(generationCount,1);
assert.equal(await rpc('dl_ai_job_heartbeat',{p_project:P,p_route:route,p_token:a.lease.token,p_lease_seconds:600}),true);
assert.equal((await guard.finish(a.lease,{status:200,payload:{report:{title:'Ready'},review:{judgeVerified:true}}})).state,'complete');
const c=await guard.acquire(args);assert.equal(c.state,'cached');assert.equal(c.response.report.title,'Ready');assert.equal(generationCount,1);
console.log('PASS concurrent duplicate suppressed, response cached, heartbeat preserved');
const changed=await guard.acquire({...args,body:Buffer.from('{"idea":"Revised"}')});assert.equal(changed.state,'acquired');
assert.equal((await guard.finish(changed.lease,{status:502,payload:{error:'same persistent failure'}})).state,'retry');
assert.equal((await guard.acquire({...args,body:Buffer.from('{"idea":"Revised"}')})).state,'cooldown');
now+=6000;
const second=await guard.acquire({...args,body:Buffer.from('{"idea":"Revised"}')});assert.equal(second.state,'acquired');
assert.equal((await guard.finish(second.lease,{status:502,payload:{error:'same persistent failure'}})).repeated,2);
now+=26000;
const third=await guard.acquire({...args,body:Buffer.from('{"idea":"Revised"}')});assert.equal(third.state,'acquired');
assert.equal((await guard.finish(third.lease,{status:502,payload:{error:'same persistent failure'}})).state,'diagnostics');
assert.equal((await guard.acquire({...args,body:Buffer.from('{"idea":"Revised"}')})).state,'diagnostics');
assert.equal((await guard.acquire({...args,body:Buffer.from('{"idea":"New facts from client"}')})).state,'acquired');
console.log('PASS repeated error pauses the same input but a changed input can resume');
const other=await guard.acquire({...args,route:'/api/marketing/generate'});assert.equal(other.state,'acquired');
now+=601000;
assert.equal((await guard.finish(other.lease,{status:200,payload:{ok:true}})).state,'stale');
const takeover=await guard.acquire({...args,route:'/api/marketing/generate'});assert.equal(takeover.state,'acquired');
assert.equal((await guard.finish(other.lease,{status:200,payload:{ok:true}})).state,'stale');
console.log('PASS expired lease fenced, takeover allowed, stale completion rejected');
assert.notEqual(fingerprintInput({route,revision:1,body:'{}'}),fingerprintInput({route,revision:2,body:'{}'}));
assert.notEqual(fingerprintInput({route,revision:1,body:'{}'}),fingerprintInput({route,revision:1,body:'{"x":1}'}));
assert.equal(normalizedFailure('HTTP 429 at request 123456'),normalizedFailure('HTTP 429 at request 654321'));
assert.equal(stableResultHash({x:1,y:2}),stableResultHash({y:2,x:1}));
assert.notEqual(stableResultHash({x:1}),stableResultHash({x:2}));
assert.equal(guardedStageRoute('/api/report/pdf'),null);
assert.equal(guardedStageRoute('/api/finance/generate'),'finance');
console.log('PASS fingerprints and exact stage route scope');
// Correctly formed report fixture in an early stage; a producer that repeats
// unchanged content after judge rejection must not burn another judge call.
const project={language:'en'},report={questions:[{id:'Q01',text:'What is your budget for this business?'}]};
let producerCalls=0,judgeCalls=0;
await assert.rejects(superviseStructuredStage({stage:'idea',context:project,
  validate:()=>true,
  produce:async()=>{producerCalls++;return{report:structuredClone(report),provider:'mock'};},
  review:async()=>{judgeCalls++;return{judgeVerified:true,decision:'revise',critical:true,reason:'Revise the approved facts',corrections:[{path:'questions.0.text',issue:'Must reflect customer evidence',evidence:'source'}]};},
  maxCorrections:2
}),/AI_LOOP_NO_PROGRESS/);
assert.equal(producerCalls,2);assert.equal(judgeCalls,1);
console.log('PASS identical producer revision stops before a second judge charge');
const sql=readFileSync(new URL('./supabase/003_ai_job_lease.sql',import.meta.url),'utf8');
for(const fragment of ['for update','lease_token','lease_until','security definer','service_role','dl_ai_job_begin','dl_ai_job_finish','dl_ai_job_heartbeat','enable row level security'])assert.ok(sql.toLowerCase().includes(fragment));
const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
assert.match(server,/bufferRequest\(req\)/);assert.match(server,/if\(paidOwner&&guardedStageRoute/);assert.match(server,/aiLoopGuard\.finish/);assert.match(server,/AI_GUARD_STALE_COMPLETION/);
console.log('PASS SQL service-role gate and server wiring static audit');
console.log('AI LOOP GUARD 29: ALL TESTS PASS (mocked persistence; real Supabase SQL unverified)');
