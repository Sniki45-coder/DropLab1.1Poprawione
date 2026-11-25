import assert from 'node:assert/strict';
process.env.DROP_LAB_TEST='1';
process.env.DROP_LAB_PROVIDER='gemini';
process.env.GEMINI_API_KEY='placeholder-test';
process.env.OPENROUTER_API_KEY='placeholder-openrouter';
process.env.OPENROUTER_MODEL='test-model';
process.env.DROP_LAB_JUDGE_PROVIDER='groq';
process.env.GROQ_API_KEY='placeholder-groq';
process.env.GROQ_JUDGE_MODEL='openai/gpt-oss-120b';
const {server}=await import('./server.mjs');
await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',e=>e?reject(e):resolve()));
try{
 const address=server.address().port;
 const r=await fetch(`http://127.0.0.1:${address}/api/status`); assert.equal(r.status,200);
 const cfg=await r.json();
 assert.equal(cfg.provider,'gemini');assert.equal(cfg.secondaryProvider,'openrouter');
 assert.equal(cfg.judgeProvider,'groq');assert.equal(cfg.judgeModel,'openai/gpt-oss-120b');
 assert.equal(cfg.judgeConfigured,true);
 assert.equal(cfg.judgeGeminiFallback,false);
 assert.equal(Object.keys(cfg).some(x=>/api_key|secret|groqApiKey/i.test(x)),false);
 const home=await fetch(`http://127.0.0.1:${address}/`);assert.equal(home.status,200);
 assert.match(await home.text(),/DROP LAB/);
 console.log('PASS konfiguracja trzech modeli i bezpieczne /api/status + strona główna');
}finally{await new Promise(resolve=>server.close(resolve));}
