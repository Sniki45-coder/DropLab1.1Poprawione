/** Production HTTP export with actual Chromium, offline DB and NO AI calls. */
import assert from 'node:assert/strict';
import http from 'node:http';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {prepareStableFinal} from './stable_final_export.mjs';
import {readRenderedPDF} from './final_pdf_judge.mjs';
import {pdfHash} from './immutable_pdf.mjs';
function fixture(lang){
 const en=lang==='en',currency=en?'USD':'PLN',x=syntheticCompletedProject();
 const a={idea_description:{value:en?'I have mended wool sweaters by hand for five years but have never run a business. In Eugene, Oregon, I want to mend one small hole in an everyday wool sweater for 45 USD. It takes about 75 minutes of hands-on work. I own my tools, can spend at most 5 hours on repairs and 2 hours on admin each week, and want local drop-off by appointment only. No shipping or rush orders. I have not launched.\n\nProtected cash reserve: 150 USD. It is included in my starting budget and must not be spent.':'Chcę naprawiać jedną małą dziurę w wełnianym swetrze za 45 PLN. Naprawa trwa 75 minut. Mam własne narzędzia, mogę poświęcić maksymalnie 5 godzin na naprawy i 2 godziny na administrację w tygodniu.\n\nRezerwa gotówkowa: 150 PLN. Jest częścią budżetu startowego i nie wolno jej wydawać.',informationStatus:'confirmed'},starting_budget:{value:`600 ${currency}`,informationStatus:'confirmed'}};
 const base={startup:[[en?'Marketing setup':'Marketing',150],[en?'Yarn purchases':'Włóczka',100],[en?'Location confirmation':'Ustalenie miejsca',50]],fixed:[[en?'Transport':'Transport',50],[en?'Email setup':'Poczta',20],[en?'Receipt forms':'Formularze',30]],unit:'repair',price:45,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:0,other:5},initialUnits:10,growth:.10,firstSaleWeek:1,monthsBeforeFirstSale:0,cashReserve:150,cashReserveFloor:150,confirmedProtectedReserve:{confirmed:true,amount:150,currency,source:'customer.answers.Legacy question wording'}};
 const factors={pessimistic:{quantity:.7,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.55,growth:1}};
 const scenarios=Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])]));
 const oldProfit=scenarios.realistic.operating;
 return snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[{id:'idea_description',prompt:en?'Business idea':'Pomysł'},{id:'starting_budget',prompt:en?'Budget':'Budżet'}],answers:a,businessCountry:en?'United States':'Polska',finalizedAt:x.meta.generatedAt,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:`600 ${currency}`,team:'Solo'},productDevelopment:{approved:true,draft:{name:'Wool sweater repair',description:'Single hole repair'}},brandDevelopment:{...x.brand,name:'Eugene fixture',approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios,financialGuard:{budget:600,budgetMode:'known',protectedReserve:150},assumptions:[],checks:[],rationale:en?`Annual operating result: ${oldProfit} ${currency}. Verify demand.`:`Roczny wynik operacyjny: ${oldProfit} ${currency}. Sprawdź popyt.`}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:1}},deepStages:{...x.deepStages,optimization:{report:{...x.deepStages.optimization.report,profitability:en?`Estimated annual operating result is ${oldProfit} ${currency}.`:`Szacowany roczny wynik operacyjny to ${oldProfit} ${currency}.`,constraints:[],levers:[{change:'Test an add-on',tradeoff:en?`Requires upfront capital from the 450 ${currency} available budget and adds a small inventory management task.`:`Wymaga kapitału z dostępnego budżetu 450 ${currency} i dodatkowej obsługi zapasów.`}]}},guide:{report:{...x.deepStages.guide.report}}}});
}
for(const lang of ['en','pl']){
 const s=fixture(lang),original=structuredClone(s),p=prepareStableFinal(s);
 assert.equal(p.blocked,false,JSON.stringify(p.issues));assert.deepEqual(s,original);assert.deepEqual(p.snapshot.answers,s.answers);assert.deepEqual(p.snapshot.questions,s.questions);assert.equal(p.verdict.method,'deterministic-only');assert.equal(p.verdict.independentFinalJudge,false);assert.ok(p.verdict.dependencyRechecksPending.length);assert.equal(p.verdict.issues.length,0);
 const f=p.snapshot.financialPlanning.plan;assert.equal(f.base.price,45);assert.equal(f.base.serviceMinutes,75);assert.equal(f.base.cashReserve,150);assert.equal(f.base.confirmedCapacity.minutesPerWeek,300);assert.equal(f.scenarios.realistic.start,300);assert.equal(f.scenarios.realistic.fixed,100);for(const sc of Object.values(f.scenarios))assert.ok(sc.monthly.every(m=>m.units<=16));assert.ok(p.snapshot.deepStages.optimization.report.levers[0].tradeoff.includes('150'));assert.ok(!p.snapshot.deepStages.optimization.report.profitability.includes(String(s.financialPlanning.plan.scenarios.realistic.operating)));assert.ok(!p.snapshot.financialPlanning.plan.rationale.includes(String(s.financialPlanning.plan.scenarios.realistic.operating)));
 const bad=structuredClone(s);bad.financialPlanning.plan.currency=lang==='en'?'GBP':'USD';assert.throws(()=>prepareStableFinal(bad),/FINAL_FINANCE_CURRENCY/);
 const incomplete=structuredClone(s);delete incomplete.deepStages.guide;assert.ok(prepareStableFinal(incomplete).blocked);
 const realError=structuredClone(s);delete realError.financialPlanning.plan.scenarioFactors;realError.financialPlanning.plan.scenarios.realistic.monthly[0].operating=999999;assert.ok(prepareStableFinal(realError).blocked);
 const excess=structuredClone(s);excess.deepStages.guide.report.summary=lang==='en'?'Spend 450 USD on new inventory.':'Wydaj 450 PLN na nowe zapasy.';assert.ok(prepareStableFinal(excess).issues.some(i=>i.code==='B_INCREMENTAL_SPENDING_BASIS'&&i.severity==='blocking'));
 console.log('PASS',lang,'deterministic recalculation, obsolete annual prose, capacity, reserve, funding, actual blockers and original snapshot unchanged');
}
const USER='11111111-2222-4333-8444-555555555555',PROJECT='66666666-7777-4888-8999-aaaaaaaaaaaa';
let snapshot=fixture('en'),revision=7,issued=null,token=null,beginCalls=0,commits=0,finishCalls=0,external=0,loseAck=false;
const mock=http.createServer(async(req,res)=>{
 let raw='';for await(const c of req)raw+=c;const b=raw?JSON.parse(raw):{};
 const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 if(req.url.startsWith('/auth/v1/user'))return send(200,{id:USER});
 if(req.url.startsWith('/rest/v1/dl_projects'))return send(200,[{id:PROJECT,user_id:USER,revision,status:'finalized',snapshot}]);
 if(req.url.startsWith('/rest/v1/dl_ai_jobs'))return send(200,token?[{status:'running',lease_until:new Date(Date.now()+600000).toISOString()}]:issued?[{status:'complete',last_http_status:200}]:[]);
 if(req.url.includes('/rpc/dl_get_final_pdf'))return send(200,issued);
 if(req.url.includes('/rpc/dl_ai_job_begin')){beginCalls++;assert.equal(b.p_route,'/api/report/final-judge');if(token)return send(200,{state:'busy'});token=b.p_token;return send(200,{state:'acquired'});}
 if(req.url.includes('/rpc/dl_ai_job_heartbeat'))return send(200,b.p_token===token);
 if(req.url.includes('/rpc/dl_commit_final_pdf')){
  commits++;assert.equal(b.p_token,token);assert.equal(b.p_revision,revision);assert.equal(b.p_verdict.approved,true);assert.equal(b.p_verdict.decision,'accept');assert.deepEqual(b.p_verdict.issues,[]);assert.equal(b.p_verdict.independentFinalJudge,false);assert.equal(b.p_verdict.method,'deterministic-only');assert.deepEqual(b.p_snapshot.answers,snapshot.answers);assert.deepEqual(b.p_snapshot.questions,snapshot.questions);assert.equal(b.p_snapshot.financialPlanning.plan.base.cashReserve,150);assert.equal(b.p_snapshot.financialPlanning.plan.base.price,45);
  const pdf=Buffer.from(b.p_pdf,'base64');assert.equal(pdfHash(pdf),b.p_sha256);assert.ok(pdf.length>10000);assert.equal(issued,null);
  issued={pdf:b.p_pdf,bytes:pdf.length,sha256:b.p_sha256};revision++;token=null;return send(loseAck?503:200,loseAck?{message:'simulated lost acknowledgement after commit'}:true);
 }
 if(req.url.includes('/rpc/dl_ai_job_finish')){finishCalls++;return send(200,{state:'stale'});}
 return send(404,{message:'unexpected fake endpoint'});
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
Object.assign(process.env,{DROP_LAB_TEST:'1',DROP_LAB_PLATFORM:'1',DROP_LAB_PUBLIC:'1',DROP_LAB_DIRECT_PDF:'1',DROP_LAB_FINAL_JUDGE_V2:'0',DROP_LAB_FINAL_QUALITY:'1',DROP_LAB_JUDGE_PROVIDER:'cerebras',CEREBRAS_API_KEY:'',GEMINI_API_KEY:'',SUPABASE_URL:`http://127.0.0.1:${mock.address().port}`,SUPABASE_SECRET_KEY:'fixture',SUPABASE_PUBLISHABLE_KEY:'fixture'});
const realFetch=globalThis.fetch;globalThis.fetch=async (input,opts)=>{if(!String(input).startsWith('http://127.0.0.1:')){external++;throw Error('AI or other external network forbidden in final export test');}return realFetch(input,opts);};
const {server}=await import('./server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
const post=(query='prepare=1')=>fetch(base+'/api/report/pdf?'+query,{method:'POST',headers:{Authorization:'Bearer fixture','Content-Type':'application/json','x-drop-lab-project-id':PROJECT},body:JSON.stringify({project:{ignored:'client payload'}})});
try{
 const config=await fetch(base+'/api/status').then(r=>r.json());assert.equal(config.finalJudgeV2,false,'Stable HTTP fixture must override the deployment feature flag');
 const idle=await post('status=1');assert.equal(idle.status,503);assert.equal(beginCalls,0);
 // Both async and synchronous callers work. The second fixture simulates a lost DB acknowledgement.
 for(const lang of ['en','pl']){
  snapshot=fixture(lang);issued=null;token=null;loseAck=lang==='pl';const before=beginCalls,priorCommits=commits;
  if(lang==='en'){
   const first=await post('prepare=1&async=1');assert.equal(first.status,202,await first.clone().text());
   const second=await post('prepare=1&async=1');assert.equal(second.status,202,await second.clone().text());
   let result;for(let i=0;i<300;i++){result=await post('status=1');if(result.status!==202)break;await new Promise(r=>setTimeout(r,150));}assert.equal(result.status,200,await result.clone().text());
  }else{const first=await post();assert.equal(first.status,503,await first.clone().text());}
  assert.ok(issued);assert.equal(commits,priorCommits+1);const began=beginCalls;assert.ok(began>before);
  for(let i=0;i<2;i++){const r=await post();assert.equal(r.status,200,await r.clone().text());const d=await r.json();const bytes=Buffer.from(await (await fetch(base+d.downloadUrl)).arrayBuffer());assert.equal(pdfHash(bytes),issued.sha256);assert.deepEqual(bytes,Buffer.from(issued.pdf,'base64'));if(i===0){const rendered=await readRenderedPDF(bytes);assert.ok(rendered.pages.length>=12);assert.ok(rendered.pages.some(p=>p.text.includes(lang==='en'?'Final validation':'Końcowa weryfikacja')));assert.ok(rendered.pages.some(p=>p.text.includes(lang==='en'?'Recheck these recommendations':'zweryfikuj te zalecenia')));}}
  assert.equal(beginCalls,began);assert.equal(commits,priorCommits+1);console.log('PASS',lang,'real PDF, stable commit, exact repeated download, no AI calls');
 }
 assert.equal(external,0);
 snapshot=fixture('en');issued=null;delete snapshot.deepStages.guide;const before=beginCalls;const blocked=await post();assert.equal(blocked.status,409);assert.equal((await blocked.json()).code,'FINAL_DETERMINISTIC_BLOCK');assert.equal(beginCalls,before);assert.equal(external,0);
 console.log('PASS no AI provider calls (even with optional quality flag enabled), read-only polling, immutable commit and deterministic rejection');
}finally{globalThis.fetch=realFetch;await new Promise(r=>server.close(r));await new Promise(r=>mock.close(r));}
