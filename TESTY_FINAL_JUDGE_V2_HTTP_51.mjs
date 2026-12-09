import assert from 'node:assert/strict';
import http from 'node:http';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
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
const USER='11111111-2222-4333-8444-555555555555',PROJECT='66666666-7777-4888-8999-aaaaaaaaaaaa';
const gemini=process.argv.includes('--gemini');
let forceFailure=false,lastErrorFingerprint=null;
let snapshot=fixture('en'),revision=7,issued=null,token=null,fingerprint=null,beginCalls=0,commits=0,finishCalls=0,lastStatus=null,judgeTrace=[],producerTrace=[];
const mock=http.createServer(async(req,res)=>{
 let raw='';for await(const c of req)raw+=c;const b=raw?JSON.parse(raw):{};
 const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 if(req.url.startsWith('/auth/v1/user'))return send(200,{id:USER});
 if(req.url.startsWith('/rest/v1/dl_projects'))return send(200,[{id:PROJECT,user_id:USER,revision,status:'finalized',snapshot}]);
 if(req.url.startsWith('/rest/v1/dl_ai_jobs'))return send(200,token?[{status:'running',fingerprint,lease_until:new Date(Date.now()+600000).toISOString()}]:issued?[{status:'complete',fingerprint,last_http_status:200}]:lastStatus?[{status:'retry',fingerprint,last_http_status:lastStatus,last_error_fingerprint:lastErrorFingerprint}]:[]);
 if(req.url.includes('/rpc/dl_get_final_pdf'))return send(200,issued);
 if(req.url.includes('/rpc/dl_ai_job_begin')){beginCalls++;assert.equal(b.p_route,'/api/report/final-judge');if(token)return send(200,{state:'busy'});token=b.p_token;fingerprint=b.p_fingerprint;return send(200,{state:'acquired'});}
 if(req.url.includes('/rpc/dl_ai_job_heartbeat'))return send(200,b.p_token===token);
 if(req.url.includes('/rpc/dl_commit_final_pdf')){
  commits++;assert.equal(b.p_token,token);assert.equal(b.p_revision,revision);assert.equal(b.p_verdict.approved,true);assert.equal(b.p_verdict.decision,'accept');assert.deepEqual(b.p_verdict.issues,[]);assert.equal(b.p_verdict.independentFinalJudge,true);assert.equal(b.p_verdict.method,'final-judge-v2');assert.equal(b.p_verdict.audit.qualityCreditsUsed,3);assert.equal(b.p_verdict.audit.initialOverall,8);assert.equal(b.p_verdict.audit.judgeCalls,6);assert.equal(b.p_verdict.audit.cleanAuditHash!=null,true);assert.deepEqual(b.p_snapshot.answers,snapshot.answers);assert.deepEqual(b.p_snapshot.questions,snapshot.questions);assert.equal(b.p_snapshot.financialPlanning.plan.base.cashReserve,150);assert.equal(b.p_snapshot.financialPlanning.plan.base.price,45);
  const pdf=Buffer.from(b.p_pdf,'base64');assert.equal(pdfHash(pdf),b.p_sha256);assert.ok(pdf.length>10000);assert.equal(issued,null);
  issued={pdf:b.p_pdf,bytes:pdf.length,sha256:b.p_sha256};revision++;token=null;return send(200,true);
 }
 if(req.url.includes('/rpc/dl_ai_job_finish')){finishCalls++;lastStatus=b.p_http_status;lastErrorFingerprint=b.p_error_fingerprint;token=null;return send(200,{state:'retry'});}
 return send(404,{message:'unexpected fake endpoint'});
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
Object.assign(process.env,{DROP_LAB_TEST:'1',DROP_LAB_PLATFORM:'1',DROP_LAB_PUBLIC:'1',DROP_LAB_DIRECT_PDF:'1',DROP_LAB_FINAL_JUDGE_V2:'1',DROP_LAB_FINAL_JUDGE_ENGINE:'v2',DROP_LAB_JUDGE_PROVIDER:gemini?'gemini':'cerebras',GEMINI_JUDGE_MODEL:'gemini-3-flash-preview',CEREBRAS_API_KEY:gemini?'':'fixture',GEMINI_API_KEY:'fixture',DROP_LAB_PROVIDER:'gemini',SUPABASE_URL:`http://127.0.0.1:${mock.address().port}`,SUPABASE_SECRET_KEY:'fixture',SUPABASE_PUBLISHABLE_KEY:'fixture'});
const realFetch=globalThis.fetch;globalThis.fetch=async (input,opts)=>{
 if(String(input).startsWith('http://127.0.0.1:'))return realFetch(input,opts);
 if(String(input).includes('api.cerebras.ai')){
  assert.equal(gemini,false,'Gemini deployment must not silently call Cerebras');
  const payload=JSON.parse(opts.body),p=JSON.parse(payload.messages[1].content);judgeTrace.push([p.phase,p.requestedStage]);
  const schema=payload.response_format.json_schema.schema;
  let verdict;if(p.phase==='initial'){assert.ok(p.pages.length>=12);assert.ok(schema.properties.overall);verdict={overall:8,chapters:Array.from({length:11},(_,i)=>({stage:i+1,score:i===10?5:i===9?6:i===8?7:8,feedback:'Improve actionable detail.'})),critical:[]};}
  else if(p.phase==='critical'){assert.ok(p.pages.length>=12);assert.ok(p.reference.crossStageChecklist.length>=7);assert.ok(schema.properties.overall&&schema.properties.chapters,'v66: full critical review is scored');verdict={overall:8,chapters:Array.from({length:11},(_,i)=>({stage:i+1,score:i===10?5:i===9?6:i===8?7:8,feedback:'Improve actionable detail.'})),critical:[],dismissed:[],resolved:[]};}
  else{assert.equal(p.phase,'quality');assert.equal(schema.properties.overall,undefined);verdict={chapter:{stage:p.requestedStage,score:9,feedback:'More specific.'},critical:[]};}
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(verdict)}}]});
 }
 if(String(input).includes('generativelanguage.googleapis.com')){
  const payload=JSON.parse(opts.body),p=JSON.parse(payload.contents[0].parts[0].text);
  if(payload.generationConfig.responseJsonSchema){
   assert.equal(gemini,true);assert.match(String(input),/models\/gemini-3-flash-preview:generateContent/);assert.equal(payload.generationConfig.responseSchema,undefined);assert.equal(payload.generationConfig.maxOutputTokens,32768);assert.equal(payload.generationConfig.thinkingConfig.thinkingLevel,'medium');
   const schema=payload.generationConfig.responseJsonSchema;judgeTrace.push([p.phase,p.requestedStage]);
   if(forceFailure)return Response.json({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'{}'}]}}]});
   let verdict;if(p.phase==='initial'){assert.ok(p.pages.length>=12);assert.ok(schema.properties.overall);verdict={overall:8,chapters:Array.from({length:11},(_,i)=>({stage:i+1,score:i===10?5:i===9?6:i===8?7:8,feedback:'Improve actionable detail.'})),critical:[]};}
   else if(p.phase==='critical'){assert.ok(p.pages.length>=12);assert.ok(p.reference.crossStageChecklist.length>=7);assert.ok(schema.properties.overall&&schema.properties.chapters,'v66: full critical review is scored');verdict={overall:8,chapters:Array.from({length:11},(_,i)=>({stage:i+1,score:i===10?5:i===9?6:i===8?7:8,feedback:'Improve actionable detail.'})),critical:[],dismissed:[],resolved:[]};}
  else{assert.equal(p.phase,'quality');assert.equal(schema.properties.overall,undefined);verdict={chapter:{stage:p.requestedStage,score:9,feedback:'More specific.'},critical:[]};}
   return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'Internal thought, never parsed as JSON'},{text:JSON.stringify(verdict)}]}}]});
  }
  producerTrace.push(p.stage);
  const target=p.sections.find(x=>x.section==='summary'||x.section==='headline');const reply={changes:target?[{id:target.id,text:snapshot.language==='pl'?'Przed uruchomieniem ustal warunki działania i sprawdź wynik.':'Before launch, confirm the operating prerequisites and review the result.'}]:[]};
  return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(reply)}]}}]});
 }
 throw Error('unexpected external network call');
};
const {server}=await import('./server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
const post=(query='prepare=1')=>fetch(base+'/api/report/pdf?'+query,{method:'POST',headers:{Authorization:'Bearer fixture','Content-Type':'application/json','x-drop-lab-project-id':PROJECT},body:JSON.stringify({project:{ignored:'client payload'}})});
try{
 const status=await fetch(base+'/api/status').then(r=>r.json());assert.equal(status.finalJudgeV2,true);
 for(const lang of ['en','pl']){
  snapshot=fixture(lang);issued=null;token=null;lastStatus=null;judgeTrace=[];producerTrace=[];
  const idle=await post('status=1');assert.equal(idle.status,409);assert.equal((await idle.json()).code,'FINAL_V2_IDLE');
  const blockedDownload=await post();assert.equal(blockedDownload.status,409);assert.equal((await blockedDownload.json()).code,'FINAL_V2_PREPARATION_REQUIRED');assert.equal(judgeTrace.length,0);
  const first=await post('prepare=1&async=1&review=1');assert.equal(first.status,202,await first.clone().text());
  const second=await post('prepare=1&async=1&review=1');assert.equal(second.status,202,await second.clone().text());
  let result;for(let i=0;i<500;i++){result=await post('status=1');if(result.status!==202)break;await new Promise(r=>setTimeout(r,150));}assert.equal(result.status,200,await result.clone().text());
  assert.ok(issued);assert.deepEqual(judgeTrace,[['initial',null],['critical',null],['quality',11],['quality',10],['quality',9],['critical',null]]);assert.ok(producerTrace.includes('S11')&&producerTrace.includes('S10')&&producerTrace.includes('S09'));
  const before=judgeTrace.length,starts=beginCalls;
  const data=await result.json(),bytes=Buffer.from(await (await fetch(base+data.downloadUrl)).arrayBuffer());assert.equal(pdfHash(bytes),issued.sha256);
  const text=(await readRenderedPDF(bytes)).pages.map(p=>p.text).join(' ');assert.ok(text.includes(lang==='en'?'initial independent review':'początkową niezależną ocenę'));
  const repeated=await post();assert.equal(repeated.status,200);assert.equal(judgeTrace.length,before);assert.equal(beginCalls,starts);
  console.log('PASS',lang,'HTTP 202, duplicate suppressed, full initial scoring, targeted quality, real immutable PDF, repeat without AI');
 }
 assert.equal(commits,2);assert.equal(finishCalls,0);
 if(gemini){
  snapshot=fixture('en');issued=null;token=null;lastStatus=null;lastErrorFingerprint=null;judgeTrace=[];forceFailure=true;
  const first=await post('prepare=1&async=1&review=1');assert.equal(first.status,202);
  let result;for(let i=0;i<500;i++){result=await post('status=1');if(result.status!==202)break;await new Promise(r=>setTimeout(r,150));}
  assert.equal(result.status,503);const payload=await result.json();assert.equal(payload.code,'FINAL_JUDGE_NOT_READY');assert.equal(payload.failureCode,'JUDGE_MAX_TOKENS');assert.equal(commits,2);assert.equal(issued,null);assert.equal(finishCalls,1);assert.equal(judgeTrace.length,1);
  const readOnly=await post('status=1');assert.equal((await readOnly.json()).failureCode,'JUDGE_MAX_TOKENS');assert.equal(judgeTrace.length,1);
  console.log('PASS Gemini truncated final verdict fails closed; DB fingerprint returns actual failure through read-only status');
 }
}finally{globalThis.fetch=realFetch;await new Promise(r=>server.close(r));await new Promise(r=>mock.close(r));}
