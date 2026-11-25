import assert from 'node:assert/strict';
import http from 'node:http';
import {raw,input} from './TESTY_LAUNCH.mjs';
process.env.DROP_LAB_TEST='1';process.env.DROP_LAB_PROVIDER='gemini';process.env.GEMINI_API_KEY='fake-do-not-use';process.env.DROP_LAB_MAX_CALLS='4';
let providerCalls=0;global.fetch=async()=>{providerCalls++;return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(raw)}]}}]}),{status:200});};
const {server}=await import('./server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
function post(path,data,origin){return new Promise((resolve,reject)=>{const req=http.request({hostname:'127.0.0.1',port,path,method:'POST',headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})}},res=>{let body='';res.on('data',c=>body+=c);res.on('end',()=>resolve({status:res.statusCode,data:JSON.parse(body)}));});req.on('error',reject);req.end(JSON.stringify(data));});}
try{
 const good=await post('/api/launch/generate',input);
 assert.equal(good.status,200,JSON.stringify(good));assert.equal(good.data.report.weeks.length,12);assert.equal(good.data.report.mode,'gemini');assert.ok(providerCalls>=1 && providerCalls<=3);const successfulCalls=providerCalls;
 const bad=await post('/api/launch/generate',{...input,finance:{completed:false}});assert.equal(bad.status,400);assert.equal(providerCalls,successfulCalls);
 const rejectOrigin=await post('/api/launch/generate',input,'https://evil.invalid');assert.equal(rejectOrigin.status,403);assert.equal(providerCalls,successfulCalls);
 console.log('PASS 7 stage08 HTTP checks (mock Gemini)');
}finally{await new Promise(r=>server.close(r));}
