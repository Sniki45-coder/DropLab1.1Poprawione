import assert from 'node:assert/strict';
import http from 'node:http';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {generateDirectPDF} from './report_pdf.mjs';
import {readRenderedPDF} from './final_pdf_judge.mjs';
import {pdfHash} from './immutable_pdf.mjs';
import {readFileSync} from 'node:fs';
const userA='11111111-2222-4333-8444-555555555555',userB='99999999-2222-4333-8444-555555555555';
const projectA='66666666-7777-4888-8999-aaaaaaaaaaaa',projectB='77777777-7777-4888-8999-aaaaaaaaaaaa',projectC='88888888-7777-4888-8999-aaaaaaaaaaaa';
const records=new Map();
for(const [id,title,user_id] of [[projectA,'Alpha Studio',userA],[projectB,'Beta Studio',userA],[projectC,'Gamma Studio',userB]]){
 const report=syntheticCompletedProject();report.meta.name=title;report.brand.name=title;
 const pdf=await generateDirectPDF(report);const pages=await readRenderedPDF(pdf);
 assert.ok(pages.pages[0].text.includes(title),pages.pages[0].text.slice(0,200));
 records.set(id,{project:{id,title,user_id,revision:8,status:'finalized',snapshot:{language:'en'}},pdf,row:{pdf:pdf.toString('base64'),sha256:pdfHash(pdf),bytes:pdf.length}});
}
assert.equal(new Set([...records.values()].map(x=>x.row.sha256)).size,3);
let wrongRow=false,loadCount=0,unexpected=0;
const mock=http.createServer(async(req,res)=>{
 let raw='';for await(const c of req)raw+=c;const b=raw?JSON.parse(raw):{};
 const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/auth/v1/user')return send(200,{id:req.headers.authorization==='Bearer b'?userB:userA});
 if(url.pathname==='/rest/v1/dl_projects'){
  const id=url.searchParams.get('id')?.slice(3),user=url.searchParams.get('user_id')?.slice(3),r=records.get(id);
  if(wrongRow)return send(200,[records.get(projectB).project]);
  return send(200,r?.project.user_id===user?[r.project]:[]);
 }
 if(url.pathname.endsWith('/rpc/dl_get_final_pdf')){loadCount++;const r=records.get(b.p_project);return send(200,r?.project.user_id===b.p_user?r.row:null);}
 unexpected++;return send(500,{message:'No other RPC is permitted for a stored report'});
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
Object.assign(process.env,{DROP_LAB_TEST:'1',DROP_LAB_PLATFORM:'1',DROP_LAB_PUBLIC:'1',DROP_LAB_DIRECT_PDF:'1',DROP_LAB_FINAL_JUDGE_V2:'1',SUPABASE_URL:`http://127.0.0.1:${mock.address().port}`,SUPABASE_SECRET_KEY:'fixture',SUPABASE_PUBLISHABLE_KEY:'fixture',GEMINI_API_KEY:'',CEREBRAS_API_KEY:''});
const originalFetch=globalThis.fetch;globalThis.fetch=(input,opts)=>{if(!String(input).startsWith('http://127.0.0.1:'))throw Error('Unexpected external request');return originalFetch(input,opts);};
const {server}=await import('./server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
const post=(id,token='a',query='prepare=1')=>fetch(base+'/api/report/pdf?'+query,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','x-drop-lab-project-id':id},body:JSON.stringify({project:{meta:{name:'IGNORED WRONG CLIENT PDF'}}})});
try{
 const responses=await Promise.all([post(projectA),post(projectB),post(projectC,'b','status=1')]);
 const payloads=await Promise.all(responses.map(async r=>{assert.equal(r.status,200,await r.clone().text());return r.json();}));
 assert.equal(new Set(payloads.map(p=>p.downloadUrl)).size,3);
 assert.equal(new Set(payloads.map(p=>p.filename)).size,3);
 // Reverse retrieval order to exercise tickets that remain live simultaneously.
 for(const [i,id] of [[2,projectC],[1,projectB],[0,projectA]]){
  const d=payloads[i],record=records.get(id);assert.equal(d.projectId,id);assert.equal(d.sha256,record.row.sha256);assert.ok(d.filename.includes(id.slice(0,8)));
  const r=await fetch(base+d.downloadUrl);assert.equal(r.status,200);assert.equal(r.headers.get('x-drop-lab-project-id'),id);assert.ok(r.headers.get('content-disposition').includes(d.filename));assert.deepEqual(Buffer.from(await r.arrayBuffer()),record.pdf);
 }
 const again=await post(projectA);assert.equal(again.status,200);assert.equal((await again.json()).sha256,payloads[0].sha256);
 const count=loadCount;assert.equal((await post(projectC,'a')).status,403);assert.equal((await post(projectA,'b')).status,403);assert.equal(loadCount,count);
 wrongRow=true;assert.equal((await post(projectA)).status,403);assert.equal(loadCount,count);assert.equal(unexpected,0);
 const ui=readFileSync(new URL('./index.html',import.meta.url),'utf8'),bridge=readFileSync(new URL('./cloud_bridge.mjs',import.meta.url),'utf8');
 assert.match(ui,/payload\?\.projectId!==window\.DLCloud\.id/);assert.match(ui,/assertPreparedProject\(prepared\)/);assert.match(ui,/assertPreparedProject\(payload\)/);assert.match(bridge,/const candidates=\[backup\?\.snapshot,confirmed\?\.snapshot\]/);
 console.log('PASS three actual PDFs, two projects on one account, another account, reverse ticket order, wrong owner and wrong row rejected, same project exact bytes, named downloads, no AI calls');
}finally{globalThis.fetch=originalFetch;await new Promise(r=>server.close(r));await new Promise(r=>mock.close(r));}
