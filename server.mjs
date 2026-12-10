import {policyText,renderPolicy} from './privacy.mjs';
import {legalSettings,legalLang,termsText,renderTerms} from './legal.mjs';
import {FinalAuditCheckpointCache,diagnosticFinding} from './final_v2_recovery.mjs';
import {runFinalJudgeV2,repairV2Stage,validV2Response,finalV2InputBudget,finalV2FailureCodeFromFingerprint} from './final_judge_v2.mjs';
import {runFinalJudgeV3} from './final_judge_v3.mjs';
import {FinalCheckpointStore} from './final_checkpoint_store.mjs';
import {queryCerebrasJudge} from './cerebras_judge.mjs';
import {prepareStableFinal} from './stable_final_export.mjs';
import {loadFinalPDF,commitFinalPDF,pdfHash} from './immutable_pdf.mjs';
import {normalizeProjectLanguage,localizedSystem} from './project_language.mjs';
import {makeResilientGeminiFetch} from './gemini_transport.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SYSTEM_PROMPT, getContext, validateResult, makePrompt, mockResponse} from './quality.mjs';
import {marketContext, queryMarketGemini} from './market_ai.mjs';
import {searchMarketTavily} from './tavily_search.mjs';
import {modelContext,queryModelGemini} from './model_ai.mjs';
import {productContext,queryProductGemini} from './product_ai.mjs';
import {brandContext,queryBrandGemini} from './brand_ai.mjs';
import {marketingContext,queryMarketingGemini} from './marketing_ai.mjs';
import {financeContext,queryFinanceGemini} from './finance_ai.mjs';
import {launchContext,queryLaunchGemini} from './launch_ai.mjs';
import crypto from 'node:crypto';
import {AsyncLocalStorage} from 'node:async_hooks';
import {AiLoopGuard,guardedStageRoute,fingerprintInput} from './ai_loop_guard.mjs';
import {generateDirectPDF} from './report_pdf.mjs';
import {compareStage,chooseWinner,geminiGeneric} from './comparative_ai.mjs';
import {routeJudge} from './judge_router.mjs';
import {DEFAULT_CEREBRAS_JUDGE_MODEL,probeCerebrasJudge,cerebrasCircuitState} from './cerebras_judge.mjs';
import {DEFAULT_MISTRAL_JUDGE_MODEL} from './mistral_judge.mjs';
import {superviseStructuredStage,superviseIdeaBatch} from './supervision_engine.mjs';
import {filterRelevantResearchSources} from './research_relevance.mjs';
import {withFactLedger,enforceStageIntegrity,auditCompletedProject} from './integrity_engine.mjs';
import {DropLabPlatform} from './platform_api.mjs';
import {withProjectMemory} from './project_memory.mjs';
import {logStageFailure,stageFailureCode} from './stage_diagnostics.mjs';
import {buildServiceContract} from './service_contract.mjs';
import {shouldRecheckDiscoveryCurrency,reviewStageCurrencyVerdict} from './idea_currency_guard.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
function loadEnv(){
  const p=path.join(root,'.env');if(!fs.existsSync(p))return;
  for(const line of fs.readFileSync(p,'utf8').split(/\r?\n/)){
    const m=line.match(/^\s*([A-Z][A-Z_0-9]*)\s*=\s*(.*?)\s*$/);
    if(m&&!Object.hasOwn(process.env,m[1]))process.env[m[1]]=m[2].replace(/^['"]|['"]$/g,'');
  }
}
loadEnv();
const port=Number(process.env.PORT||8765);
const publicMode=process.env.DROP_LAB_PUBLIC==='1'||process.env.RENDER==='true'||process.env.NODE_ENV==='production';
const host=process.env.HOST||(publicMode?'0.0.0.0':'127.0.0.1');
const accessCode=process.env.DROP_LAB_ACCESS_CODE||'';
const directPdfEnabled=process.env.DROP_LAB_DIRECT_PDF!=='0';
const finalJudgeV2Enabled=process.env.DROP_LAB_FINAL_JUDGE_V2==='1';
// v5.26.67: Final Judge engine v3 (one full audit type, row ids) by default; DROP_LAB_FINAL_JUDGE_ENGINE=v2 restores the v5.26.66 engine.
 const finalJudgeEngine=String(process.env.DROP_LAB_FINAL_JUDGE_ENGINE||'').trim().toLowerCase()==='v2'?'v2':'v3';
 const finalJobBody=finalJudgeV2Enabled?(finalJudgeEngine==='v3'?'immutable-v67-final-judge-v3':'immutable-v66-final-judge-v2'):'immutable-v50-deterministic-only';
const finalV2Progress=new Map();
const finalV2Checkpoints=new FinalAuditCheckpointCache();
 // v5.26.68: optional durable checkpoint (requires supabase/008_final_checkpoint.sql).
 const finalCheckpointDb=process.env.DROP_LAB_FINAL_CHECKPOINT_DB==='1';
 const finalCheckpoints=new FinalCheckpointStore({memory:finalV2Checkpoints,rpc:(name,body)=>platform.rpc(name,body),enabled:finalCheckpointDb});
const hourlyRateLimit=Math.max(5,Math.min(100,Number(process.env.DROP_LAB_REQUESTS_PER_HOUR||24)));
const requestsPerIp=new Map();
const aiRequestScope=new AsyncLocalStorage();
// A single execution path is bounded. An already paid project remains saved
// and can be resumed under a distinct repair method after diagnosis.
const maxCallsPerExecution=Math.min(90,Math.max(12,Number(process.env.DROP_LAB_AI_MAX_CALLS_PER_EXECUTION||60)));
const maxExecutionMs=Math.min(30*60_000,Math.max(3*60_000,Number(process.env.DROP_LAB_AI_MAX_EXECUTION_MS||12*60_000)));
async function *requestChunks(req){
 if(req._dropLabBufferedBody!==undefined){yield req._dropLabBufferedBody;return;}
 for await(const part of req)yield part;
}
async function bufferRequest(req,max=1_000_000){
 const chunks=[];let total=0;
 for await(const chunk of req){total+=chunk.length;if(total>max)throw Error('AI_GUARD_PAYLOAD_TOO_LARGE');chunks.push(chunk);}
 return Buffer.concat(chunks);
}

function clientRateKey(req){return String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').split(',')[0].trim().slice(0,90);}
function secureMatch(a,b){const x=crypto.createHash('sha256').update(String(a)).digest();const y=crypto.createHash('sha256').update(String(b)).digest();return crypto.timingSafeEqual(x,y);}
function sameOrigin(req){
 try{const url=new URL(req.headers.origin);return url.host===req.headers.host && (url.protocol==='https:'||(!publicMode&&url.protocol==='http:'));}
 catch{return false;}
}
function protectRequest(req,res){
 if(platform.enabled)return false;
 if(!publicMode)return false;
 if(!accessCode){json(res,503,{error:'Hosting testowy wymaga ustawienia DROP_LAB_ACCESS_CODE.'});return true;}
 const authorization=req.headers.authorization||'';
 const token=authorization.startsWith('Basic ')?authorization.slice(6):'';
 let decoded='';try{decoded=Buffer.from(token,'base64').toString('utf8');}catch{}
 const pass=decoded.startsWith('tester:')?decoded.slice(7):'';
 if(!secureMatch(pass,accessCode)){res.writeHead(401,{'WWW-Authenticate':'Basic realm=\"DROP LAB TEST\", charset=\"UTF-8\"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end('Dostęp tylko dla zaproszonych testerów.');return true;}
 if(req.method==='POST'&&req.url?.startsWith('/api/')){
  const ip=clientRateKey(req),now=Date.now();const prev=(requestsPerIp.get(ip)||[]).filter(t=>now-t<3600000);
  if(prev.length>=hourlyRateLimit){json(res,429,{error:'Limit testowy: zbyt wiele zapytań w ostatniej godzinie. Spróbuj później.'});return true;}
  prev.push(now);requestsPerIp.set(ip,prev);
  if(requestsPerIp.size>1500){for(const [k,t] of requestsPerIp){if(t.at(-1)<now-3600000)requestsPerIp.delete(k);}}
 }
 return false;
}
const key=process.env.GEMINI_API_KEY||'';
const provider=process.env.DROP_LAB_PROVIDER==='gemini'?'gemini':'mock';
const model=process.env.GEMINI_MODEL||'gemini-3-flash-preview';
const limit=Number(process.env.DROP_LAB_MAX_CALLS||75);
const fallbackModel=process.env.DROP_LAB_ALLOW_MODEL_FALLBACK==='1'?(process.env.GEMINI_FALLBACK_MODEL||''):''; // Bez cichej zmiany na Lite
// Web search is OFF by default: Google may bill for grounding queries.
const marketSearch=process.env.DROP_LAB_MARKET_SEARCH==='1';
const marketSearchProvider=process.env.DROP_LAB_MARKET_SEARCH_PROVIDER==='tavily'?'tavily':'google';
const tavilyKey=process.env.TAVILY_API_KEY||'';
const tavilyLimit=Math.min(60,Math.max(1,Number(process.env.DROP_LAB_TAVILY_MAX_SEARCHES||30)));
// Default stays at two Tavily requests; 3-4 is a conscious optional cost increase.
const tavilySearchesPerAnalysis=Math.min(4,Math.max(1,Number(process.env.DROP_LAB_TAVILY_SEARCHES_PER_ANALYSIS||2)));
let tavilySearches=0;
let calls=0;
const resilientGeminiFetch=makeResilientGeminiFetch({
  fallbackModel,
  onExtraAttempt:()=>reserveAiCall(),
  onEvent:e=>{if(e.type!=='rate_limit')console.warn('[DROP LAB Gemini]',e.type,e.model,'status='+e.status);}
});
const platform=new DropLabPlatform();
const aiLoopGuard=new AiLoopGuard({rpc:(name,body)=>platform.rpc(name,body)});
const secondaryModel=process.env.GEMINI_SECONDARY_MODEL||model;
const judgeModel=process.env.GEMINI_JUDGE_MODEL||model;
const openRouterKey=process.env.OPENROUTER_API_KEY||'';
const openRouterModel=process.env.OPENROUTER_MODEL||'';
const judgeProvider=process.env.DROP_LAB_JUDGE_PROVIDER||'cerebras';
if(!['cerebras','mistral','gemini'].includes(judgeProvider))throw Error('DROP_LAB_JUDGE_PROVIDER must be cerebras, mistral or gemini.');
const cerebrasApiKey=process.env.CEREBRAS_API_KEY||'';
const cerebrasJudgeModel=process.env.CEREBRAS_JUDGE_MODEL||DEFAULT_CEREBRAS_JUDGE_MODEL;
const mistralApiKey=process.env.MISTRAL_API_KEY||'';
const mistralJudgeModel=process.env.MISTRAL_JUDGE_MODEL||DEFAULT_MISTRAL_JUDGE_MODEL;
// The judge should still review a single valid candidate when Groq is
// unavailable; the owner explicitly accepts additional AI costs for review.
// Setting DROP_LAB_JUDGE_GEMINI_FALLBACK=0 disables this extra provider.
const judgeGeminiFallback=process.env.DROP_LAB_JUDGE_GEMINI_FALLBACK==='1';
const maxJudgeCorrections=Math.min(2,Math.max(0,Number(process.env.DROP_LAB_JUDGE_CORRECTIONS??2)||0));
const strictJudgeEnabled=true; // every live stage requires an independent judge approval
// Final V2 follows the configured Gemini judge; legacy non-Gemini installations retain Cerebras.
const finalV2Provider=judgeProvider==='gemini'?'gemini':'cerebras';
const finalV2Model=finalV2Provider==='gemini'?judgeModel:cerebrasJudgeModel;
const finalV2MaxBytes=finalV2InputBudget(finalV2Provider,finalV2Model);
const finalV2GeminiFetch=makeResilientGeminiFetch({fallbackModel:'',onExtraAttempt:()=>reserveAiCall()});
const activeJudgeModel=judgeProvider==='cerebras'?cerebrasJudgeModel:judgeProvider==='mistral'?mistralJudgeModel:judgeModel;
const judgeReady=judgeProvider==='gemini'?!!key:(!!(judgeProvider==='cerebras'?cerebrasApiKey:mistralApiKey)||(judgeGeminiFallback&&!!key));
let judgeProbe={state:'not-run'};
function reserveAiCall(){
 const scope=aiRequestScope.getStore();
 if(scope){
  if(Date.now()-scope.start>maxExecutionMs||scope.calls>=maxCallsPerExecution){
   console.warn('[DROP LAB AI GUARD] execution budget reached stage='+scope.stage+' calls='+scope.calls);
   return false;
  }
  scope.calls++;
 }
 if(!platform.enabled&&calls>=limit)return false;
 calls++;return true;
}
const compare=(stage,context)=>compareStage({stage,context,apiKey:key,primaryModel:model,secondaryModel,openRouterKey,openRouterModel,judgeModel,judgeProvider,cerebrasApiKey,cerebrasJudgeModel,mistralApiKey,mistralJudgeModel,judgeGeminiFallback,maxJudgeCorrections,deferMarketingQuality:finalJudgeV2Enabled,reserve:reserveAiCall,fetchFn:resilientGeminiFetch});

/** v5.26.7: independent judge for discovery and stages 02–05. Already-supervised
 * stages 06–11 retain their dual-producer correction loop. All live stages
 * fail closed when no independent approval is available. */
async function earlyJudge({stage,context,A,B}){
 const judge=async({model:requestedModel,prompt,system})=>{
  if(!reserveAiCall())throw Error('AI quota exhausted before judge verification.');
  return routeJudge({provider:judgeProvider,cerebrasApiKey,cerebrasModel:cerebrasJudgeModel,mistralApiKey,mistralModel:mistralJudgeModel,
   system,prompt,fetchFn:fetch,reserveRetry:reserveAiCall,phase:'judge-'+stage,
   geminiFallback:judgeGeminiFallback,allowFallbackCall:reserveAiCall,
   geminiCall:()=>geminiGeneric({apiKey:key,model:judgeModel,system,prompt,temperature:.1,fetchFn:resilientGeminiFetch,judgeMode:true}),
   onFallback:({reason,error})=>console.warn('[DROP LAB early judge] stage='+stage+' primary='+judgeProvider+' failure='+reason+' fallback='+(judgeGeminiFallback?'enabled':'disabled'))
  });
 };
 const verdict=await chooseWinner({stage,context,A,B,judge,judgeModel:activeJudgeModel,modelName:model,judgeProvider});
 if(stage==='idea'&&shouldRecheckDiscoveryCurrency(context,verdict,A))console.warn('[DROP LAB discovery judge] Independently rechecking unsupported currency allegation; no automatic approval.');
 return reviewStageCurrencyVerdict(stage,context,A,verdict,revisedContext=>chooseWinner({stage,context:revisedContext,A,B,judge,judgeModel:activeJudgeModel,modelName:model,judgeProvider}));
}
async function earlyStage(stage,context,producer){
 return superviseStructuredStage({stage,context,maxCorrections:maxJudgeCorrections,review:earlyJudge,produce:async (repair,previous)=>{
  if(!reserveAiCall())throw Error('Osiągnięto limit wywołań AI podczas wewnętrznej poprawki.');
  return producer(repair?{...context,__dlJudgeRepair:repair,...(previous?{__dlPreviousDraft:previous}:{})}:context);
 }});
}
const imagesEnabled=false;
const imageCacheRoot=path.join(root,'generated');
// A prepared PDF is served as a normal browser download, not a Blob URL click.
// Tokens are unguessable, held only in server memory, and expire after 5 minutes.
const pdfTickets=new Map();
const pdfTicketCleanup=setInterval(()=>{const now=Date.now();for(const [token,item] of pdfTickets)if(item.expires<=now)pdfTickets.delete(token);},60_000);pdfTicketCleanup.unref?.();
function pdfFilename(project){
 if(!project)return 'DROP_LAB_Complete_Business_Blueprint.pdf';
 const label=String(project.title||'Business_Blueprint').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,90)||'Business_Blueprint';
 return 'DROP_LAB_'+label+'_'+String(project.id).slice(0,8)+'.pdf';
}
function rememberPDF(pdf,project=null){
 const now=Date.now();
 for(const [key,value] of pdfTickets)if(value.expires<=now)pdfTickets.delete(key);
 while(pdfTickets.size>=24)pdfTickets.delete(pdfTickets.keys().next().value);
 const token=crypto.randomBytes(32).toString('base64url');
 pdfTickets.set(token,{pdf,filename:pdfFilename(project),projectId:project?.id||null,expires:now+5*60_000,remaining:3});
 return '/api/report/download/'+token;
}
function preparedPaidPDF(pdf,project,finalAudit){return {downloadUrl:rememberPDF(pdf,project),projectId:project.id,filename:pdfFilename(project),sha256:pdfHash(pdf),bytes:pdf.length,expiresInSeconds:300,finalAudit};}
function streamPreparedPDF(req,res,token){
 const item=pdfTickets.get(token);
 if(!item||item.expires<=Date.now()||item.remaining<=0){pdfTickets.delete(token);return json(res,410,{error:'Link do PDF wygasł. Przygotuj plik ponownie.'});}
 item.remaining--;
 if(item.remaining===0)pdfTickets.delete(token);
 res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':item.pdf.length,
  'Content-Disposition':`attachment; filename="${item.filename}"`,...(item.projectId?{'X-Drop-Lab-Project-Id':item.projectId}:{}),
  'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer'});
 res.end(item.pdf);
}


function json(res,status,payload){
 // Commit the fenced stage result to Supabase BEFORE telling the browser it
 // succeeded. A stale worker never gets to deliver an approved output.
 if(res._dropLabAiLease&&!res._dropLabAiFinished){
  res._dropLabAiFinished=true;res._dropLabAiResponse={status,payload};
  res._dropLabStopHeartbeat?.();
  return aiLoopGuard.finish(res._dropLabAiLease,{status,payload}).then(result=>{
   if(status>=200&&status<300&&result?.state!=='complete')
    return json(res,503,{error:'Nie udało się potwierdzić trwałego zapisu etapu. Projekt pozostaje zapisany.',code:'AI_GUARD_STALE_COMPLETION'});
   if(result?.state==='diagnostics')
    return json(res,423,{error:'Wykryto powtarzającą się awarię tego etapu. Postęp jest zachowany; wymagane sprawdzenie przez administratora.',code:'AI_REQUIRES_DIAGNOSTICS',diagnosticId:payload?.diagnosticId, failureCode:payload?.failureCode||payload?.errorCode});
   // The existing finish RPC returns the repetition count, not the timestamp.
   // Mirror its 5s/25s backoff as a lower-bound hint; acquire remains authoritative.
   if(result?.state==='retry' && (status===502||status===503)){
    const retryAfterSeconds=Math.max(Number(payload?.retryAfterSeconds)||0, Number(result.repeated)===1?5:25);
    return json(res,status,{...payload,retryAfterSeconds});
   }
   return json(res,status,payload);
  }).catch(error=>{
   console.error('[DROP LAB AI GUARD] failed to persist stage response route='+res._dropLabAiLease.route+' errorCode='+String(error?.status||error?.code||'DB_ERROR'));
   return json(res,503,{error:'Nie można potwierdzić zapisu etapu. Projekt pozostaje zapisany; spróbuj po przywróceniu usługi.',code:'AI_GUARD_DB_UNAVAILABLE'});
  });
 }
 if(status===429){const reason=/ostatniej godzinie|zbyt wiele zapytań/i.test(String(payload?.error||''))?'app-hourly-limit':'app-ai-call-budget';console.warn('[DROP LAB local 429] provider=drop-lab source='+reason+' action=blocked-before-upstream');}const data=JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(Number(payload?.retryAfterSeconds)>0?{'Retry-After':String(Math.ceil(Number(payload.retryAfterSeconds)))}:{})});res.end(data);}
function parseJsonResponse(text){
  const clean=String(text||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  try{return JSON.parse(clean);}catch{const start=clean.indexOf('{'),end=clean.lastIndexOf('}');if(start>=0&&end>start){try{return JSON.parse(clean.slice(start,end+1));}catch{}}throw Object.assign(Error('Model nie zwrócił prawidłowego JSON.'),{code:'GEMINI_INVALID_JSON'});}
}
export async function queryGemini(context,{apiKey=key,modelName=model,fetchFn=fetch,repairFeedback=''}={}){
  if(!apiKey)throw Error('Brak GEMINI_API_KEY. Sprawdź plik .env.');
  const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),45000);
  try{
    const r=await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,{
      method:'POST',signal:ac.signal,headers:{'x-goog-api-key':apiKey,'Content-Type':'application/json'},
      body:JSON.stringify({systemInstruction:{parts:[{text:localizedSystem(SYSTEM_PROMPT,context)}]},
        contents:[{role:'user',parts:[{text:makePrompt(context,{repairFeedback})}]}],
        generationConfig:{temperature:0.2,responseMimeType:'application/json',maxOutputTokens:3200}})
    });
    const body=await r.json().catch(()=>({}));
    if(!r.ok){const reason=String(body.error?.message||`HTTP ${r.status}`).slice(0,200);throw Object.assign(Error(`Dostawca AI: HTTP ${r.status} (${reason})`),{code:`GEMINI_HTTP_${r.status}`});}
    const text=body.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';
    if(!text)throw Object.assign(Error(`Usługa AI nie zwróciła treści (finishReason=${body.candidates?.[0]?.finishReason||'nieznany'}).`),{code:'GEMINI_EMPTY_RESPONSE'});
    return {raw:parseJsonResponse(text),usage:{inputTokens:body.usageMetadata?.promptTokenCount||0,outputTokens:body.usageMetadata?.candidatesTokenCount||0}};
  }finally{clearTimeout(timer);}
}
async function handleRequest(req,res){
  let aiLease=null,stopHeartbeat=null;
  try{
    const url=new URL(req.url,`http://${host}:${port}`);
    if(req.method==='GET'&&url.pathname==='/health')return json(res,200,{ok:true});
    if(platform.enabled&&url.pathname.startsWith('/api/platform/')){
      if(!['GET','HEAD'].includes(req.method)&&req.headers.origin&&!sameOrigin(req))return json(res,403,{error:'Nieprawidłowe pochodzenie.'});
      return await platform.handle(req,res,url,publicMode);
    }
    if(req.method==='GET'&&url.pathname==='/terms'){
      const lang=legalLang(url.searchParams.get('lang')),settings=legalSettings(process.env),plain=url.searchParams.get('format')==='txt';
      res.writeHead(200,{'Content-Type':plain?'text/plain; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(plain?{'Content-Disposition':`attachment; filename=DROP_LAB_TERMS_${lang}.txt`}:{})});
      return res.end(plain?termsText(lang,settings):renderTerms(lang,settings));
    }
    if(req.method==='GET'&&['/privacy','/cookies'].includes(url.pathname)){
      const lang=legalLang(url.searchParams.get('lang')),settings=legalSettings(process.env),plain=url.searchParams.get('format')==='txt',kind=url.pathname.slice(1);
      res.writeHead(200,{'Content-Type':plain?'text/plain; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...(plain?{'Content-Disposition':`attachment; filename=DROP_LAB_${kind.toUpperCase()}_${lang}.txt`}:{})});
      return res.end(plain?policyText(kind,lang,settings):renderPolicy(kind,lang,settings));
    }
    if(protectRequest(req,res))return;
    if(req.method==='GET'&&url.pathname.startsWith('/api/report/download/')){
      const token=url.pathname.slice('/api/report/download/'.length);
      if(!/^[A-Za-z0-9_-]{43}$/.test(token))return json(res,404,{error:'Nie znaleziono pliku.'});
      return streamPreparedPDF(req,res,token);
    }

    // Public platform: every paid AI request must belong to an authenticated user
    // and to a project that has already consumed its creation credit.
    let savedProjectSnapshot=null,paidOwner=null;
    if(platform.enabled&&req.method==='POST'&&url.pathname.startsWith('/api/')&&url.pathname!=='/api/status'){
      const owner=await platform.authorizePaid(req,res);
      if(!owner)return;
      savedProjectSnapshot=owner.project?.snapshot||null;paidOwner=owner;
      if(url.pathname!=='/api/report/pdf'){
      const rateKey='account:'+owner.user.id, now=Date.now();
      const recent=(requestsPerIp.get(rateKey)||[]).filter(t=>now-t<3600000);
      if(recent.length>=hourlyRateLimit)return json(res,429,{error:'Przekroczono limit wywołań w ostatniej godzinie. Projekt jest zapisany — wróć później.'});
      recent.push(now);requestsPerIp.set(rateKey,recent);
      }
    }
    if(req.method==='POST'&&url.pathname.startsWith('/api/')&&req.headers.origin&&!sameOrigin(req))return json(res,403,{error:'Zapytanie z innej strony zostało odrzucone.'});
    // v5.26.29: one active generation per paid project/stage, across Render
    // restarts and multiple instances. A lost HTTP response can reuse the
    // cached accepted response instead of charging the model twice.
    if(req.method==='POST'&&guardedStageRoute(url.pathname)&&provider==='gemini'&&judgeProvider==='cerebras'&&!judgeGeminiFallback){
      const circuit=cerebrasCircuitState(cerebrasJudgeModel);
      if(judgeProbe.state==='running'||circuit.open){
       const retryAfterSeconds=circuit.open?Math.max(1,Math.ceil((circuit.openUntil-Date.now())/1000)):5;
       return json(res,503,{code:'JUDGE_TEMPORARILY_UNAVAILABLE',error:'Cerebras Judge temporarily unavailable. Saved answers and credit are preserved.',retryAfterSeconds});
      }
    }
    if(paidOwner&&guardedStageRoute(url.pathname)){
      let bodyBytes;
      try{bodyBytes=await bufferRequest(req);}
      catch{return json(res,413,{error:'Żądanie generowania przekracza bezpieczny rozmiar.'});}
      req._dropLabBufferedBody=bodyBytes;
      let acquire;
      try{acquire=await aiLoopGuard.acquire({userId:paidOwner.user.id,projectId:paidOwner.project.id,
       route:url.pathname,revision:paidOwner.project.revision,body:bodyBytes});}
      catch(error){
       console.error('[DROP LAB AI GUARD] Supabase migration/RPC unavailable route='+url.pathname+' errorCode='+String(error?.status||error?.code||'DB_ERROR'));
       return json(res,503,{error:'Zabezpieczenie generowania jest niedostępne. Projekt jest zapisany; skontaktuj się z administratorem.',code:'AI_GUARD_UNAVAILABLE'});
      }
      if(acquire.state==='cached')return json(res,acquire.httpStatus||200,acquire.response);
      if(acquire.state!=='acquired'){
       const cooldown=Number(acquire.retryAfterSeconds)||0;
       const isDiag=acquire.state==='diagnostics';
       return json(res,isDiag?423:409,{code:isDiag?'AI_REQUIRES_DIAGNOSTICS':'AI_JOB_PENDING',
        error:isDiag?'Powtarzający się problem wymaga diagnostyki. Projekt i opłacony kredyt pozostają zachowane.':'Generowanie tego etapu trwa lub oczekuje na bezpieczne ponowienie.',
        retryAfterSeconds:cooldown,stage:guardedStageRoute(url.pathname)});
      }
      aiLease=acquire.lease;res._dropLabAiLease=aiLease;
      stopHeartbeat=aiLoopGuard.heartbeat(aiLease);res._dropLabStopHeartbeat=stopHeartbeat;
      const scope=aiRequestScope.getStore();if(scope)scope.stage=guardedStageRoute(url.pathname);
    }

    // Read-only, deterministic project audit. Does not launch AI or modify the snapshot.
    if(req.method==='POST'&&url.pathname==='/api/integrity/audit'){
      let body='';for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>12_000_000)return json(res,413,{error:'Projekt jest za duży.'});}
      let project;try{project=JSON.parse(body)?.project;if(!project||typeof project!=='object'||Array.isArray(project))throw Error();}
      catch{return json(res,400,{error:'Nieprawidłowe dane projektu.'});}
      return json(res,200,auditCompletedProject(project));
    }
    if(req.method==='GET'&&url.pathname==='/api/status')
      return json(res,200,{provider,active:provider==='gemini'&&!!key,model:provider==='gemini'?model:null,remainingCalls:platform.enabled?null:Math.max(0,limit-calls),marketSearchEnabled:marketSearch,marketSearchProvider:marketSearch?marketSearchProvider:null,tavilySearchesRemaining:Math.max(0,tavilyLimit-tavilySearches),comparativeAI:true,judgeEveryStage:strictJudgeEnabled,judgeProvider,judgeConfigured:judgeReady,judgeModel:activeJudgeModel,judgeProbe, judgeGeminiFallback,judgeCorrections:maxJudgeCorrections,secondaryProvider:openRouterKey&&openRouterModel?'openrouter':'gemini',imagesEnabled,imageProvider:null,localOnly:!publicMode,directPdfEnabled,onlineTest:publicMode,finalJudgeV2:finalJudgeV2Enabled,finalJudgeEngine:finalJudgeV2Enabled?finalJudgeEngine:null,finalCheckpointDb:finalJudgeV2Enabled?finalCheckpointDb:null});
    if(req.method==='POST'&&url.pathname==='/api/report/pdf'){
      if(!directPdfEnabled)return json(res,503,{error:'Bezpośredni eksport PDF jest wyłączony na tym hostingu. Użyj Podglądu A4 i zapisu PDF w przeglądarce.'});
      const origin=req.headers.origin;
      if(origin&&!sameOrigin(req))return json(res,403,{error:'Nieprawidłowe pochodzenie zapytania.'});
      let body='';
      for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>13_000_000)return json(res,413,{error:'Projekt jest za duży do eksportu PDF.'});}
      let project;
      try{project=JSON.parse(body)?.project;if(!project||typeof project!=='object'||Array.isArray(project))throw Error('Brak projektu.');}
      catch{return json(res,400,{error:'Nieprawidłowe dane raportu PDF.'});}
      try{
        // Paid export trusts only the saved project, never browser-supplied financial data.
        if(paidOwner){
         if(paidOwner.project.status!=='finalized')return json(res,409,{error:'Save all eleven stages before preparing the final PDF.'});
         const existing=await loadFinalPDF(platform,paidOwner.user.id,paidOwner.project.id);
         if(existing)return json(res,200,preparedPaidPDF(existing,paidOwner.project,'stored'));
         // Status requests are read-only and never acquire or restart an AI job.
         if(url.searchParams.get('status')==='1'){
          const rows=await platform.select('dl_ai_jobs',`select=status,last_http_status,last_error_fingerprint,lease_until,fingerprint&project_id=eq.${encodeURIComponent(paidOwner.project.id)}&route=eq.%2Fapi%2Freport%2Ffinal-judge&limit=1`);
          const state=rows?.[0];
          if(state?.status==='complete'){const done=await loadFinalPDF(platform,paidOwner.user.id,paidOwner.project.id);if(done)return json(res,200,preparedPaidPDF(done,paidOwner.project,'stored'));}
          if(state?.status==='running'&&Date.parse(state.lease_until)>Date.now())return json(res,202,{code:'FINAL_JUDGE_RUNNING',retryAfterSeconds:8,...(finalJudgeV2Enabled?finalV2Progress.get(paidOwner.project.id):{})});
          if(finalJudgeV2Enabled&&(!state||state.fingerprint!==fingerprintInput({route:'/api/report/final-judge',revision:paidOwner.project.revision,body:finalJobBody})))return json(res,409,{code:'FINAL_V2_IDLE'});
          return json(res,state?.status==='diagnostics'?423:state?.last_http_status===409?409:503,{code:'FINAL_JUDGE_NOT_READY',failureCode:finalJudgeV2Enabled?finalV2FailureCodeFromFingerprint(state?.last_error_fingerprint):null,error:'PDF preparation did not complete. Saved work and credit are preserved.'});
         }
         if(finalJudgeV2Enabled&&url.searchParams.get('review')!=='1')return json(res,409,{code:'FINAL_V2_PREPARATION_REQUIRED',error:'The final review must complete before download.'});
         let prepared=prepareStableFinal(savedProjectSnapshot);
         if(prepared.blocked&&!finalJudgeV2Enabled){const issues=prepared.verdict.issues;console.warn('[DROP LAB FINAL DETERMINISTIC BLOCK]',JSON.stringify(issues.slice(0,20).map(i=>({code:i.code,stage:i.stage,path:i.path}))));return json(res,409,{error:savedProjectSnapshot.language==='en'?'The report contains a verified consistency error. Saved work and credit are preserved.':'Raport zawiera potwierdzony błąd spójności. Projekt i kredyt pozostają zapisane.',code:'FINAL_DETERMINISTIC_BLOCK',issues});}
         const expectedRevision=paidOwner.project.revision;
         const checkpointKey=JSON.stringify([paidOwner.user.id,paidOwner.project.id,expectedRevision,finalJobBody]);
          const checkpointRef={key:checkpointKey,user:paidOwner.user.id,project:paidOwner.project.id,revision:expectedRevision};
         const job=await aiLoopGuard.acquire({userId:paidOwner.user.id,projectId:paidOwner.project.id,route:'/api/report/final-judge',revision:expectedRevision,body:finalJobBody});
         if(job.state!=='acquired'){
          const issued=await loadFinalPDF(platform,paidOwner.user.id,paidOwner.project.id);
          if(issued)return json(res,200,preparedPaidPDF(issued,paidOwner.project,'stored'));
          if(url.searchParams.get('async')==='1'&&job.state==='busy')return json(res,202,{code:'FINAL_JUDGE_RUNNING',retryAfterSeconds:8});
          return json(res,job.state==='diagnostics'||job.state==='cached'?423:409,{error:'PDF preparation is pending or requires internal diagnostics.',code:'FINAL_JUDGE_PENDING',retryAfterSeconds:job.retryAfterSeconds||0});
         }
         const stop=aiLoopGuard.heartbeat(job.lease);
         const detached=url.searchParams.get('async')==='1';
         const reply=(status,payload)=>{if(!res.headersSent)return json(res,status,payload);};
         if(finalJudgeV2Enabled)finalV2Progress.set(paidOwner.project.id,{phase:'initial',creditsUsed:0});
         if(detached)json(res,202,{code:'FINAL_JUDGE_RUNNING',retryAfterSeconds:8,...(finalJudgeV2Enabled?{phase:'initial',creditsUsed:0}:{})});
         try{
           const issued=await loadFinalPDF(platform,paidOwner.user.id,paidOwner.project.id);
           if(issued){await aiLoopGuard.finish(job.lease,{status:200,payload:{alreadyIssued:true}});return reply(200,preparedPaidPDF(issued,paidOwner.project,'stored'));}
           const latest=await platform.getProject(paidOwner.user.id,paidOwner.project.id);
           if(latest?.revision!==expectedRevision)throw Error('FINAL_REVISION_CHANGED');
           console.info('[DROP LAB FINAL STABILITY PREFLIGHT]',JSON.stringify({method:prepared.verdict.method,financeRecalculated:prepared.source.finalValidation.financeRecalculated,fundingPaths:prepared.paths,pendingStages:prepared.verdict.dependencyRechecksPending,warningCount:prepared.verdict.warningCount}));
           if(finalJudgeV2Enabled){
            // The full-report reviewer uses the configured Gemini judge when selected.
            // Never silently switch provider/model on a large request.
            if(!key||(finalV2Provider==='cerebras'&&!cerebrasApiKey))throw Error('FINAL_V2_PROVIDER_NOT_CONFIGURED');
            console.info('[DROP LAB FINAL V2 PROVIDER]',JSON.stringify({provider:finalV2Provider,model:finalV2Model,maxBytes:finalV2MaxBytes,engine:finalJudgeEngine}));
            const scope=aiRequestScope.getStore();if(scope)scope.stage='final-judge-v2';
            const canContinue=()=>!job.lease.lost&&(!scope||Date.now()-scope.start<maxExecutionMs&&scope.calls<maxCallsPerExecution);
            const reserve=()=>canContinue()&&reserveAiCall();
            const ask=async({phase,stage,prompt,system,schema,validation=phase,validator=null})=>{
             if(!reserve())throw Error('FINAL_V2_EXECUTION_BUDGET');
             if(finalV2Provider==='gemini')return geminiGeneric({apiKey:key,model:finalV2Model,system,prompt,temperature:.1,responseSchema:schema,finalJudgeMode:true,fetchFn:finalV2GeminiFetch});
             return queryCerebrasJudge({apiKey:cerebrasApiKey,model:cerebrasJudgeModel,prompt,system,responseSchema:schema,responseValidator:validator||(r=>validV2Response(validation,r,stage)),phase:'final-v2-'+phase,reserveRetry:reserve,rateRetryCount:1,rateMaxWaitMs:60000});
            };
            const produce=async(prompt,system,responseSchema)=>{if(!reserve())throw Error('FINAL_V2_EXECUTION_BUDGET');return geminiGeneric({apiKey:key,model,system,prompt,temperature:.1,responseSchema,fetchFn:resilientGeminiFetch});};
            const judgeOptions={initial:prepared,ask,repair:(snapshot,stage,issues,options)=>repairV2Stage(snapshot,stage,issues,produce,options),canContinue,maxBytes:finalV2MaxBytes,resume:await finalCheckpoints.get(checkpointRef),onCheckpoint:state=>{if(!job.lease.lost)finalCheckpoints.put({...checkpointRef,token:job.lease.token},state);},onProgress:state=>{const {findings,details,...publicProgress}=state;finalV2Progress.set(paidOwner.project.id,publicProgress);console.info('[DROP LAB FINAL V2 PROGRESS]',JSON.stringify(state));}};
             prepared=finalJudgeEngine==='v3'?await runFinalJudgeV3(judgeOptions):await runFinalJudgeV2({...judgeOptions,render:source=>generateDirectPDF(source,{imageCacheRoot}),crossCheck:true});
           }
           const pdf=await generateDirectPDF(prepared.source,{imageCacheRoot});
           if(job.lease.lost)throw Error('FINAL_EXPORT_LEASE_LOST');
           await commitFinalPDF(platform,{user:paidOwner.user.id,project:paidOwner.project.id,revision:expectedRevision,lease:job.lease,snapshot:prepared.snapshot,pdf,verdict:prepared.verdict});
           await finalCheckpoints.delete(checkpointRef);
           console.info('[DROP LAB FINAL ISSUED]',JSON.stringify({projectId:paidOwner.project.id,sha256:pdfHash(pdf),bytes:pdf.length,method:prepared.verdict.method,judgeCalls:prepared.audit?.judgeCalls||0,repairCalls:prepared.audit?.repairCalls||0}));
           return reply(200,preparedPaidPDF(pdf,paidOwner.project,prepared.verdict.method));
         }catch(error){await finalCheckpoints.idle(checkpointKey).catch(()=>{});const failureCode=typeof error.code==='string'&&/^[A-Z][A-Z0-9_]{2,79}$/.test(error.code)?error.code:typeof error.message==='string'&&/^[A-Z][A-Z0-9_]{2,79}$/.test(error.message)?error.message:Number.isInteger(error.status)?'UPSTREAM_HTTP_'+error.status:stageFailureCode(error);const blocked=failureCode.startsWith('FINAL_V2_CRITICAL')||failureCode==='FINAL_V2_DETERMINISTIC_BLOCK';if(finalJudgeV2Enabled)console.warn('[DROP LAB FINAL V2 STOP]',JSON.stringify({code:failureCode,bytes:error.bytes,maxBytes:error.maxBytes,pages:error.pages,phase:error.phase,issues:(error.issues||[]).map(i=>diagnosticFinding(i))}));await aiLoopGuard.finish(job.lease,{status:blocked?409:503,payload:{errorCode:finalJudgeV2Enabled?failureCode:error.code||error.message}}).catch(()=>{});if(blocked)return reply(409,{code:error.code,error:'A verified consistency issue remains unresolved. Saved work and credit are preserved.'});throw error;}
         finally{stop();finalV2Progress.delete(paidOwner.project.id);}
        }
        const integrity=auditCompletedProject(project);
        if(integrity.issues.length)console.warn('[DROP LAB] PDF - wykryte możliwe niespójności:',integrity.issues.slice(0,12));
        const blocking=integrity.issues.filter(issue=>issue.severity==='blocking');
        if(blocking.length)return json(res,409,{error:'Końcowy audyt wykrył błędy blokujące raport (np. niespójne liczby lub obliczenia). Popraw dane i ponów eksport PDF.',issues:blocking});
        const pdf=await generateDirectPDF(project,{imageCacheRoot});
        if(url.searchParams.get('prepare')==='1'){
         return json(res,200,{downloadUrl:rememberPDF(pdf),bytes:pdf.length,expiresInSeconds:300});
        }

        const filename=encodeURIComponent('DROP_LAB_Business_Blueprint.pdf');
        res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,
          'Content-Disposition':`attachment; filename="DROP_LAB_Business_Blueprint.pdf"; filename*=UTF-8''${filename}`,
          'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
        return res.end(pdf);
      }catch(e){const diagnosticId=logStageFailure('pdf-export',e);if(res.headersSent)return;return json(res,503,{error:paidOwner?(savedProjectSnapshot?.language==='en'?'The PDF is not ready. Your saved project and credit are preserved. Please retry or contact support.':'PDF nie jest jeszcze gotowy. Projekt i opłacony kredyt pozostają zapisane. Ponów pobranie lub skontaktuj się z pomocą.'):'Nie udało się wygenerować pliku PDF: '+String(e.message||e).slice(0,320),failureCode:stageFailureCode(e),diagnosticId,retryAfterSeconds:Number.isFinite(e.retryAfterMs)?Math.ceil(e.retryAfterMs/1000):null});}
    }
    if(req.method==='POST'&&url.pathname.startsWith('/api/deep/')){
      const stage=url.pathname.slice('/api/deep/'.length);
      if(!['reality','optimization','guide'].includes(stage))return json(res,404,{error:'Nieznany etap.'});
      if(provider!=='gemini'||!key)return json(res,503,{error:'Do audytu potrzebny jest aktywny model AI.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Limit zapytań AI. Ukończone etapy pozostają zapisane.'});
      let body='';for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>400000)return json(res,413,{error:'Projekt zbyt duży.'});}
      let context;try{context=JSON.parse(body)?.project;if(!context||typeof context!=='object'||Array.isArray(context))throw Error('Nieprawidłowy projekt.');}catch(e){return json(res,400,{error:String(e.message||e)});}
      try{return json(res,200,{...await compare(stage,withProjectMemory(context,savedProjectSnapshot,stage)),model});}
      catch(e){const id=logStageFailure(stage,e);return json(res,502,{error:'Błąd analizy: '+String(e.message||e).slice(0,450),failureCode:stageFailureCode(e),diagnosticId:id});}
    }
    if(req.method==='POST'&&url.pathname==='/api/launch/generate'){
      if(provider!=='gemini'||!key)return json(res,503,{error:'Brak aktywnego Gemini. W trybie demo plan uruchomienia jest przykładowy.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Dane z poprzednich etapów są bezpieczne.'});
      const origin=req.headers.origin;
      if(origin&&!sameOrigin(req))return json(res,403,{error:'Nieprawidłowe pochodzenie zapytania.'});
      let body='';for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>150000)return json(res,413,{error:'Projekt jest za duży.'});}
      let context;try{context=withProjectMemory(withFactLedger((input=>({...launchContext(input),language:normalizeProjectLanguage(input.language)}))(JSON.parse(body))),savedProjectSnapshot,'launch');}catch(e){return json(res,400,{error:String(e.message||e).slice(0,230)});}
      try{return json(res,200,{...await compare('launch',context),model});}
      catch(e){const id=logStageFailure('launch',e);return json(res,502,{error:'Nie udało się przygotować planu uruchomienia: '+String(e.message||e).slice(0,260),failureCode:stageFailureCode(e),diagnosticId:id});}
    }
    if(req.method==='POST'&&url.pathname==='/api/finance/generate'){
      if(provider!=='gemini'||!key)return json(res,503,{error:'Brak aktywnego Gemini. W trybie demo finanse są tylko przykładową symulacją.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Wcześniejsze wyniki pozostają zapisane.'});
      const origin=req.headers.origin;
      if(origin&&!sameOrigin(req))return json(res,403,{error:'Nieprawidłowe pochodzenie zapytania.'});
      let body='';for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>120000)return json(res,413,{error:'Projekt jest za duży.'});}
      let context;try{context=withProjectMemory(withFactLedger((input=>({...financeContext(input,savedProjectSnapshot),language:normalizeProjectLanguage(input.language)}))(JSON.parse(body))),savedProjectSnapshot,'finance');}catch(e){return json(res,400,{error:String(e.message||e).slice(0,230)});}
      try{return json(res,200,{...await compare('finance',context),model});}
      catch(e){const id=logStageFailure('finance',e);return json(res,502,{error:'Nie udało się przygotować założeń finansowych: '+String(e.message||e).slice(0,280),failureCode:stageFailureCode(e),diagnosticId:id});}
    }
    if(req.method==='POST'&&url.pathname==='/api/marketing/generate'){
      if(provider!=='gemini'||!key)return json(res,503,{error:'Brak aktywnego Gemini. W trybie demo dostępny jest przykładowy marketing.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Dotychczasowy plan pozostaje zapisany.'});
      const origin=req.headers.origin;
      if(origin&&!sameOrigin(req))return json(res,403,{error:'Nieprawidłowe pochodzenie zapytania.'});
      let body='';for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>120000)return json(res,413,{error:'Projekt jest za duży.'});}
      let context;
      try{context=withProjectMemory(withFactLedger((input=>({...marketingContext(input),language:normalizeProjectLanguage(input.language)}))(JSON.parse(body))),savedProjectSnapshot,'marketing');}catch(e){return json(res,400,{error:String(e.message||e).slice(0,240)});}
      try{return json(res,200,{...await compare('marketing',context),model});}
      catch(e){const id=logStageFailure('marketing',e);return json(res,502,{error:'Nie udało się przygotować strategii marketingowej: '+String(e.message||e).slice(0,260),failureCode:stageFailureCode(e),diagnosticId:id});}
    }
    if(req.method==='POST'&&url.pathname==='/api/brand/generate'){
      if(provider!=='gemini'||!key)return json(res,503,{error:'DROP LAB działa w trybie demonstracyjnym. Włącz AI w pliku .env.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Twoja poprzednia identyfikacja pozostaje zapisana.'});
      let body='';for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>120000)return json(res,413,{error:'Projekt jest za duży.'});}
      let context;
      try{context=withProjectMemory(withFactLedger((input=>({...brandContext(input),language:normalizeProjectLanguage(input.language)}))(JSON.parse(body))),savedProjectSnapshot,'brand');}catch(e){return json(res,400,{error:String(e.message||e).slice(0,240)});}
      try{const result=await earlyStage('brand',context,ctx=>queryBrandGemini(ctx,{apiKey:key,modelName:model,fetchFn:resilientGeminiFetch}));
      return json(res,200,{...result,model});}
      catch(e){const id=logStageFailure('brand',e);return json(res,502,{error:'Nie udało się opracować marki: '+String(e?.message||e).slice(0,250),failureCode:stageFailureCode(e),diagnosticId:id});}
    }
    if(req.method==='POST'&&url.pathname==='/api/product/generate'){
      if(provider!=='gemini'||!key)return json(res,503,{error:'DROP LAB działa w trybie demonstracyjnym. Włącz Gemini w pliku .env, żeby opracować ofertę.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Żadne dotychczasowe dane nie zostały utracone.'});
      let body='';
      for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>120000)return json(res,413,{error:'Projekt jest za duży.'});}
      let input,context;
      try{input=JSON.parse(body);context=withProjectMemory(withFactLedger({...productContext(input),language:normalizeProjectLanguage(input.language)}),savedProjectSnapshot,'product');}catch(e){return json(res,400,{error:String(e?.message||e).slice(0,220)});}
      try{
        const savedAnswers=savedProjectSnapshot?.answers;
        const project={...input.project,currency:context.currency||input.project.currency,answers:savedAnswers&&!Array.isArray(savedAnswers)?savedAnswers:input.project.answers,questionTexts:Array.isArray(savedProjectSnapshot?.questions)?Object.fromEntries(savedProjectSnapshot.questions.map(q=>[q.id,q.prompt])):input.project.questionTexts};
        const approvedServiceCatalog=buildServiceContract({project}).services;
        const response=await earlyStage('product',context,ctx=>queryProductGemini(ctx,{apiKey:key,modelName:model,fetchFn:resilientGeminiFetch}));
        return json(res,200,{...response,model,approvedServiceCatalog});
      }catch(e){const id=logStageFailure('product',e);return json(res,502,{error:'Nie udało się opracować oferty: '+String(e?.message||e).slice(0,240),failureCode:stageFailureCode(e),diagnosticId:id});}
    }
    if(req.method==='POST'&&url.pathname==='/api/model/generate'){
      if(provider!=='gemini'||!key)return json(res,503,{error:'Tryb prawdziwego AI nie jest włączony. W wersji DEMO dostępne są tylko przykładowe modele.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Poprzednia propozycja pozostaje zapisana.'});
      let body='';
      for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>120000)return json(res,413,{error:'Projekt jest za duży.'});}
      let input,context;
      try{input=JSON.parse(body);context=withProjectMemory(withFactLedger({...modelContext(input),language:normalizeProjectLanguage(input.language)}),savedProjectSnapshot,'model');}catch(e){return json(res,400,{error:String(e.message||e).slice(0,220)});}
      try{
        const response=await earlyStage('model',context,ctx=>queryModelGemini(ctx,{apiKey:key,modelName:model,fetchFn:resilientGeminiFetch}));
        return json(res,200,{...response,model});
      }catch(e){const id=logStageFailure('model',e);return json(res,502,{error:'DROP LAB nie mógł przygotować modelu biznesowego: '+String(e.message||e).slice(0,240),failureCode:stageFailureCode(e),diagnosticId:id});}
    }
    if(req.method==='POST'&&url.pathname==='/api/market/analyze'){
      if(provider!=='gemini'||!key)return json(res,503,{error:'Brak aktywnej integracji AI. Sprawdź konfigurację w pliku .env. Bez klucza dostępne jest tylko demo.'});
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Uruchom ponownie serwer lub zmień limit świadomie.'});
      let body='';
      for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>120000)return json(res,413,{error:'Przesłany projekt jest za duży.'});}
      let input;
      try{input=JSON.parse(body);}catch{return json(res,400,{error:'Nieprawidłowy JSON projektu.'});}
      let context;
      try{context=withProjectMemory(withFactLedger({...marketContext(input.project,input.scope,input.region),language:normalizeProjectLanguage(input.project?.language)}),savedProjectSnapshot,'market');}catch(e){return json(res,400,{error:e.message});}
      try{
        let externalResults=[];
        if(marketSearch&&marketSearchProvider==='tavily'){
          if(!tavilyKey)throw Error('Brak klucza TAVILY_API_KEY w .env.');
          if(tavilySearches+tavilySearchesPerAnalysis>tavilyLimit)throw Error('Lokalny limit zapytań Tavily na to uruchomienie serwera został osiągnięty.');
          const retrieved=await searchMarketTavily(context,{apiKey:tavilyKey,maxSearches:tavilySearchesPerAnalysis,
            onSearch:()=>{tavilySearches++;}});
          externalResults=filterRelevantResearchSources(retrieved.results,context);
        }
        const marketReviewContext={...context,__dlSourceEvidence:{sources:externalResults,claims:[]}};
        const result=await earlyStage('market',marketReviewContext,async ctx=>{
          const generated=await queryMarketGemini(ctx,{apiKey:key,modelName:model,searchEnabled:marketSearch&&marketSearchProvider==='google',externalResults,fetchFn:resilientGeminiFetch});
          marketReviewContext.__dlSourceEvidence={sources:generated.sources||externalResults,claims:generated.claimReferences||[]};
          return generated;
        });
        return json(res,200,{...result,model});
      }catch(e){
        const id=logStageFailure('market',e);return json(res,502,{error:'Analiza rynku AI nie powiodła się: '+String(e?.message||e).slice(0,250),failureCode:stageFailureCode(e),diagnosticId:id});
      }
    }
    if(req.method==='POST'&&url.pathname==='/api/idea/next'){
      if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Zwiększ go świadomie w pliku .env.'});
      let body='';
      for await(const chunk of requestChunks(req)){body+=chunk.toString('utf8');if(body.length>120000)return json(res,413,{error:'Projekt jest za duży.'});}
      let project;
      try{project=JSON.parse(body).project;}catch{return json(res,400,{error:'Nieprawidłowy JSON projektu.'});}
      let context;
      try{context=withProjectMemory(getContext(project),savedProjectSnapshot||project,'idea');}catch(e){return json(res,400,{error:e.message});}
      if(context.remaining===0)return json(res,200,{done:true,questions:[],understandingScore:null,explanation:'Osiągnięto wybraną liczbę pytań.',usage:{inputTokens:0,outputTokens:0},mode:provider});
      if(provider==='gemini'&&!key)return json(res,503,{error:'Brak skonfigurowanego klucza AI. Sprawdź plik .env.'});
      if(provider==='gemini'&&strictJudgeEnabled){
        try{
          const audited=await superviseIdeaBatch({context,review:earlyJudge,maxCorrections:maxJudgeCorrections,produce:async (repair,previous)=>{
            if(!reserveAiCall())throw Error('AI quota exhausted during discovery validation.');
            const response=await queryGemini(context,{repairFeedback:repair+(previous?"\nPrevious draft (data):\n"+JSON.stringify(previous):""),fetchFn:resilientGeminiFetch});
            return validateResult(response.raw,context);
          }});
          return json(res,200,{...audited,mode:provider,model,attempts:1});
        }catch(error){const id=logStageFailure('idea',error);return json(res,502,{error:'Discovery Judge Engine: '+String(error?.message||error).slice(0,320),errorCode:error?.code||'DISCOVERY_FAILURE',failureCode:stageFailureCode(error),diagnosticId:id});}
      }
      // Jeśli model nie dotrzyma formatu JSON lub pytanie nie przejdzie kontroli,
      // maksymalnie jedno ponowienie ze wskazówką naprawczą. Każda próba liczy się do lokalnego limitu.
      let error=null,repairFeedback='',totalUsage={inputTokens:0,outputTokens:0};
      for(let attempt=0;attempt<2;attempt++){
        if(!platform.enabled&&calls>=limit)return json(res,429,{error:'Osiągnięto lokalny limit wywołań AI. Wcześniejsze odpowiedzi pozostają zapisane.'});
        calls++;
        try{
          const response=provider==='gemini'?await queryGemini(context,{repairFeedback,fetchFn:resilientGeminiFetch}):{raw:mockResponse(context),usage:{inputTokens:0,outputTokens:0}};
          totalUsage.inputTokens+=response.usage?.inputTokens||0;
          totalUsage.outputTokens+=response.usage?.outputTokens||0;
          const result=validateResult(response.raw,context);
          return json(res,200,{...result,usage:totalUsage,mode:provider,model:provider==='gemini'?model:null,attempts:attempt+1});
        }catch(e){
          error=e;
          // Nie marnuj kolejnego wywołania na limity dostawcy / niedostępny model.
          if(provider!=='gemini'||String(e?.message||e).startsWith('Dostawca AI:')||e?.name==='AbortError')break;
          repairFeedback=String(e?.message||e).slice(0,240)+' Popraw strukturę JSON i zadawaj tylko jasne, krótkie pytania.';
        }
      }
      const reason=String(error?.message||error);
      if(/high demand|overloaded|HTTP 503|503 UNAVAILABLE|temporarily unavailable/i.test(reason))
        return json(res,503,{error:'Gemini jest chwilowo przeciążone. DROP LAB próbował automatycznie ponownie. Odpowiedzi są zapisane — spróbuj później.'});
      const id=logStageFailure('idea',error);return json(res,502,{error:'Nie udało się przygotować pytania AI: '+reason.slice(0,230),failureCode:stageFailureCode(error),diagnosticId:id});
    }
    if(req.method!=='GET')return json(res,405,{error:'Metoda niedozwolona.'});
    const requested=platform.enabled?(url.pathname==='/'?'/portal.html':url.pathname==='/studio'?'/index.html':url.pathname):(url.pathname==='/'?'/index.html':url.pathname);
    if(!['/index.html','/portal.html','/portal.mjs','/privacy_ui.mjs','/privacy.css','/studio_i18n.js','/capacity_engine.js','/financial_contract.js','/constraints_policy.mjs','/report_i18n.mjs','/cloud_bridge.mjs','/snapshot_recovery.mjs','/currency_policy.mjs','/budget_policy.mjs','/budget_policy_core.js','/report_reliability.mjs','/research_relevance.mjs','/resource_readiness.mjs','/final_quality.mjs','/final_funding_facts.mjs','/burlington_audit.mjs','/service_contract.mjs','/offer_integrity.js','/finance_semantics.mjs','/financial_cost_audit.mjs','/platform.css','/landing.css','/favicon.ico','/report_print.mjs','/project_memory.mjs','/provenance_map.mjs','/stage_facts.mjs','/independent_review.mjs','/assets/drop-lab-logo.png','/assets/drop-lab-mark.png','/assets/favicon.png','/assets/premium-architecture.png'].includes(requested)){return json(res,404,{error:'Nie znaleziono.'});}
    const file=path.join(root,requested.slice(1));
    if(!fs.existsSync(file))return json(res,404,{error:'Plik nie istnieje.'});
    res.writeHead(200,{'Content-Type':requested.endsWith('.html')?'text/html; charset=utf-8':(/\.(?:mjs|js)$/.test(requested))?'text/javascript; charset=utf-8':requested.endsWith('.css')?'text/css; charset=utf-8':requested.endsWith('.png')?'image/png':'image/x-icon','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
    fs.createReadStream(file).pipe(res);
  }catch(err){const id=logStageFailure('server',err);return await json(res,502,{error:String(err?.message||err).slice(0,300),failureCode:stageFailureCode(err),diagnosticId:id});}
  finally{
    stopHeartbeat?.();
    if(aiLease&&!res._dropLabAiFinished){
      try{
       const observed=res._dropLabAiResponse||{status:503,payload:{errorCode:'AI_JOB_NO_RESPONSE'}};
       await aiLoopGuard.finish(aiLease,observed);
      }catch(error){
       console.error('[DROP LAB AI GUARD] cannot persist completion; lease will expire; route='+aiLease.route+' errorCode='+String(error?.status||error?.code||'DB_ERROR'));
      }
    }
  }
}
const server=http.createServer((req,res)=>aiRequestScope.run({start:Date.now(),calls:0,stage:'initial'},()=>handleRequest(req,res)));

if(publicMode&&(!platform.enabled&&(!accessCode||(provider==='gemini'&&!key))||platform.enabled&&!platform.ready||!judgeReady)&&process.env.DROP_LAB_TEST!=='1'){
  console.error(!judgeReady?'DROP LAB JUDGE: ustaw klucz API wybranego sędziego w panelu Render przed wdrożeniem; usługa nie może obsługiwać płatnych projektów bez niezależnego sędziego.':platform.enabled?'DROP LAB PLATFORM: ustaw klucze Supabase w panelu hostingu.':'DROP LAB PUBLIC: ustaw DROP_LAB_ACCESS_CODE oraz GEMINI_API_KEY w panelu hostingu.');
  process.exitCode=1;
}
else if(process.env.DROP_LAB_TEST!=='1')server.listen(port,host,()=>{
  console.log(`DROP LAB TEST ONLINE: http://${host}:${port}`);
  console.log(platform.enabled?'Platforma kont i kredytów: WŁĄCZONA (Supabase)':'Platforma kont i kredytów: WYŁĄCZONA (legacy)');
  console.log(`Tryb: ${provider==='gemini'?'GEMINI':'DEMO (bez prawdziwego AI)'}. Limit: ${limit} wywołań na uruchomienie serwera.`);
  console.log('Wyszukiwanie dla analizy rynku: '+(marketSearch?(marketSearchProvider==='tavily'?'TAVILY (limit lokalny '+tavilyLimit+' wyszukiwań na uruchomienie)':'GOOGLE — mogą obowiązywać opłaty!'):'WYŁĄCZONE — tylko hipotezy AI.'));
  console.log('Generowanie obrazów: WYŁĄCZONE (wersja testowa).');
  console.log('Sędzia AI: '+judgeProvider+' ('+activeJudgeModel+'); Gemini fallback: '+(judgeGeminiFallback?'ON':'OFF'));
  if(judgeProvider==='cerebras'){judgeProbe={state:'running'};probeCerebrasJudge({apiKey:cerebrasApiKey,model:cerebrasJudgeModel}).then(()=>{judgeProbe={state:'passed'};console.info('[DROP LAB JUDGE PROBE] provider=cerebras PASS');}).catch(e=>{judgeProbe={state:'failed',code:String(e?.code||'JUDGE_PROBE_ERROR')};console.warn('[DROP LAB JUDGE PROBE] provider=cerebras FAIL code='+judgeProbe.code);});}
  console.log('Eksport PDF na serwerze: '+(directPdfEnabled?'WŁĄCZONY':'WYŁĄCZONY — podgląd A4 i drukowanie w przeglądarce.'));
  if(provider==='gemini'&&!key)console.warn('Brak klucza GEMINI_API_KEY.');
});
export {server};
