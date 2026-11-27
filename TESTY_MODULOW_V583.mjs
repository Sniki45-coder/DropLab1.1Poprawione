import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const port=18765;
const child=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',DROP_LAB_PLATFORM:'1',SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-public',SUPABASE_SECRET_KEY:'test-secret'},stdio:['ignore','pipe','pipe']});
let output=''; child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
try{
 let ready=false;
 for(let i=0;i<80;i++){
  if(child.exitCode!==null)break;
  try{const r=await fetch(`http://127.0.0.1:${port}/health`); if(r.ok){ready=true;break;}}catch{}
  await delay(50);
 }
 assert(ready,`Server failed: ${output}`);
 for(const mod of ['cloud_bridge.mjs','snapshot_recovery.mjs']){
  const r=await fetch(`http://127.0.0.1:${port}/${mod}`);
  assert.equal(r.status,200,`Expected GET /${mod} = 200, got ${r.status}`);
  assert.match(r.headers.get('content-type'),/javascript/i);
  assert((await r.text()).length>100);
  console.log(`OK GET /${mod}: 200 text/javascript`);
 }
 const r=await fetch(`http://127.0.0.1:${port}/i-dont-exist.mjs`);
 assert.equal(r.status,404);
 console.log('OK unknown module: 404');
 const moduleUrl=new URL('./cloud_bridge.mjs',import.meta.url);
 const cloud=await import(moduleUrl.href);
 assert.equal(typeof cloud.createCloudBridge,'function');
 console.log('OK cloud_bridge.mjs imports snapshot_recovery.mjs');
} finally {child.kill('SIGTERM');}
