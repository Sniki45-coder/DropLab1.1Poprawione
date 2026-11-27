import assert from 'node:assert/strict';
process.env.DROP_LAB_TEST='1';
process.env.DROP_LAB_PROVIDER='gemini';
process.env.GEMINI_API_KEY='TEST_MOCK';
process.env.GEMINI_FALLBACK_MODEL='gemini-3.1-flash-lite';
process.env.DROP_LAB_ALLOW_MODEL_FALLBACK='1';
process.env.DROP_LAB_MAX_CALLS='10';
const {server}=await import('./server.mjs');
const oldFetch=globalThis.fetch;
const urls=[];
const direction=k=>({title:'Lokalny styl '+k,description:`Ten kierunek ${k} pasuje do lokalnego biznesu i podkreśla charakter pierwszej kolekcji chleba.`,rationale:`Wariant ${k} dopasowuje się do odbiorców i proponuje sposób dotarcia do ich potrzeb.`,positioning:`Piekarnia ${k}: lokalna oferta wypieków i konkretnych sposobów odbioru.`,tagline:`Kierunek ${k}: świeżo i lokalnie.`,values:'Czytelne zasady, lokalne zamówienia i jakość wypieku.',font:'sans',tone:'friendly',logoStyle:'round',palette:{accent:'#cf9454',secondary:'#fff8e1',surface:'#2a2524'},applications:['Wizytówki marki','Etykiety na chleb','Strona internetowa']});
const payload={recommended:'clean',reason:'Wariant lokalny daje czytelną pozycję i prostą komunikację.',nameIdeas:[],directions:{luxe:direction('luxe'),clean:direction('clean'),bold:direction('bold')}};
globalThis.fetch=async(url,options)=>{
 if(String(url).includes('generativelanguage.googleapis.com')){
  urls.push(String(url));
  if(urls.length<=3)return new Response(JSON.stringify({error:{message:'This model is currently experiencing high demand.'}}),{status:503,headers:{'content-type':'application/json'}});
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(payload)}]}}]}),{status:200,headers:{'content-type':'application/json'}});
 }
 return oldFetch(url,options);
};
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const url=`http://127.0.0.1:${server.address().port}/api/brand/generate`;
 const r=await oldFetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:{answers:{idea_description:{value:'Piekarnia z kolorowym chlebem'}}},product:{approved:true,draft:{name:'Kolorowe pieczywo',description:'Chleby na zamówienie'}},model:{selected:'minimal',sections:{channels:'Własny lokal'}},market:{region:'Hrubieszów'},brand:{name:'Piec Rodzinny',logoData:true}})});
 const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));
 assert.equal(urls.length,4);
 assert.ok(urls[3].includes('gemini-3.1-flash-lite'));
 console.log('HTTP OK: 503 x3, fallback -> 200, report preserved');
 const status=await oldFetch(`http://127.0.0.1:${server.address().port}/api/status`).then(r=>r.json());
 assert.equal(status.remainingCalls,6);
 console.log('HTTP OK: all 4 Gemini calls counted in shared budget');
}finally{globalThis.fetch=oldFetch;await new Promise(r=>server.close(r));}
