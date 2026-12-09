import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import {legalSettings,validateConsent,consentEvidence,termsText,renderTerms,TERMS_VERSION,CONSENT_VERSION,sendLegalReceipt} from './legal.mjs';
import {DropLabPlatform} from './platform_api.mjs';
const USER='11111111-2222-4333-8444-555555555555',OTHER='99999999-2222-4333-8444-555555555555',PROJECT='66666666-7777-4888-8999-aaaaaaaaaaaa',REQUEST='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const draft=legalSettings({});
const consent={termsVersion:TERMS_VERSION,consentVersion:CONSENT_VERSION,locale:'en',terms:true,early:true,loss:true};
assert.equal(draft.preview,true);assert.equal(draft.salesEnabled,false);
assert.equal(validateConsent({consent}),true);
for(const partial of [{terms:false},{early:false},{loss:false},{loss:'true'},{termsVersion:'old'},{locale:'fr'},{consentVersion:'old'}])assert.equal(validateConsent({consent:{...consent,...partial}}),false);
assert.equal(validateConsent({}),false);
for(const lang of ['en','pl']){const txt=termsText(lang,draft);assert.ok(txt.includes(TERMS_VERSION));assert.match(txt,/14/);assert.match(txt,/100|odstąpienia|withdrawal/i);assert.ok(txt.includes('https://polubowne.uokik.gov.pl'));assert.match(renderTerms(lang,draft),/<html lang="(pl|en)"/);}
assert.match(renderTerms('en',legalSettings({DROP_LAB_SELLER_NAME:'<script>alert(1)</script>'})),/&lt;script&gt;/);
const evidence=consentEvidence({consent},draft);assert.equal(evidence.mode,'preview');assert.deepEqual(evidence.accepted,{terms:true,early:true,loss:true});assert.match(evidence.termsText,/draft/i);
console.log('PASS versioned explicit acceptance, strict booleans, bilingual terms, preview and escaping');
const env={DROP_LAB_PLATFORM:'1',SUPABASE_URL:'http://mock.test',SUPABASE_PUBLISHABLE_KEY:'public-fixture',SUPABASE_SECRET_KEY:'secret-fixture',DROP_LAB_LEGAL_LIVE:'1',DROP_LAB_TERMS_VERSION:'1.0-approved-fixture',RESEND_API_KEY:'fake-resend',DROP_LAB_LEGAL_FROM:'DROP LAB <test@example.test>',DROP_LAB_SELLER_NAME:'Example test company',DROP_LAB_SELLER_ADDRESS:'Test address',DROP_LAB_SELLER_REGISTRATION:'Fixture registration',DROP_LAB_SUPPORT_EMAIL:'support@example.test',DROP_LAB_SUPPORT_PHONE:'000000000',STRIPE_SECRET_KEY:'fake',STRIPE_PRICE_1_CREDIT:'fake',STRIPE_WEBHOOK_SECRET:'fake'};
const live=legalSettings(env);assert.equal(live.preview,false);assert.equal(live.salesEnabled,false);assert.equal(legalSettings({...env,DROP_LAB_SUPPORT_EMAIL:''}).preview,true);
assert.equal(validateConsent({consent},live),false);
const accepted={...consent,termsVersion:live.version};
let record=null,debited=0,emails=0,dbCalls=0,failEmail=true,pending=false;
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
const fetcher=async (url,opts={})=>{
 if(url==='https://api.resend.com/emails'){
  emails++;assert.equal(opts.headers['Idempotency-Key'],`dl-legal-${USER}-${REQUEST}`);const b=JSON.parse(opts.body);assert.deepEqual(b.to,['owner@example.test']);assert.ok(b.text.includes(live.version));assert.ok(b.text.includes('I acknowledge'));assert.ok(b.text.includes('Example test company'));
  return failEmail?json({message:'fixture failure'},503):json({id:'receipt-fixture'});
 }
 if(!url.startsWith('http://mock.test'))throw Error('External call forbidden: '+url);
 const u=new URL(url),b=opts.body?JSON.parse(opts.body):null;
 if(u.pathname==='/auth/v1/user')return json({id:opts.headers.Authorization==='Bearer outsider'?OTHER:USER,email:'owner@example.test',email_confirmed_at:'2026-12-01'});
 if(u.pathname==='/rest/v1/rpc/dl_create_project_with_consent'){
  dbCalls++;assert.equal(b.p_user,USER);assert.equal(b.p_request,REQUEST);assert.equal(b.p_email,'owner@example.test');assert.equal(b.p_evidence.mode,'commercial');assert.equal(b.p_evidence.termsVersion,live.version);assert.equal(b.p_evidence.termsText,termsText('en',live));
  if(!record){debited++;pending=true;record={user_id:USER,project_id:PROJECT,request_id:REQUEST,email:b.p_email,evidence:b.p_evidence,created_at:'2026-12-10T00:00:00Z',receipt_sent_at:null};}
  return json({project:{id:PROJECT,title:'Fixture',language:'en'},receipt:record});
 }
 if(u.pathname==='/rest/v1/dl_projects')return json(u.searchParams.get('user_id')===`eq.${USER}`?[{id:PROJECT,user_id:USER,status:'active',legal_receipt_pending:pending}]:[]);
 if(u.pathname==='/rest/v1/dl_project_legal_consents'){assert.equal(u.searchParams.get('user_id'),`eq.${USER}`);return json(record?[record]:[]);}
 if(u.pathname==='/rest/v1/rpc/dl_mark_legal_receipt_sent'){assert.equal(b.p_user,USER);assert.equal(b.p_project,PROJECT);record.receipt_sent_at='2026-12-10T00:01:00Z';pending=false;return json(true);}
 throw Error('Unexpected mocked route '+url);
};
const p=new DropLabPlatform(env,fetcher);
const server=http.createServer(async(req,res)=>{try{if(req.url==='/test/authorize'){const result=await p.authorizePaid(req,res);if(result){res.writeHead(200);res.end('ok');}return;}await p.handle(req,res,new URL(req.url,'http://local'),true);}catch(e){res.writeHead(500);res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
const post=(path,b,token='owner')=>fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','x-drop-lab-project-id':PROJECT},body:JSON.stringify(b)});
try{
 const config=await (await fetch(base+'/api/platform/config')).json();assert.equal(config.stripeEnabled,false);assert.equal(config.legal.version,live.version);assert.equal(JSON.stringify(config).includes('fake-resend'),false);
 const intent={title:'Fixture',language:'en',requestId:REQUEST};
 assert.equal((await post('/api/platform/projects',intent)).status,400);
 assert.equal((await post('/api/platform/projects',{...intent,consent})).status,400);assert.equal(dbCalls,0);
 const a=await post('/api/platform/projects',{...intent,consent:accepted});assert.equal(a.status,201,await a.clone().text());assert.equal((await a.json()).receiptPending,true);assert.equal(debited,1);
 assert.equal((await post('/test/authorize',{})).status,409);
 assert.equal((await post(`/api/platform/projects/${PROJECT}/legal-receipt`,{},'outsider')).status,404);
 assert.equal((await post(`/api/platform/projects/${PROJECT}/finalize`,{})).status,409);
 assert.equal((await post(`/api/platform/projects/${PROJECT}/legal-receipt`,{})).status,503);
 failEmail=false;
 const b=await post('/api/platform/projects',{...intent,consent:accepted});assert.equal(b.status,201);assert.equal((await b.json()).receiptStatus,'sent');assert.equal(debited,1);
 assert.equal((await post('/test/authorize',{})).status,200);
 const c=await post('/api/platform/projects',{...intent,consent:accepted});assert.equal(c.status,201);assert.equal((await c.json()).receiptStatus,'sent');assert.equal(emails,3);assert.equal(debited,1);
 assert.equal((await post('/api/platform/checkout',{})).status,503);
 console.log('PASS mocked HTTP: missing/stale consent before debit; email failure blocks AI; ownership; repeat confirmation; idempotent project; checkout closed');
}finally{await new Promise(r=>server.close(r));}
const html=fs.readFileSync(new URL('./portal.html',import.meta.url),'utf8');for(const id of ['acceptTerms','acceptEarly','acceptLoss']){const match=html.match(new RegExp(`<input id="${id}"[^>]*>`));assert.ok(match);assert.match(match[0],/type="checkbox"/);assert.doesNotMatch(match[0],/\bchecked\b/);}assert.match(html,/<button id="confirmCreate"[^>]*disabled/);
const sql=fs.readFileSync(new URL('./supabase/009_legal_consents.sql',import.meta.url),'utf8');assert.match(sql,/for update/);assert.match(sql,/enable row level security/);assert.match(sql,/revoke all on function public.dl_create_project_with_consent/);assert.match(sql,/dl_create_project_once/);console.log('PASS static UI and migration invariants (not a live PostgreSQL test)');
