/** Live HTTP integration test with a deliberately mocked local Supabase API.
 * Does NOT call Gemini/Mistral or write to the user's real Supabase.
 */
import assert from 'node:assert/strict';
import http from 'node:http';
const USER='11111111-2222-4333-8444-555555555555';
const PROJECT='66666666-7777-4888-8999-aaaaaaaaaaaa';
let dbMode='cached',finishCalls=0,authCount=0,beginCalls=0,finishMode='retry',repeated=1;
const mock=http.createServer(async(req,res)=>{
 let body='';for await(const chunk of req)body+=chunk.toString('utf8');
 const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 if(req.url.startsWith('/auth/v1/user')){authCount++;return send(200,{id:req.headers.authorization==='Bearer outsider'?'99999999-2222-4333-8444-555555555555':USER,email:'fixture@example.invalid'});}
 if(req.url.startsWith('/rest/v1/dl_ai_jobs'))return send(200,[{project_id:PROJECT,route:'/api/deep/guide',status:'diagnostics',attempts:3,repeated:3}]);
 if(req.url.includes('/rpc/dl_ai_job_admin_reset'))return send(200,{state:'reset'});
 if(req.url.startsWith('/rest/v1/dl_projects'))return send(200,[{id:PROJECT,user_id:USER,revision:7,status:'active',stage:4,snapshot:{language:'en'}}]);
 if(req.url.includes('/rpc/dl_ai_job_begin')){
  beginCalls++;
  if(dbMode==='unavailable')return send(404,{message:'Could not find function dl_ai_job_begin'});
  if(dbMode==='cached')return send(200,{state:'cached',httpStatus:200,response:{report:{title:'Recovered without AI'},review:{judgeVerified:true}}});
  if(dbMode==='busy')return send(200,{state:'busy',retryAfterSeconds:45});
  if(dbMode==='diagnostics')return send(200,{state:'diagnostics'});
  if(dbMode==='acquired')return send(200,{state:'acquired'});
 }
 if(req.url.includes('/rpc/dl_ai_job_finish')){
  finishCalls++;
  // Deliberately delay confirmation: no client success may be sent ahead of it.
  await new Promise(resolve=>setTimeout(resolve,30));
  return send(200,{state:finishMode,attempts:repeated,repeated});
 }
 if(req.url.includes('/rpc/dl_ai_job_heartbeat'))return send(200,true);
 return send(404,{error:'unknown local fake Supabase route'});
});
await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
process.env.DROP_LAB_TEST='1';process.env.DROP_LAB_PLATFORM='1';process.env.DROP_LAB_ADMIN_USER_ID=USER;
process.env.DROP_LAB_PUBLIC='1';process.env.GEMINI_API_KEY='fixture';process.env.MISTRAL_API_KEY='fixture';
process.env.DROP_LAB_PROVIDER='gemini';process.env.DROP_LAB_JUDGE_PROVIDER='gemini';
const nativeFetch=globalThis.fetch;
globalThis.fetch=(url,options)=>String(url).startsWith('https://generativelanguage.googleapis.com/')?Promise.resolve(Response.json({error:{status:'PERMISSION_DENIED',message:'fixture'}},{status:403})):nativeFetch(url,options);
process.env.SUPABASE_URL=`http://127.0.0.1:${mock.address().port}`;
process.env.SUPABASE_SECRET_KEY='fixture';process.env.SUPABASE_PUBLISHABLE_KEY='fixture';
const {server}=await import('./server.mjs');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}`;
const request=async(body={project:{}},path='/api/deep/guide')=>{
 const r=await fetch(base+path,{method:'POST',headers:{Authorization:'Bearer fixture','Content-Type':'application/json','x-drop-lab-project-id':PROJECT},body:JSON.stringify(body)});
 return{status:r.status,payload:await r.json(),retryAfter:r.headers.get('Retry-After')};
};
try{
 let r=await request();assert.equal(r.status,200);assert.equal(r.payload.report.title,'Recovered without AI');
 dbMode='busy';r=await request();assert.equal(r.status,409);assert.equal(r.payload.code,'AI_JOB_PENDING');assert.equal(r.retryAfter,'45');
 dbMode='diagnostics';r=await request();assert.equal(r.status,423);assert.equal(r.payload.code,'AI_REQUIRES_DIAGNOSTICS');
 dbMode='unavailable';r=await request();assert.equal(r.status,503);assert.equal(r.payload.code,'AI_GUARD_UNAVAILABLE');
 dbMode='acquired';
 const start=Date.now();r=await request({wrongShape:true},'/api/idea/next');
 assert.ok(Date.now()-start>=25,'Must await DB completion before HTTP response');
 assert.equal(r.status,400);assert.equal(finishCalls,1);
 assert.equal(beginCalls,5);assert.equal(authCount,5);
 const {INITIAL_IDS}=await import('./quality.mjs');
 const project={language:'en',aiTargetCount:20,questions:INITIAL_IDS.map(id=>({id,prompt:'Fixture question',status:'answered'})),answers:Object.fromEntries(INITIAL_IDS.map((id,i)=>[id,{value:['Local service','Textile repair','Planning','Mend wool sweaters'][i]||'Fixture'}]))};
 for(const n of [1,2]){repeated=n;r=await request({project},'/api/idea/next');assert.equal(r.status,502,JSON.stringify(r));assert.equal(r.payload.retryAfterSeconds,n===1?5:25);assert.equal(r.retryAfter,String(r.payload.retryAfterSeconds));assert.ok(r.payload.diagnosticId);assert.ok(r.payload.failureCode);}
 finishMode='diagnostics';repeated=3;r=await request({project},'/api/idea/next');assert.equal(r.status,423,JSON.stringify(r));assert.equal(r.payload.code,'AI_REQUIRES_DIAGNOSTICS');assert.ok(r.payload.diagnosticId);assert.ok(r.payload.failureCode);
 console.log('PASS HTTP actual backend: 5s/25s backoff headers and original diagnostics on 423 (mock upstream/DB)');
 const jobs=await fetch(base+'/api/platform/admin/ai-jobs',{headers:{authorization:'Bearer fixture'}});
 assert.equal(jobs.status,200);assert.equal((await jobs.json()).jobs[0].status,'diagnostics');
 const outsider=await fetch(base+'/api/platform/admin/ai-jobs',{headers:{authorization:'Bearer outsider'}});
 assert.equal(outsider.status,403);
 const reset=await fetch(base+'/api/platform/admin/ai-jobs/reset',{method:'POST',headers:{authorization:'Bearer fixture','Content-Type':'application/json'},
  body:JSON.stringify({projectId:PROJECT,route:'/api/deep/guide',reason:'After reviewing provider logs, switch repair model'})});
 assert.equal(reset.status,200);assert.equal((await reset.json()).job.state,'reset');
 console.log('PASS HTTP cached/busy/diagnostics/missing migration; fenced completion awaited before response (local mocked DB)');
 console.log('PASS admin-only diagnostics listing and explicit reset route (mocked DB)');
}finally{
 globalThis.fetch=nativeFetch;
 await new Promise(resolve=>server.close(resolve));
 await new Promise(resolve=>mock.close(resolve));
}
