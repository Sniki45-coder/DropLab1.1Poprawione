import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {Readable} from 'node:stream';
import {DropLabPlatform} from './platform_api.mjs';

const adminId='11111111-2222-4333-8444-555555555555';
const userId='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const secondId='77777777-8888-4999-aaaa-bbbbbbbbbbbb';
const env={DROP_LAB_PLATFORM:'1', SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fake',SUPABASE_SECRET_KEY:'sb_secret_fake',DROP_LAB_ADMIN_USER_ID:adminId,RENDER:'true'};
const values=new Map(),references=new Set();
const fakeFetch=async (url,opts)=>{
 if(url.includes('/auth/v1/user'))return new Response(JSON.stringify({id:opts.headers.Authorization==='Bearer admin-token'?adminId:userId,email:'owner@example.com'}),{status:200});
 if(url.includes('/auth/v1/admin/users'))return new Response(JSON.stringify({users:[{id:userId,email:'first@example.com'},{id:secondId,email:'second@example.com'}]}),{status:200});
 if(url.includes('/rest/v1/rpc/dl_credit_grant')){
  const b=JSON.parse(opts.body);
  if(!references.has(b.p_reference)){references.add(b.p_reference);values.set(b.p_user,(values.get(b.p_user)||0)+b.p_amount);}
  return new Response(JSON.stringify(values.get(b.p_user)),{status:200});
 }
 if(url.includes('/rest/v1/dl_wallets')||url.includes('/rest/v1/dl_wallet_ledger'))return new Response('[]',{status:200});
 throw new Error('Unexpected mocked endpoint '+url);
};
const platform=new DropLabPlatform(env,fakeFetch);
assert.equal(platform.isAdmin({id:adminId}),true);
assert.equal(platform.isAdmin({id:userId}),false);
assert.equal(new DropLabPlatform({...env,DROP_LAB_ADMIN_USER_ID:''}).isAdmin({id:adminId}),false);
async function request(token,path,method='POST',data={}){
 const req=Readable.from([Buffer.from(JSON.stringify(data))]); req.method=method;req.headers={authorization:`Bearer ${token}`};
 const result={};const res={writeHead(status){result.status=status;},end(text){result.body=JSON.parse(text);}};
 await platform.handle(req,res,new URL('https://drop-lab.example'+path),true);
 return result;
}
const uri='/api/platform/admin/grant-credits';
const id=crypto.randomUUID();
const data={emails:['first@example.com','SECOND@example.com','missing@example.com'],amount:2,requestId:id};
let r=await request('normal-token',uri,'POST',data);
assert.equal(r.status,403);assert.equal(values.size,0);
console.log('PASS: użytkownik bez uprawnień nie może przyznawać kredytów');
r=await request('admin-token',uri,'POST',{...data,amount:0});
assert.equal(r.status,400);
console.log('PASS: walidacja żądania');
r=await request('admin-token',uri,'POST',data);
assert.equal(r.status,200);assert.equal(r.body.added.length,2);assert.deepEqual(r.body.notFound,['missing@example.com']);
assert.equal(values.get(userId),2);assert.equal(values.get(secondId),2);
console.log('PASS: admin przyznaje kredyty istniejącym kontom po e-mailu');
r=await request('admin-token',uri,'POST',data);
assert.equal(r.status,200);assert.equal(values.get(userId),2);assert.equal(values.get(secondId),2);
console.log('PASS: ponowienie tego samego żądania nie nalicza ponownie kredytów');
r=await request('admin-token','/api/platform/me','GET');
assert.equal(r.status,200);assert.equal(r.body.isAdmin,true);
r=await request('normal-token','/api/platform/me','GET');
assert.equal(r.status,200);assert.equal(r.body.isAdmin,false);
console.log('PASS: panel jest widoczny wyłącznie dla admina');
