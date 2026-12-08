// HISTORICAL v5.26.49 and earlier: requires active final AI audit. Superseded in production by TESTY_FINAL_STABILITY_50.mjs. Retained for the future redesigned judge.
/** Real Chromium PDF and full HTTP flow with simulated DB and independent judge. No live credentials. */
import assert from 'node:assert/strict';
import http from 'node:http';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {deterministicFinalGate,readRenderedPDF} from './final_pdf_judge.mjs';
import {pdfHash} from './immutable_pdf.mjs';
const x=syntheticCompletedProject();
for(const sc of Object.values(x.finance.plan.scenarios)){sc.monthly=sc.monthly.map((m,i)=>({...m,cashVariable:m.variable,cashFlow:m.operating,cumulative:-1200+(i+1)*125}));sc.cumulative=300;}
x.deepStages.guide.report.summary="Resolve the calculated funding gap of 350 USD before first sale.";
const snapshot=snapshotWithProjectMemory({language:'en',businessCountry:x.meta.businessCountry,finalizedAt:x.meta.generatedAt,stageApproved:true,questions:x.idea.questions,answers:x.idea.answers,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true},productDevelopment:{...x.product,approved:true},brandDevelopment:{...x.brand,approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{...x.finance,completed:true},businessLaunch:{...x.launch,completed:true},deepStages:x.deepStages});
assert.equal(deterministicFinalGate(snapshot).blocked,false);
const USER='11111111-2222-4333-8444-555555555555',PROJECT='66666666-7777-4888-8999-aaaaaaaaaaaa';
let revision=7,issued=null,token=null,judgeCalls=0,producerCalls=0,revisedPages=[],commits=0,beginCalls=0,finishCalls=0;
const mock=http.createServer(async(req,res)=>{
 let raw='';for await(const c of req)raw+=c;const b=raw?JSON.parse(raw):{};
 const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 if(req.url.startsWith('/auth/v1/user'))return send(200,{id:USER});
 if(req.url.startsWith('/rest/v1/dl_projects'))return send(200,[{id:PROJECT,user_id:USER,revision,status:'finalized',snapshot}]);
 if(req.url.startsWith('/rest/v1/dl_ai_jobs'))return send(200,!beginCalls?[]:[{status:token?'running':issued?'complete':'retry',last_http_status:token?null:issued?200:409,lease_until:token?new Date(Date.now()+600000).toISOString():null}]);
 if(req.url.includes('/rpc/dl_get_final_pdf'))return send(200,issued);
 if(req.url.includes('/rpc/dl_ai_job_begin')){beginCalls++;if(token)return send(200,{state:'busy'});token=b.p_token;return send(200,{state:'acquired'});}
 if(req.url.includes('/rpc/dl_ai_job_heartbeat'))return send(200,b.p_token===token);
 if(req.url.includes('/rpc/dl_commit_final_pdf')){
  commits++;assert.equal(b.p_token,token);assert.equal(b.p_revision,revision);assert.equal(b.p_verdict.approved,true);assert.equal(b.p_verdict.issues.length,0);assert.deepEqual(b.p_snapshot.answers,snapshot.answers);assert.deepEqual(b.p_snapshot.financialPlanning,snapshot.financialPlanning);assert.equal(b.p_snapshot.marketingStrategy.plan.acquisition,'Validate local demand before spending.');
  const pdf=Buffer.from(b.p_pdf,'base64');assert.equal(pdfHash(pdf),b.p_sha256);assert.ok(pdf.length>10000);assert.equal(issued,null);
  issued={pdf:b.p_pdf,bytes:pdf.length,sha256:b.p_sha256};revision++;token=null;
  // Simulate persistence followed by a lost database acknowledgement.
  return send(503,{message:'simulated lost acknowledgement after commit'});
 }
 if(req.url.includes('/rpc/dl_ai_job_finish')){finishCalls++;return send(200,{state:'stale'});}
 return send(404,{message:'unexpected fake endpoint'});
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
Object.assign(process.env,{DROP_LAB_TEST:'1',DROP_LAB_PLATFORM:'1',DROP_LAB_PUBLIC:'1',DROP_LAB_DIRECT_PDF:'1',DROP_LAB_JUDGE_PROVIDER:'cerebras',DROP_LAB_FINAL_QUALITY:'0',CEREBRAS_API_KEY:'fixture',GEMINI_API_KEY:'fixture',SUPABASE_URL:`http://127.0.0.1:${mock.address().port}`,SUPABASE_SECRET_KEY:'fixture',SUPABASE_PUBLISHABLE_KEY:'fixture'});
const realFetch=globalThis.fetch;
globalThis.fetch=async (input,opts)=>{
 if(String(input).startsWith('https://api.cerebras.ai/')){judgeCalls++;const req=JSON.parse(opts.body);const prompt=JSON.parse(req.messages.at(-1).content);assert.ok(prompt.rendered.pages.length>0);if(producerCalls)revisedPages.push(...prompt.rendered.pages);const raw=judgeCalls===1?{winner:'A',decision:'revise',critical:true,reason:'Synthetic semantic revision',corrections:[{path:'S06',issue:'Clarify acquisition as conditional',evidence:'Not an exact quotation'}]}:{winner:'A',decision:'accept',critical:false,reason:'Synthetic acceptance for HTTP integration test',corrections:[]};return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(raw)}}]});}
 if(String(input).startsWith('https://generativelanguage.googleapis.com/')){producerCalls++;const req=JSON.parse(opts.body);const p=JSON.parse(req.contents[0].parts[0].text);assert.equal(p.stage,'S06');assert.ok(p.issues[0].evidence.includes('Not an exact'));assert.ok(req.generationConfig.responseSchema.properties.changes);if(producerCalls===1)return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'invalid JSON'}]}}]});assert.ok(p.formatRetry);return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({changes:p.sections.filter(x=>x.section==='acquisition').map(x=>({id:x.id,text:'Validate local demand before spending.'}))})}]}}]});}
 if(!String(input).startsWith('http://127.0.0.1:'))throw Error('Unexpected external network in test');
 return realFetch(input,opts);
};
const {server}=await import('./server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
const post=(query='prepare=1')=>fetch(base+'/api/report/pdf?'+query,{method:'POST',headers:{Authorization:'Bearer fixture','Content-Type':'application/json','x-drop-lab-project-id':PROJECT},body:JSON.stringify({project:{ignored:'client payload'}})});
try{
 const idle=await post('status=1');assert.equal(idle.status,503);assert.equal(beginCalls,0);
 const first=await post('prepare=1&async=1');assert.equal(first.status,202,await first.clone().text());assert.equal(beginCalls,1);
 let result;for(let i=0;i<300;i++){result=await post('status=1');if(result.status!==202)break;await new Promise(r=>setTimeout(r,150));}assert.equal(result.status,200,await result.clone().text());assert.equal(commits,1);assert.ok(judgeCalls>=2);assert.equal(producerCalls,2);assert.ok(revisedPages.some(p=>p.text.includes('Validate local demand before spending.')));assert.ok(issued);
 const completedCalls=judgeCalls;for(let i=0;i<2;i++){const r=await post();assert.equal(r.status,200,await r.clone().text());const d=await r.json();const bytes=Buffer.from(await (await fetch(base+d.downloadUrl)).arrayBuffer());assert.equal(pdfHash(bytes),issued.sha256);assert.deepEqual(bytes,Buffer.from(issued.pdf,'base64'));if(i===0)assert.ok((await readRenderedPDF(bytes)).pages.length>=12);}
 assert.equal(judgeCalls,completedCalls);assert.equal(producerCalls,2);assert.equal(beginCalls,1);assert.equal(commits,1);assert.ok(finishCalls<=1); 
 console.log('PASS asynchronous job + read-only polling -> real PDF -> semantic stage correction -> real PDF re-render -> independent re-review -> atomic commit with lost ACK -> exact same PDF on retry');
}finally{globalThis.fetch=realFetch;await new Promise(r=>server.close(r));await new Promise(r=>mock.close(r));}
