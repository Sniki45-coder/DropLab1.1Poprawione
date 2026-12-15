import {PACKS,PURPOSE,uuid,validPrice,stripeSandbox,checkoutParams,paidSession} from './stripe_payments.mjs';
import {legalSettings,legalCopy,validateConsent,consentEvidence,sendLegalReceipt} from './legal.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {normalizeProjectLanguage} from './project_language.mjs';
import crypto from 'node:crypto';
import {shouldRecover} from './snapshot_recovery.mjs';

function send(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
const reqBody=async(req,max=12_000_000)=>{let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>max)throw Error('PAYLOAD_TOO_LARGE');chunks.push(c);}return Buffer.concat(chunks);};
function safeEqual(a,b){const x=Buffer.from(String(a),'hex'),y=Buffer.from(String(b),'hex');return x.length===y.length&&crypto.timingSafeEqual(x,y);}
export function verifyStripeSignature(raw,header,secret,at=Date.now()){
 if(!header||!secret)return false;
 const t=String(header).match(/(?:^|,)t=(\d+)/)?.[1];
 const v=[...String(header).matchAll(/(?:^|,)v1=([0-9a-f]{64})/g)].map(x=>x[1]);
 if(!t||!v.length||Math.abs(at/1000-Number(t))>300)return false;
 const expected=crypto.createHmac('sha256',secret).update(`${t}.${raw.toString('utf8')}`).digest('hex');
 return v.some(x=>safeEqual(expected,x));
}
export class DropLabPlatform{
 constructor(env=process.env,fetcher=fetch){
  this.env=env;this.fetcher=fetcher;this.legal=legalSettings(env);this.enabled=env.DROP_LAB_PLATFORM==='1';
  this.url=(env.SUPABASE_URL||'').replace(/\/$/,'');
  this.pub=env.SUPABASE_PUBLISHABLE_KEY||env.SUPABASE_ANON_KEY||'';
  this.secret=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY||'';
  this.ready=this.enabled&&!!this.url&&!!this.pub&&!!this.secret;
  this.adminUserId=String(env.DROP_LAB_ADMIN_USER_ID||'').trim().toLowerCase();
  this.localCredit=env.DROP_LAB_DEV_CREDITS==='1'&&env.DROP_LAB_PUBLIC!=='1'&&env.RENDER!=='true'&&env.NODE_ENV!=='production'&&!['0.0.0.0','::'].includes(env.HOST||'127.0.0.1');
 }
 isAdmin(user){return !!(user?.id&&this.adminUserId&&/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(this.adminUserId)&&user.id.toLowerCase()===this.adminUserId);}
 async grantCreditsToTesters(emails,amount,requestId){
  const wanted=new Map(emails.map(e=>[e.toLowerCase(),null]));
  const pageSize=200;
  for(let page=1;page<=50&&[...wanted.values()].some(v=>!v);page++){
   const response=await this.http('GET',`/auth/v1/admin/users?page=${page}&per_page=${pageSize}`,{secret:true});
   if(!Array.isArray(response?.users))throw Error('Nie można odczytać listy użytkowników Supabase.');
   for(const user of response.users){const email=String(user?.email||'').trim().toLowerCase();if(wanted.has(email)&&user?.id)wanted.set(email,user);}
   if(response.users.length<pageSize)break;
  }
  const added=[],notFound=[],failed=[];
  for(const [email,user] of wanted){
   if(!user){notFound.push(email);continue;}
   try{
    const balance=await this.rpc('dl_credit_grant',{
     p_user:user.id,p_amount:amount,p_reference:`admin-test:${requestId}:${user.id}`
    });
    added.push({email,balance});
   }catch(e){failed.push({email,error:'Nie udało się dodać kredytów.'});}
  }
  return {added,notFound,failed};
 }
 async http(method,endpoint,{body,secret=false,token,prefer}={}){
  const k=secret?this.secret:this.pub;
  const headers={'apikey':k,'Accept':'application/json'};
  if(prefer)headers.Prefer=prefer;
  if(token)headers.Authorization=`Bearer ${token}`;
  else if(secret&&!k.startsWith('sb_secret_'))headers.Authorization=`Bearer ${k}`; // legacy service_role JWT only
  if(body!==undefined)headers['Content-Type']='application/json';
  const r=await this.fetcher(this.url+endpoint,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
  const text=await r.text();let parsed;try{parsed=text?JSON.parse(text):null;}catch{parsed={message:text.slice(0,300)};}
  if(!r.ok){const err=new Error(parsed?.message||parsed?.error||parsed?.hint||`Database HTTP ${r.status}`);err.status=r.status;throw err;}
  return parsed;
 }
 async auth(req){
  const m=String(req.headers.authorization||'').match(/^Bearer\s+(.+)$/i);
  if(!m)return null;
  try{const u=await this.http('GET','/auth/v1/user',{token:m[1]});return u?.id?u:null;}catch{return null;}
 }
 async rpc(name,body){return this.http('POST',`/rest/v1/rpc/${name}`,{secret:true,body});}
 async select(table,params){return this.http('GET',`/rest/v1/${table}?${params}`,{secret:true});}
 async deleteProject(user,id){
  const rows=await this.http('DELETE',`/rest/v1/dl_projects?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user)}`,{secret:true,prefer:'return=representation'});
  if(!Array.isArray(rows)||rows.length!==1||rows[0].id!==id)throw Error('Nie udało się potwierdzić usunięcia projektu.');
  return true;
 }
 async getProject(user,id){
  if(!/^[0-9a-f-]{36}$/i.test(id))return null;
  const p=await this.select('dl_projects',`select=*&id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user)}&limit=1`);
  const row=p?.[0];return row?.id===id&&row?.user_id===user?row:null;
 }
 async ownerForApi(req,res){const user=await this.auth(req);if(!user){send(res,401,{error:'Zaloguj się, aby korzystać z DROP LAB.'});return null;}return user;}
 async ensureLegalReceipt(userId,projectId,record){
  if(!record){const rows=await this.select('dl_project_legal_consents',`select=*&user_id=eq.${encodeURIComponent(userId)}&project_id=eq.${encodeURIComponent(projectId)}&limit=1`);record=rows?.[0];}
  if(!record||record.user_id!==userId||record.project_id!==projectId)throw Error('LEGAL_EVIDENCE_NOT_FOUND');
  if(record.receipt_sent_at)return true;
  const sent=await sendLegalReceipt(this.env,this.fetcher,record);
  if(!sent.sent)return false;
  return (await this.rpc('dl_mark_legal_receipt_sent',{p_user:userId,p_project:projectId,p_provider_id:sent.id}))===true;
 }
 async authorizePaid(req,res){
  const user=await this.ownerForApi(req,res);if(!user)return false;
  const id=String(req.headers['x-drop-lab-project-id']||'');
  const project=await this.getProject(user.id,id);
  if(!project){send(res,403,{error:'Nie masz dostępu do tego projektu lub nie został opłacony kredytem.'});return false;}
  if(project.legal_receipt_pending){send(res,409,{error:'Potwierdzenie warunków nie zostało jeszcze wysłane. Wróć do listy projektów i ponów wysyłkę. / Terms confirmation pending. Reopen the project from your dashboard to retry.',code:'LEGAL_RECEIPT_PENDING'});return false;}
  if(project.status==='finalized'&&!req.url.startsWith('/api/report/pdf')){send(res,423,{error:'Raport został ukończony. Edycja jest zablokowana.'});return false;}
  return {user,project};
 }
 stripeEnabled(){return stripeSandbox(this.env)&&!!this.adminUserId;}
 async stripeRequest(path,options={}){const r=await this.fetcher('https://api.stripe.com/v1/'+path,{...options,headers:{Authorization:`Bearer ${this.env.STRIPE_SECRET_KEY}`,'Stripe-Version':'2025-06-30.basil',...options.headers},signal:AbortSignal.timeout(15000)});const result=await r.json();if(!r.ok)throw Error('STRIPE_REQUEST_FAILED');return result;}
 async getPrices(){const rows=await this.select('dl_credit_prices','select=pack,currency,amount');if(!Array.isArray(rows)||rows.length!==6||rows.some(r=>!validPrice(r.pack,r.currency,r.amount))||new Set(rows.map(r=>r.pack+':'+r.currency)).size!==6)throw Error('PRICE_CATALOG_INVALID');return rows.map(r=>({...r,credits:PACKS[r.pack]}));}
 async handle(req,res,url,publicMode){
  if(url.pathname==='/api/platform/config'&&req.method==='GET')return send(res,200,{enabled:this.enabled,configured:this.ready,supabaseUrl:this.ready?this.url:null,supabasePublishableKey:this.ready?this.pub:null,creditCost:1,stripeEnabled:false,localCredit:this.localCredit,legal:{version:this.legal.version,consentVersion:this.legal.consentVersion,preview:this.legal.preview,emailReady:this.legal.emailReady,copy:legalCopy}});
  if(!this.ready)return send(res,503,{error:'Platforma wymaga konfiguracji Supabase (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY).'});
  if(url.pathname==='/api/platform/prices'&&req.method==='GET'){
   try{return send(res,200,{prices:await this.getPrices()});}catch{return send(res,503,{error:'PRICE_CATALOG_UNAVAILABLE'});}
  }
  if(url.pathname==='/api/platform/stripe/webhook'&&req.method==='POST'){
   if(!this.stripeEnabled())return send(res,503,{error:'Stripe sandbox not configured.'});
   const raw=await reqBody(req,400000);
   if(!verifyStripeSignature(raw,req.headers['stripe-signature'],this.env.STRIPE_WEBHOOK_SECRET))return send(res,400,{error:'Invalid webhook signature.'});
   let event;try{event=JSON.parse(raw.toString('utf8'));}catch{return send(res,400,{error:'Invalid webhook JSON.'});}
   if(event.livemode!==false)return send(res,400,{error:'Live payments disabled.'});
   if(['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)){
    const notice=event.data?.object;
    if(notice?.metadata?.purpose===PURPOSE){
     if(!/^cs_test_[A-Za-z0-9_]+$/.test(notice.id||''))return send(res,400,{error:'Invalid session.'});
     try{const session=await this.stripeRequest('checkout/sessions/'+encodeURIComponent(notice.id));if(session.id!==notice.id)throw Error('SESSION_ID_MISMATCH');const booking=paidSession(session,this.adminUserId);if(booking)await this.rpc('dl_stripe_book_sandbox',booking);}
     catch(e){console.error('[DROP LAB STRIPE SANDBOX] fulfillment failed',notice.id,e.message);return send(res,503,{error:'Fulfillment not confirmed; retry required.'});}
    }
   }
   return send(res,200,{received:true});
  }
  const user=await this.ownerForApi(req,res);if(!user)return;
  if(url.pathname==='/api/platform/admin/ai-jobs'&&req.method==='GET'){
   if(!this.isAdmin(user))return send(res,403,{error:'Brak uprawnień administratora.'});
   try{
    const jobs=await this.select('dl_ai_jobs','select=project_id,route,fingerprint,status,attempts,repeated,last_http_status,updated_at,reset_count,last_reset_at,last_reset_reason&status=eq.diagnostics&order=updated_at.desc&limit=100');
    return send(res,200,{jobs:jobs||[]});
   }catch(error){return send(res,503,{error:'Nie można odczytać diagnostyki z Supabase.'});}
  }
  if(url.pathname==='/api/platform/admin/ai-jobs/reset'&&req.method==='POST'){
   if(!this.isAdmin(user))return send(res,403,{error:'Brak uprawnień administratora.'});
   let body;try{body=JSON.parse((await reqBody(req,5000)).toString('utf8'));}
   catch{return send(res,400,{error:'Nieprawidłowy JSON.'});}
   if(!/^[a-f0-9-]{36}$/i.test(String(body?.projectId||''))||!/^\/api\/(?:idea\/next|market\/analyze|model\/generate|product\/generate|brand\/generate|marketing\/generate|finance\/generate|launch\/generate|deep\/(?:reality|optimization|guide))$/.test(String(body?.route||''))||String(body?.reason||'').trim().length<10)
    return send(res,400,{error:'Podaj poprawny projectId, route i uzasadnienie (min. 10 znaków).'});
   try{return send(res,200,{job:await this.rpc('dl_ai_job_admin_reset',{p_project:body.projectId,p_route:body.route,p_reason:String(body.reason).slice(0,500)})});}
   catch(error){return send(res,409,{error:'Nie można zresetować aktywnego zadania lub projekt jest nieaktywny. Najpierw zbadaj przyczynę.'});}
  }
  if(url.pathname==='/api/platform/admin/grant-credits'&&req.method==='POST'){
   if(!this.isAdmin(user))return send(res,403,{error:'Brak uprawnień administratora.'});
   let body;
   try{body=JSON.parse((await reqBody(req,8000)).toString('utf8')||'{}');}
   catch{return send(res,400,{error:'Nieprawidłowe dane żądania.'});}
   const emails=Array.isArray(body.emails)?[...new Set(body.emails.map(e=>String(e||'').trim().toLowerCase()))]:[];
   const amount=body.amount;
   const requestId=String(body.requestId||'');
   if(!emails.length||emails.length>25||emails.some(e=>e.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))||!Number.isInteger(amount)||amount<1||amount>10||!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(requestId))
    return send(res,400,{error:'Podaj do 25 poprawnych adresów e-mail, 1–10 kredytów i identyfikator operacji.'});
   try{return send(res,200,await this.grantCreditsToTesters(emails,amount,requestId));}
   catch(e){return send(res,503,{error:'Nie można połączyć się z listą użytkowników Supabase. Sprawdź klucz secret i połączenie.'});}
  }
  const segments=url.pathname.split('/').filter(Boolean);
  if(url.pathname==='/api/platform/admin/prices'&&req.method==='POST'){
   if(!this.isAdmin(user))return send(res,403,{error:'Admin only.'});
   let body;try{body=JSON.parse((await reqBody(req,2000)).toString());}catch{return send(res,400,{error:'Invalid JSON.'});}
   if(!validPrice(body?.pack,body?.currency,body?.amount))return send(res,400,{error:'Invalid price.'});
   const rows=await this.http('PATCH',`/rest/v1/dl_credit_prices?pack=eq.${body.pack}&currency=eq.${body.currency}`,{secret:true,prefer:'return=representation',body:{amount:body.amount}});
   if(rows?.length!==1)return send(res,503,{error:'Price not saved.'});return send(res,200,{prices:await this.getPrices()});
  }
  if(url.pathname==='/api/platform/purchases'&&req.method==='GET'){
   const rows=await this.select('dl_stripe_purchases',`select=pack,credits,currency,list_amount,paid_amount,created_at,livemode&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&limit=100`);
   return send(res,200,{purchases:rows||[]});
  }
  if(url.pathname==='/api/platform/me'&&req.method==='GET'){
   const w=await this.select('dl_wallets',`select=balance&user_id=eq.${user.id}`);
   const l=await this.select('dl_wallet_ledger',`select=credits,kind,reference,created_at&user_id=eq.${user.id}&order=created_at.desc&limit=20`);
   return send(res,200,{user:{id:user.id,email:user.email},isAdmin:this.isAdmin(user),stripeTestEnabled:this.isAdmin(user)&&this.stripeEnabled(),balance:w?.[0]?.balance||0,history:l||[]});
  }
  if(url.pathname==='/api/platform/projects'&&req.method==='GET'){
   const p=await this.select('dl_projects',`select=id,title,status,stage,revision,created_at,updated_at,finalized_at,legal_receipt_pending&user_id=eq.${user.id}&order=updated_at.desc&limit=100`);
   return send(res,200,{projects:p||[]});
  }
  if(url.pathname==='/api/platform/projects'&&req.method==='POST'){
   const body=JSON.parse((await reqBody(req,5000)).toString('utf8')||'{}');
   const language=normalizeProjectLanguage(body.language);
   if(typeof body.requestId!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(body.requestId))return send(res,400,{error:'Missing project creation request ID.'});
   if(!validateConsent(body,this.legal))return send(res,400,{error:'Potwierdź aktualny regulamin i obie zgody przed wykorzystaniem kredytu. / Accept the current terms and both acknowledgements before using a credit.',code:'LEGAL_CONSENT_REQUIRED'});
   if(!this.legal.preview&&(!user.email||!user.email_confirmed_at))return send(res,422,{error:'Potwierdź adres e-mail przed wykorzystaniem kredytu. / Verify your email before using a credit.',code:'LEGAL_EMAIL_REQUIRED'});
   let created;
   try{created=await this.rpc('dl_create_project_with_consent',{p_user:user.id,p_title:String(body.title||'Nowy biznesplan').slice(0,110),p_language:language,p_request:body.requestId,p_email:user.email||null,p_evidence:consentEvidence(body,this.legal)});}
   catch(e){return send(res,e.message.includes('NO_CREDITS')?402:409,{error:e.message.includes('NO_CREDITS')?'Brak kredytów. Kup kredyt, aby rozpocząć projekt.':e.message});}
   if(!created?.project?.id)return send(res,503,{error:'Nie potwierdzono utworzenia projektu. Ponów to samo żądanie.'});
   let receiptStatus=created.receipt?.receipt_sent_at?'sent':created.receipt?.evidence?.mode==='preview'?'preview':created.receipt?'not_configured':'legacy';
   if(created.receipt?.evidence?.mode==='commercial'&&!created.receipt.receipt_sent_at&&this.legal.emailReady){
    try{
     if(await this.ensureLegalReceipt(user.id,created.project.id,created.receipt))receiptStatus='sent';else receiptStatus='failed';
    }catch{receiptStatus='failed';}
   }
   // In commercial mode the credit is already booked; retries keep the same project and credit.
   const receiptPending=created.receipt?.evidence?.mode==='commercial'&&receiptStatus!=='sent';
   return send(res,201,{project:created.project,receiptStatus,receiptPending,legalPreview:this.legal.preview});
  }
  if(segments[2]==='projects'&&segments[3]){
   const id=segments[3],p=await this.getProject(user.id,id);
   if(!p)return send(res,404,{error:'Nie znaleziono projektu.'});
   if(segments.length===5&&segments[4]==='legal-receipt'&&req.method==='POST'){
    if(!p.legal_receipt_pending)return send(res,200,{sent:true,alreadyReady:true});
    try{if(await this.ensureLegalReceipt(user.id,id))return send(res,200,{sent:true});}catch{}
    return send(res,503,{error:'Nie wysłano potwierdzenia. Projekt i wykorzystany kredyt pozostają zapisane. Spróbuj ponownie lub skontaktuj się z obsługą. / Confirmation not sent. Your project and credit remain recorded. Retry or contact support.',code:'LEGAL_RECEIPT_PENDING'});
   }
   if(p.legal_receipt_pending&&req.method==='POST')return send(res,409,{error:'Najpierw potwierdzenie warunków. / Terms confirmation required.',code:'LEGAL_RECEIPT_PENDING'});
   if(segments.length===4&&req.method==='GET')return send(res,200,{project:{...p,snapshot:snapshotWithProjectMemory(p.snapshot||{},{previous:p.snapshot})}});
   if(segments.length===4&&req.method==='DELETE'){
    try{await this.deleteProject(user.id,id);return send(res,200,{deleted:true,id,creditsRefunded:false});}
    catch(e){return send(res,503,{error:'Nie udało się usunąć projektu: '+String(e.message||e)});}
   }
   if(segments.length===4&&req.method==='PATCH'){
    const body=JSON.parse((await reqBody(req)).toString('utf8'));
    if(p.status==='finalized')return send(res,423,{error:'Nie można edytować ukończonego projektu.'});
    if(!Number.isInteger(body.revision)||!body.snapshot||typeof body.snapshot!=='object'||Array.isArray(body.snapshot))return send(res,400,{error:'Brak danych lub wersji projektu.'});
    // Name and language are selected before the charge and cannot be changed afterwards.
    if(body.title!==undefined&&String(body.title)!==p.title)return send(res,409,{error:'Nazwa projektu jest stała po utworzeniu.'});
    const originalLanguage=['pl','en'].includes(p.snapshot?.language)?p.snapshot.language:null;
    if(originalLanguage&&body.snapshot.language!==undefined&&body.snapshot.language!==originalLanguage)
     return send(res,409,{error:'Nie można zmienić języka utworzonego projektu.'});
    const nextSnapshot=originalLanguage?{...body.snapshot,language:originalLanguage}:body.snapshot;
    try{return send(res,200,{project:await this.rpc('dl_save_project',{p_user:user.id,p_id:id,p_snapshot:snapshotWithProjectMemory(nextSnapshot,{previous:p.snapshot}),p_revision:body.revision,p_title:p.title,p_stage:Number(body.stage)||1})});}
    catch(e){return send(res,409,{error:'Projekt zmienił się w innej karcie lub został ukończony. Odśwież go przed kolejną edycją.'});}
   }
   if(segments.length===5&&segments[4]==='recover-finalized'&&req.method==='POST'){
    const body=JSON.parse((await reqBody(req)).toString('utf8')||'{}');
    const restored=body.snapshot;
    if(p.status!=='finalized'||!Number.isInteger(body.revision)||body.revision!==p.revision)
     return send(res,409,{error:'Nieaktualna wersja ukończonego projektu — odśwież listę.'});
    if(['pl','en'].includes(p.snapshot?.language)&&restored?.language!==p.snapshot.language)
     return send(res,409,{error:'Język ukończonego projektu nie może być zmieniony.'});
    if(!restored?.finalizedAt||!restored?.businessLaunch?.plan||!restored?.deepStages?.guide?.report||!shouldRecover(p.snapshot,restored))
     return send(res,422,{error:'Kopia nie jest pełniejszym zapisem tego samego ukończonego projektu.'});
    try{
     const rows=await this.http('PATCH',`/rest/v1/dl_projects?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user.id)}&status=eq.finalized&revision=eq.${p.revision}`,{
      secret:true,prefer:'return=representation',body:{snapshot:snapshotWithProjectMemory(restored,{previous:p.snapshot}),revision:p.revision+1,stage:11,updated_at:new Date().toISOString()}
     });
     if(!Array.isArray(rows)||rows.length!==1)return send(res,409,{error:'Projekt zmienił się podczas przywracania.'});
     return send(res,200,{project:{id,revision:rows[0].revision,status:'finalized',restored:true}});
    }catch(e){return send(res,503,{error:'Nie można przywrócić kopii w Supabase: '+String(e.message||e)});}
   }
   if(segments.length===5&&segments[4]==='finalize'&&req.method==='POST'){
    const body=JSON.parse((await reqBody(req)).toString('utf8'));
    if(p.status==='finalized')return send(res,200,{project:{id,status:'finalized',revision:p.revision}});
    if(!body.snapshot?.finalizedAt)return send(res,400,{error:'Nie ukończono wszystkich etapów raportu.'});
    if(['pl','en'].includes(p.snapshot?.language)&&body.snapshot.language!==p.snapshot.language)
     return send(res,409,{error:'Nie można zmienić języka projektu.'});
    try{return send(res,200,{project:await this.rpc('dl_finalize_project',{p_user:user.id,p_id:id,p_revision:body.revision,p_snapshot:snapshotWithProjectMemory(body.snapshot,{previous:p.snapshot})})});}
    catch{return send(res,409,{error:'Projekt nie został finalizowany — sprawdź najnowszy zapis i spróbuj ponownie.'});}
   }
  }
  if(url.pathname==='/api/platform/checkout'&&req.method==='POST'){
   if(!this.stripeEnabled())return send(res,503,{error:'Sales closed. Sandbox not configured.',code:'SALES_NOT_OPEN'});
   if(!this.isAdmin(user))return send(res,403,{error:'Sandbox is administrator only.'});
   let body;try{body=JSON.parse((await reqBody(req,3000)).toString());}catch{return send(res,400,{error:'Invalid JSON.'});}
   if(!uuid(body?.requestId)||!validPrice(body?.pack,body?.currency,body?.amount)||!user.email)return send(res,400,{error:'Invalid package, currency, amount or request.'});
   const prices=await this.getPrices();const price=prices.find(x=>x.pack===body.pack&&x.currency===body.currency);
   if(price.amount!==body.amount)return send(res,409,{error:'Price changed. Refresh pricing.'});
   try{
    const args=checkoutParams({user,pack:price.pack,currency:price.currency,amount:price.amount,requestId:body.requestId,base:this.env.DROP_LAB_APP_URL||'https://droplabai.com'});
    const result=await this.stripeRequest('checkout/sessions',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':`dl-test-${user.id}-${body.requestId}`},body:args});
    if(result.livemode!==false||!/^cs_test_[A-Za-z0-9_]+$/.test(result.id||'')||new URL(result.url).origin!=='https://checkout.stripe.com')throw Error('INVALID_STRIPE_RESPONSE');
    return send(res,200,{url:result.url});
   }catch{return send(res,502,{error:'Could not create sandbox checkout. Retry the same request.'});}
  }
  if(url.pathname==='/api/platform/dev-credit'&&req.method==='POST'){
   if(!this.localCredit||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress))return send(res,403,{error:'Kredyty testowe są dostępne wyłącznie na lokalnym serwerze deweloperskim.'});
   const ref=`dev:${user.id}:${crypto.randomUUID()}`;
   return send(res,200,{balance:await this.rpc('dl_credit_grant',{p_user:user.id,p_amount:1,p_reference:ref})});
  }
  return send(res,404,{error:'Nieznana operacja platformy.'});
 }
}
