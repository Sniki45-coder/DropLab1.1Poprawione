/** DROP LAB browser-module dependency regression.
 * A JS module may exist in the GitHub repo but still fail in the browser if
 * server.mjs's explicit static-file allowlist does not expose a transitive import.
 * Run: node TESTY_BROWSER_MODULES.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Do not listen through the server's normal boot path; this test serves on a
// random loopback port and does not need API credentials or Supabase access.
// Render sets RENDER=true (and may set NODE_ENV=production) during *build*.
// server.mjs treats either of these as publicMode even with DROP_LAB_PUBLIC=0,
// which otherwise causes its Basic Auth gate to return HTTP 401 to the smoke test.
// Override all public-mode switches only in this test process. Production server
// security and deployment environment values are not changed.
process.env.DROP_LAB_TEST='1';
process.env.DROP_LAB_PLATFORM='0';
process.env.DROP_LAB_PUBLIC='0';
process.env.RENDER='false';
process.env.NODE_ENV='test';
const {server}=await import('./server.mjs');
await new Promise((resolve,reject)=>{
 server.once('error',reject);
 server.listen(0,'127.0.0.1',resolve);
});
const address=server.address();
const base=`http://127.0.0.1:${address.port}`;
const seen=new Set();
const queue=['/index.html','/portal.html','/cloud_bridge.mjs','/report_print.mjs','/capacity_engine.js','/financial_contract.js'];
const failures=[];

function localModulePath(specifier,from){
 if(!specifier.startsWith('/')&&!specifier.startsWith('./')&&!specifier.startsWith('../'))return null;
 const resolved=new URL(specifier,base+from);
 if(resolved.origin!==base||!/^\/(?:[\w.-]+\/)*[\w.-]+\.(?:mjs|js)$/.test(resolved.pathname))return null;
 return resolved.pathname;
}
function extractImports(source,from){
 const specs=[];
 // Static imports, named or bare (one declaration per line in this repo).
 for(const match of source.matchAll(/\bimport\s+(?:[^;\n]*?\s+from\s*)?['"]([^'"\n]+)['"]/g))specs.push(match[1]);
 // Literal dynamic imports, including the ones in index.html's inline script.
 for(const match of source.matchAll(/\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g))specs.push(match[1]);
 // HTML module script `src`, if any.
 if(from.endsWith('.html'))for(const match of source.matchAll(/<script\b[^>]*type=['"]module['"][^>]*src=['"]([^'"]+)['"]/g))specs.push(match[1]);
 return specs.map(s=>localModulePath(s,from)).filter(Boolean);
}
try{
 while(queue.length){
  const url=queue.shift();if(seen.has(url))continue;seen.add(url);
  const response=await fetch(base+url);
  if(!response.ok){failures.push(`${url}: HTTP ${response.status}`);continue;}
  const contentType=response.headers.get('content-type')||'';
  if(url.endsWith('.mjs')||url.endsWith('.js')){
   if(!/javascript/i.test(contentType))failures.push(`${url}: invalid content type ${contentType}`);
  }
  if(!/^(?:text\/html|text\/javascript)/i.test(contentType))continue;
  const source=await response.text();
  for(const moduleName of extractImports(source,url))if(!seen.has(moduleName))queue.push(moduleName);
 }
 assert.deepEqual(failures,[],`Broken browser module dependencies:\n${failures.join('\n')}`);
 for(const moduleName of ['/cloud_bridge.mjs','/project_memory.mjs','/snapshot_recovery.mjs','/currency_policy.mjs','/budget_policy.mjs','/report_print.mjs','/report_reliability.mjs','/constraints_policy.mjs','/capacity_engine.js']){
  assert.ok(seen.has(moduleName),`Missing dependency coverage: ${moduleName}`);
 }
 console.log(`PASS browser module dependency graph: ${seen.size} URLs load over HTTP with valid MIME.`);
}finally{
 await new Promise(resolve=>server.close(resolve));
}
