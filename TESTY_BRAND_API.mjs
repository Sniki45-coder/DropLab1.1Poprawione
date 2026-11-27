import assert from 'node:assert/strict';
process.env.DROP_LAB_TEST='1';process.env.DROP_LAB_PROVIDER='gemini';process.env.GEMINI_API_KEY='test-only';
const {server}=await import('./server.mjs');
const origFetch=globalThis.fetch;
let geminiCalls=0;
const direction=k=>({title:'Lokalny styl '+k,description:`Ten kierunek ${k} pasuje do lokalnego biznesu i podkreśla charakter pierwszej kolekcji chleba.`,rationale:`Wariant ${k} dopasowuje się do odbiorców i proponuje sposób dotarcia do ich potrzeb.`,positioning:`Piekarnia ${k}: lokalna oferta wypieków i konkretnych sposobów odbioru.`,tagline:`Kierunek ${k}: świeżo i lokalnie.`,values:'Czytelne zasady, lokalne zamówienia i jakość wypieku.',font:'sans',tone:'friendly',logoStyle:'round',palette:{accent:'#cf9454',secondary:'#fff8e1',surface:'#2a2524'},applications:['Wizytówki marki','Etykiety na chleb','Strona internetowa']});
const payload={recommended:'clean',reason:'Wariant lokalny daje czytelną pozycję i prostą komunikację. Pozwala ograniczyć liczbę nowych oznaczeń.',nameIdeas:[],directions:{luxe:direction('luxe'),clean:direction('clean'),bold:direction('bold')}};
globalThis.fetch=async(url,options)=>{
 if(String(url).includes('generativelanguage.googleapis.com')){geminiCalls++;return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(payload)}]}}],usageMetadata:{promptTokenCount:250,candidatesTokenCount:380}})}};
 return origFetch(url,options);
};
await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',e=>e?reject(e):resolve()));
try{
 const port=server.address().port;
 const r=await origFetch(`http://127.0.0.1:${port}/api/brand/generate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:{answers:{idea_description:{value:'Piekarnia z kolorowym chlebem'}}},product:{approved:true,draft:{name:'Kolorowe pieczywo',description:'Chleby na zamówienie'}},model:{selected:'minimal',sections:{channels:'Własny lokal'}},market:{region:'Hrubieszów'},brand:{name:'Piec Rodzinny',logoData:true}})});
 const result=await r.json();
 assert.equal(r.status,200,JSON.stringify(result));
 assert.equal(result.report.recommended,'clean');
 assert.equal(geminiCalls,1);
 console.log('✓ API /api/brand/generate returns three AI proposals in one call');
 const fail=await origFetch(`http://127.0.0.1:${port}/api/brand/generate`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
 assert.equal(fail.status,400);
 console.log('✓ API rejects missing context');
 const status=await origFetch(`http://127.0.0.1:${port}/api/status`).then(r=>r.json());assert.equal(status.provider,'gemini');console.log('✓ Existing status endpoint is intact');
}finally{await new Promise(resolve=>server.close(resolve));globalThis.fetch=origFetch;}
