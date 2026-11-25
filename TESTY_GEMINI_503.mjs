import assert from 'node:assert/strict';
import {makeResilientGeminiFetch} from './gemini_transport.mjs';
const baseUrl='https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent';
const ok=(code=200)=>new Response(JSON.stringify({ok:code===200}),{status:code,headers:{'Content-Type':'application/json'}});
let passed=0;
async function test(name,fn){await fn();console.log('OK',name);passed++;}
await test('503 -> retry 200, without fallback',async()=>{
  const urls=[],responses=[ok(503),ok(200)];let extras=0;
  const fetchFn=makeResilientGeminiFetch({baseFetch:async url=>{urls.push(url);return responses.shift();},fallbackModel:'gemini-3.1-flash-lite',retryDelaysMs:[0,0],pause:async()=>{},onExtraAttempt:()=>{extras++;return true;}});
  const out=await fetchFn(baseUrl,{});assert.equal(out.status,200);assert.equal(urls.length,2);assert.equal(extras,1);assert.ok(urls.every(x=>x===baseUrl));
});
await test('three 503 -> backup model',async()=>{
  const urls=[];let attempts=0;
  const fetchFn=makeResilientGeminiFetch({baseFetch:async url=>{urls.push(url);return (++attempts===4?ok(200):ok(503));},fallbackModel:'gemini-3.1-flash-lite',retryDelaysMs:[0,0],pause:async()=>{}});
  assert.equal((await fetchFn(baseUrl,{})).status,200);assert.equal(urls.length,4);assert.match(urls[3],/models\/gemini-3\.1-flash-lite:generateContent$/);
});
await test('429 no retry or fallback',async()=>{
  let count=0;const fetchFn=makeResilientGeminiFetch({baseFetch:async()=>{count++;return ok(429);},fallbackModel:'gemini-3.1-flash-lite',pause:async()=>{}});
  assert.equal((await fetchFn(baseUrl,{})).status,429);assert.equal(count,1);
});
await test('403 no retry or fallback',async()=>{
  let count=0;const fetchFn=makeResilientGeminiFetch({baseFetch:async()=>{count++;return ok(403);},fallbackModel:'gemini-3.1-flash-lite',pause:async()=>{}});
  assert.equal((await fetchFn(baseUrl,{})).status,403);assert.equal(count,1);
});
await test('shared call limit blocks extra request',async()=>{
  let count=0;const fetchFn=makeResilientGeminiFetch({baseFetch:async()=>{count++;return ok(503);},fallbackModel:'gemini-3.1-flash-lite',pause:async()=>{},onExtraAttempt:()=>false});
  assert.equal((await fetchFn(baseUrl,{})).status,503);assert.equal(count,1);
});
await test('disabled backup after 503',async()=>{
  const urls=[];const fetchFn=makeResilientGeminiFetch({baseFetch:async(url)=>{urls.push(url);return ok(503);},fallbackModel:'',retryDelaysMs:[0,0],pause:async()=>{}});
  assert.equal((await fetchFn(baseUrl,{})).status,503);assert.equal(urls.length,3);assert.ok(urls.every(url=>url===baseUrl));
});
await test('no duplicate backup when already selected',async()=>{
  const url=baseUrl.replace('gemini-3-flash-preview','gemini-3.1-flash-lite');
  let calls=0;const fetchFn=makeResilientGeminiFetch({baseFetch:async()=>{calls++;return ok(503);},fallbackModel:'gemini-3.1-flash-lite',retryDelaysMs:[0],pause:async()=>{}});
  assert.equal((await fetchFn(url,{})).status,503);assert.equal(calls,2);
});
console.log(`${passed} testów Gemini HTTP 503 OK`);
