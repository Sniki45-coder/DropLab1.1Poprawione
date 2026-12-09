import assert from 'node:assert/strict';
import http from 'node:http';
import {TERMS_VERSION,CONSENT_VERSION} from './legal.mjs';
import {loadFinalPDF,commitFinalPDF,pdfHash,verifyPDF} from './immutable_pdf.mjs';
const USER='11111111-2222-4333-8444-555555555555',PROJECT='66666666-7777-4888-8999-aaaaaaaaaaaa',OTHER='99999999-2222-4333-8444-555555555555';
const pdf=Buffer.from('%PDF-1.7\nfixture binary\0\xff\n%%EOF','latin1');
const row={pdf:pdf.toString('base64').replace(/(.{12})/g,'$1\n'),sha256:pdfHash(pdf),bytes:pdf.length};
let calls=0;
const platform={rpc:async(name,body)=>{calls++;assert.equal(body.p_user,USER);assert.equal(body.p_project,PROJECT);if(name==='dl_get_final_pdf')return row;assert.equal(name,'dl_commit_final_pdf');assert.equal(body.p_sha256,row.sha256);assert.deepEqual(Buffer.from(body.p_pdf,'base64'),pdf);assert.equal(body.p_revision,7);return true;}};
assert.deepEqual(await loadFinalPDF(platform,USER,PROJECT),pdf);
assert.equal(await loadFinalPDF({rpc:async()=>null},USER,PROJECT),null);
await assert.rejects(loadFinalPDF({rpc:async()=>({...row,sha256:'bad'})},USER,PROJECT),/HASH_MISMATCH/);
await assert.rejects(loadFinalPDF({rpc:async()=>({...row,bytes:1})},USER,PROJECT),/HASH_MISMATCH/);
assert.throws(()=>verifyPDF(Buffer.from('not pdf')));
assert.throws(()=>verifyPDF(Buffer.alloc(8*1024*1024+1)));
const params={user:USER,project:PROJECT,revision:7,lease:{token:'fixture',lost:false},snapshot:{language:'en'},pdf,verdict:{version:1,approved:true,decision:'accept',issues:[]}};
assert.deepEqual(await commitFinalPDF(platform,params),pdf);
await assert.rejects(commitFinalPDF(platform,{...params,lease:{lost:true}}),/NOT_APPROVED/);
await assert.rejects(commitFinalPDF(platform,{...params,verdict:{approved:false}}),/NOT_APPROVED/);
await assert.rejects(commitFinalPDF({rpc:async()=>false},params),/COMMIT_CONFLICT/);
assert.equal(calls,2);
console.log('PASS byte integrity, storage failure, approval and lease fencing (RPC mock)');
let begin=0,loads=0,creates=0,charges=0,stored=new Map(),mode='ok';
const mock=http.createServer(async(req,res)=>{
 let raw='';for await(const c of req)raw+=c;const b=raw?JSON.parse(raw):{};
 const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 if(req.url.startsWith('/auth/v1/user'))return send(200,{id:req.headers.authorization==='Bearer outsider'?OTHER:USER});
 if(req.url.startsWith('/rest/v1/dl_projects'))return send(200,req.url.includes(OTHER)?[]:[{id:PROJECT,user_id:USER,revision:8,status:'finalized',snapshot:{language:'en'}}]);
 if(req.url.includes('/rpc/dl_get_final_pdf')){loads++;assert.equal(b.p_user,USER);if(mode==='broken')return send(200,{...row,sha256:'invalid'});return send(200,row);}
 if(req.url.includes('/rpc/dl_ai_job_begin')){begin++;return send(500,{message:'AI must not run for stored PDF'});}
 if(req.url.includes('/rpc/dl_create_project_with_consent')){creates++;const k=b.p_user+':'+b.p_request;if(!stored.has(k)){charges++;stored.set(k,{id:PROJECT,title:b.p_title,language:b.p_language,revision:1});}return send(200,{project:stored.get(k),receipt:null});}
 return send(404,{message:'unexpected fake route'});
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
Object.assign(process.env,{DROP_LAB_LEGAL_LIVE:'0',RESEND_API_KEY:'',DROP_LAB_TEST:'1',DROP_LAB_PLATFORM:'1',DROP_LAB_PUBLIC:'1',DROP_LAB_DIRECT_PDF:'1',SUPABASE_URL:`http://127.0.0.1:${mock.address().port}`,SUPABASE_SECRET_KEY:'fixture',SUPABASE_PUBLISHABLE_KEY:'fixture'});
const originalFetch=globalThis.fetch;globalThis.fetch=(input,opts)=>{if(!String(input).startsWith('http://127.0.0.1:'))throw Error('Unexpected external network in test');return originalFetch(input,opts);};
const {server}=await import('./server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
const post=(path,b,token='fixture')=>fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','x-drop-lab-project-id':PROJECT},body:JSON.stringify(b)});
try{
 for(let i=0;i<2;i++){const r=await post('/api/report/pdf?prepare=1',{project:{}});assert.equal(r.status,200,await r.clone().text());const d=await r.json();const download=await fetch(base+d.downloadUrl);assert.equal(download.status,200);assert.deepEqual(Buffer.from(await download.arrayBuffer()),pdf);}
 assert.equal(loads,2);assert.equal(begin,0);
 const outsider=await post('/api/report/pdf?prepare=1',{project:{}},'outsider');assert.equal(outsider.status,403);assert.equal(loads,2);
 mode='broken';const broken=await post('/api/report/pdf?prepare=1',{project:{}});assert.equal(broken.status,503);assert.equal(begin,0);
 const intent={title:'Fixture',language:'en',requestId:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',consent:{termsVersion:TERMS_VERSION,consentVersion:CONSENT_VERSION,locale:'en',terms:true,early:true,loss:true}};
 const bad=await post('/api/platform/projects',{title:'No ID'});assert.equal(bad.status,400);
 for(let i=0;i<2;i++){const r=await post('/api/platform/projects',intent);assert.equal(r.status,201,await r.clone().text());assert.equal((await r.json()).project.id,PROJECT);}
 assert.equal(creates,2);assert.equal(charges,1);
 console.log('PASS HTTP repeated download same bytes, unauthorized access blocked, corruption fail-closed, creation request forwarded twice (mocked DB, no real debit)');
}finally{globalThis.fetch=originalFetch;await new Promise(r=>server.close(r));await new Promise(r=>mock.close(r));}
