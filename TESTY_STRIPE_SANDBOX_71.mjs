import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import {DropLabPlatform} from './platform_api.mjs';
import {PACKS,PURPOSE,paidSession,checkoutParams} from './stripe_payments.mjs';
const ADMIN='11111111-2222-4333-8444-555555555555',OTHER='99999999-2222-4333-8444-555555555555',REQ='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const env={DROP_LAB_PLATFORM:'1',SUPABASE_URL:'http://mock.test',SUPABASE_PUBLISHABLE_KEY:'fixture',SUPABASE_SECRET_KEY:'fixture',DROP_LAB_ADMIN_USER_ID:ADMIN,STRIPE_SECRET_KEY:'sk_test_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',DROP_LAB_APP_URL:'https://droplabai.com'};
const prices=Object.entries(PACKS).flatMap(([pack,credits],i)=>['pln','usd'].map(currency=>({pack,currency,amount:(currency==='pln'?[7999,19999,29999]:[1999,4999,7499])[i]})));
let createCalls=0,bookCalls=0,balance=0,session,failDb=false;const bookings=new Map();
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
const fetcher=async(url,o={})=>{
 if(url==='https://api.stripe.com/v1/checkout/sessions'){
  createCalls++;assert.equal(o.headers.Authorization,'Bearer sk_test_fixture');assert.equal(o.headers['Idempotency-Key'],`dl-test-${ADMIN}-${REQ}`);const b=o.body;assert.equal(b.get('line_items[0][price_data][unit_amount]'),'19999');assert.equal(b.get('line_items[0][quantity]'),'1');assert.equal(b.get('metadata[credits]'),'3');assert.equal(b.get('adaptive_pricing[enabled]'),'false');assert.equal(b.get('allow_promotion_codes'),'true');assert.equal(b.get('client_reference_id'),ADMIN);assert.equal(b.get('success_url'),'https://droplabai.com/?view=profile&payment=success');return json({id:'cs_test_fixture',livemode:false,url:'https://checkout.stripe.com/c/pay/cs_test_fixture'});
 }
 if(url.startsWith('https://api.stripe.com/v1/checkout/sessions/'))return json(session);
 if(!url.startsWith('http://mock.test'))throw Error('Network forbidden '+url);
 const u=new URL(url),b=o.body?JSON.parse(o.body):null;
 if(u.pathname==='/auth/v1/user')return json({id:o.headers.Authorization==='Bearer admin'?ADMIN:OTHER,email:'fixture@example.test'});
 if(u.pathname==='/rest/v1/dl_credit_prices'){
  if(o.method==='PATCH'){const p=prices.find(p=>u.searchParams.get('pack')==='eq.'+p.pack&&u.searchParams.get('currency')==='eq.'+p.currency);p.amount=b.amount;return json([p]);}return json(prices);
 }
 if(u.pathname==='/rest/v1/rpc/dl_stripe_book_sandbox'){
  bookCalls++;if(failDb)return json({message:'fixture unavailable'},503);assert.equal(b.p_user,ADMIN);assert.equal(b.p_credits,3);assert.equal(b.p_paid_amount,15000);assert.equal(b.p_list_amount,19999);if(!bookings.has(b.p_session)){bookings.set(b.p_session,b);balance+=b.p_credits;}return json(balance);
 }
 if(u.pathname==='/rest/v1/dl_wallets')return json([{balance}]);
 if(u.pathname==='/rest/v1/dl_wallet_ledger')return json([]);
 if(u.pathname==='/rest/v1/dl_stripe_purchases'){assert.ok(u.searchParams.get('user_id'));return json([]);}
 throw Error('Unexpected mocked route '+url);
};
const p=new DropLabPlatform(env,fetcher);
const server=http.createServer(async(req,res)=>{try{await p.handle(req,res,new URL(req.url,'http://localhost'),true);}catch(e){res.writeHead(500);res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/platform/`;
const call=(path,b,token='admin')=>fetch(base+path,{method:b===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:b===undefined?undefined:JSON.stringify(b)});
const payload={requestId:REQ,pack:'founder',currency:'pln',amount:19999};
const signed=async(event,valid=true)=>{const raw=JSON.stringify(event),t=Math.floor(Date.now()/1000),v=crypto.createHmac('sha256',env.STRIPE_WEBHOOK_SECRET).update(`${t}.${raw}`).digest('hex');return fetch(base+'stripe/webhook',{method:'POST',headers:{'stripe-signature':`t=${t},v1=${valid?v:'0'.repeat(64)}`},body:raw});};
const meta={purpose:PURPOSE,pack:'founder',currency:'pln',credits:'3',list_amount:'19999',request_id:REQ};
session={id:'cs_test_fixture',livemode:false,status:'complete',payment_status:'paid',mode:'payment',metadata:meta,client_reference_id:ADMIN,currency:'pln',amount_subtotal:19999,amount_total:15000,total_details:{amount_discount:4999,amount_tax:0,amount_shipping:0},payment_intent:'pi_fixture'};
const event={livemode:false,type:'checkout.session.completed',data:{object:{id:session.id,metadata:meta}}};
try{
 assert.equal((await (await call('config')).json()).stripeEnabled,false);
 assert.equal((await (await call('me',undefined,'other')).json()).stripeTestEnabled,false);
 assert.equal((await (await call('me')).json()).stripeTestEnabled,true);
 assert.equal((await call('checkout',payload,'other')).status,403);
 assert.equal((await call('checkout',{...payload,amount:1})).status,400);
 assert.equal((await call('checkout',{...payload,amount:100})).status,409);
 assert.equal((await call('checkout',{...payload,requestId:'bad'})).status,400);assert.equal(createCalls,0);
 const r=await call('checkout',payload);assert.equal(r.status,200,await r.clone().text());assert.equal(createCalls,1);
 assert.equal((await signed(event,false)).status,400);assert.equal((await signed({...event,livemode:true})).status,400);assert.equal(bookCalls,0);
 const original=session;session={...original,payment_status:'unpaid'};assert.equal((await signed(event)).status,200);assert.equal(bookCalls,0);
 session={...original,client_reference_id:OTHER};assert.equal((await signed(event)).status,503);assert.equal(bookCalls,0);
 session={...original,amount_total:999};assert.equal((await signed(event)).status,503);assert.equal(bookCalls,0);
 session=original;failDb=true;assert.equal((await signed(event)).status,503);assert.equal(balance,0);failDb=false;
 assert.equal((await signed(event)).status,200);assert.equal(balance,3);assert.equal((await signed({...event,type:'checkout.session.async_payment_succeeded'})).status,200);assert.equal(balance,3);
 assert.equal((await signed({...event,type:'checkout.session.async_payment_failed'})).status,200);assert.equal(balance,3);
 assert.equal((await call('admin/prices',{pack:'founder',currency:'pln',amount:21000},'other')).status,403);
 assert.equal((await call('admin/prices',{pack:'founder',currency:'pln',amount:21000})).status,200);assert.equal((await call('checkout',payload)).status,409);
 assert.equal((await call('purchases')).status,200);
 console.log('PASS mocked HTTP: sandbox admin gate, authoritative catalog, stale price, signature, canonical Stripe session, unpaid/failed events, DB failure retry, duplicate completion, price update, history');
}finally{await new Promise(r=>server.close(r));}
assert.equal(new DropLabPlatform({...env,STRIPE_SECRET_KEY:'sk_live_fixture'},fetcher).stripeEnabled(),false);
assert.throws(()=>checkoutParams({user:{id:ADMIN},pack:'starter',currency:'usd',amount:1999,requestId:REQ,base:'http://evil.test'}));
assert.equal(paidSession({...session,payment_status:'no_payment_required',amount_total:0,total_details:{amount_discount:19999,amount_tax:0,amount_shipping:0},payment_intent:null},ADMIN).p_paid_amount,0);
assert.throws(()=>paidSession({...session,livemode:true},ADMIN));
const sql=fs.readFileSync(new URL('./supabase/010_stripe_sandbox.sql',import.meta.url),'utf8');for(const invariant of [/unique\(user_id,request_id\)/,/payment_intent text unique/,/for update/,/dl_credit_grant/,/p_paid_amount%p_credits/,/project_id uuid unique/,/enable row level security/,/security invoker/,/revoke all on function/])assert.match(sql,invariant);
console.log('PASS pure validators and SQL static invariants (not real database execution)');
