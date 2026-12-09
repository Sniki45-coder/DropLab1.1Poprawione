// v5.26.68: durable Final Judge checkpoint. Fake Supabase implementing the same guards as
// supabase/008_final_checkpoint.sql; resume after a simulated server restart; static
// checks of the migration (additive, service_role only). Mock AI, no paid calls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FinalCheckpointStore,checkpointKeyHash} from './final_checkpoint_store.mjs';
import {FinalAuditCheckpointCache} from './final_v2_recovery.mjs';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {prepareStableFinal} from './stable_final_export.mjs';
import {runFinalJudgeV3} from './final_judge_v3.mjs';

const quiet={info(){},warn(){}};
const USER='u1',PROJECT='p1',REV=7,TOKEN='t1';
function fakeDb(){
 const db={rows:new Map(),lease:{token:TOKEN,running:true},project:{user:USER,revision:REV,status:'finalized'},issued:false,calls:[]};
 db.rpc=async(name,b)=>{db.calls.push(name);
  if(name==='dl_final_checkpoint_put'){
   if(!/^[a-f0-9]{64}$/.test(b.p_key)||!b.p_state||typeof b.p_state!=='object')return false;
   if(!db.lease.running||db.lease.token!==b.p_token)return false;
   if(db.project.user!==b.p_user||db.project.revision!==b.p_revision||db.project.status!=='finalized'||db.issued)return false;
   db.rows.set(b.p_project,{user:b.p_user,revision:b.p_revision,key:b.p_key,state:JSON.parse(JSON.stringify(b.p_state))});return true;}
  if(name==='dl_final_checkpoint_get'){
   if(db.issued)return null;const r=db.rows.get(b.p_project);
   return r&&r.user===b.p_user&&r.revision===b.p_revision&&r.key===b.p_key&&db.project.revision===b.p_revision?JSON.parse(JSON.stringify(r.state)):null;}
  if(name==='dl_final_checkpoint_delete'){const r=db.rows.get(b.p_project);if(r?.user===b.p_user){db.rows.delete(b.p_project);return true;}return false;}
  throw Error('unexpected rpc '+name);
 };
 return db;
}
const ref={key:JSON.stringify([USER,PROJECT,REV,'immutable-v67-final-judge-v3']),user:USER,project:PROJECT,revision:REV};

// 1. Store behaviour.
{
 const db=fakeDb();
 const off=new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:db.rpc,enabled:false,log:quiet});
 off.put({...ref,token:TOKEN},{version:3,n:1});await off.idle(ref.key);assert.equal(db.calls.length,0);assert.equal((await off.get(ref)).n,1);
 const store=new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:db.rpc,enabled:true,log:quiet});
 for(let n=1;n<=5;n++)store.put({...ref,token:TOKEN},{version:3,n});
 await store.idle(ref.key);
 assert.ok(db.calls.filter(c=>c==='dl_final_checkpoint_put').length<=2,'only the newest pending state is written');
 assert.equal(db.rows.get(PROJECT).state.n,5);assert.equal(db.rows.get(PROJECT).key,checkpointKeyHash(ref.key));
 const restarted=new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:db.rpc,enabled:true,log:quiet});
 assert.equal((await restarted.get(ref)).n,5,'restored after restart');
 const fresh=()=>new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:db.rpc,enabled:true,log:quiet});
 assert.equal(await fresh().get({...ref,key:JSON.stringify([USER,PROJECT,8,'immutable-v67-final-judge-v3']),revision:8}),null,'other revision');
 assert.equal(await fresh().get({...ref,key:JSON.stringify([USER,PROJECT,REV,'immutable-v66-final-judge-v2'])}),null,'other job fingerprint (engine)');
 assert.equal(await fresh().get({...ref,user:'someone-else'}),null,'other owner');
 // A write without the running lease is refused; a failing database never throws.
 db.lease.token='other';store.put({...ref,token:TOKEN},{version:3,n:9});await store.idle(ref.key);assert.equal(db.rows.get(PROJECT).state.n,5);db.lease.token=TOKEN;
 const broken=new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:async()=>{throw Error('UPSTREAM_HTTP_503');},enabled:true,log:quiet});
 broken.put({...ref,token:TOKEN},{version:3,n:1});await broken.idle(ref.key);assert.equal((await broken.get(ref)).n,1);
 assert.equal(await new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:async()=>{throw Error('x');},enabled:true,log:quiet}).get(ref),null);
 // Issued PDF: never resumed. Delete removes the row.
 db.issued=true;assert.equal(await new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:db.rpc,enabled:true,log:quiet}).get(ref),null);db.issued=false;
 await store.delete(ref);assert.equal(db.rows.has(PROJECT),false);assert.equal(await store.get(ref),null);
 console.log('PASS checkpoint store: memory first, durable write of newest state, lease/revision/key guards, failures never throw');
}

// 2. Final Judge v3 interrupted, process restarted (empty memory), resumed from the database.
function fixture(lang){
 const en=lang==='en',currency=en?'USD':'PLN',x=syntheticCompletedProject();
 const base={startup:[['Marketing',150],['Yarn',100],['Location',50]],fixed:[['Transport',50],['Email',20],['Forms',30]],unit:'repair',price:45,unitCost:10,unitCostBreakdown:{purchase:5,shipping:0,platformFees:0,packaging:0,other:5},initialUnits:10,growth:.1,firstSaleWeek:1,monthsBeforeFirstSale:0,cashReserve:150,cashReserveFloor:150,confirmedProtectedReserve:{confirmed:true,amount:150,currency,source:'customer.answers.x'}};
 const factors={pessimistic:{quantity:.7,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.55,growth:1}};
 const scenarios=Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])]));
 return prepareStableFinal(snapshotWithProjectMemory({language:lang,stageApproved:true,questions:[{id:'idea_description',prompt:'Idea'}],answers:{idea_description:{value:en?'Repair 45 USD; reserve 150 USD must not be spent.':'Naprawa 45 PLN; rezerwy 150 PLN nie wolno wydać.',informationStatus:'confirmed'},starting_budget:{value:`600 ${currency}`,informationStatus:'confirmed'}},businessCountry:en?'United States':'Polska',finalizedAt:x.meta.generatedAt,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,budget:`600 ${currency}`,team:'Solo'},productDevelopment:{approved:true,draft:{name:'Repair',description:'Single hole repair'}},brandDevelopment:{...x.brand,name:'Fixture',approved:true},marketingStrategy:{...x.marketing,completed:true},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios,financialGuard:{budget:600,budgetMode:'known',protectedReserve:150},assumptions:[],checks:[],rationale:'Verify demand.'}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:1,weeks:[{week:2,title:'Procurement',objective:'Stock',tasks:[en?'Buy the complete initial stock now with the whole 600 USD.':'Kup teraz cały zapas za całe 600 PLN.'],deliverable:'Stock',dependency:'Budget'}]}},deepStages:{...x.deepStages}}));
}
for(const lang of ['en','pl']){
 const en=lang==='en',bad=en?'Buy the complete initial stock now with the whole 600 USD.':'Kup teraz cały zapas za całe 600 PLN.',fixed=en?'Buy stock only within the spendable budget after funding is confirmed.':'Kupuj zapas tylko w ramach dostępnego budżetu po potwierdzeniu finansowania.';
 const prep=fixture(lang),db=fakeDb(),trace=[];
 const scores=Array.from({length:11},(_,i)=>({stage:i+1,score:8,feedback:'Improve detail.',targetId:''}));
 const ask=async({phase,prompt})=>{trace.push(phase);const p=JSON.parse(prompt),row=p.chapters.flatMap(c=>c.editable).find(r=>r.text===bad);return {overall:8,chapters:scores,critical:row?[{id:row.id,reason:'Spends the protected reserve.',conflictsWith:'protectedReserve=150'}]:[],resolved:p.previousIssues.map(i=>({issueId:i.issueId,reason:'Fixed.'}))};};
 // First process: initial audit, then the server stops before the repair.
 const first=new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:db.rpc,enabled:true,log:quiet});let stop=false;
 await assert.rejects(runFinalJudgeV3({initial:prep,ask,repair:async()=>{stop=true;throw Error('FINAL_V2_EXECUTION_BUDGET');},canContinue:()=>!stop,maxBytes:512000,onCheckpoint:s=>first.put({...ref,token:TOKEN},s)}),/EXECUTION_BUDGET/);
 await first.idle(ref.key);assert.equal(db.rows.get(PROJECT).state.version,3);assert.equal(db.rows.get(PROJECT).state.issues.length,1);
 // Second process (new lease, empty memory): resumes without a new initial audit.
 db.lease.token='t2';trace.length=0;
 const second=new FinalCheckpointStore({memory:new FinalAuditCheckpointCache(),rpc:db.rpc,enabled:true,log:quiet});
 const resume=await second.get(ref);assert.ok(resume);
 const out=await runFinalJudgeV3({initial:prep,ask,repair:async(s,stage,issues,{quality})=>{if(quality)return s;const n=structuredClone(s);n.businessLaunch.plan.weeks[0].tasks[0]=fixed;return snapshotWithProjectMemory(n,{previous:s});},maxBytes:512000,resume,onCheckpoint:s=>second.put({...ref,token:'t2'},s)});
 assert.ok(!trace.includes('initial'));assert.equal(trace[0],'critical');
 assert.equal(out.snapshot.businessLaunch.plan.weeks[0].tasks[0],fixed);assert.ok(out.audit.notes.some(n=>n.kind==='checkpoint-resumed'));
 await second.delete(ref);assert.equal(db.rows.has(PROJECT),false);
 console.log('PASS',lang,'export interrupted by a restart resumes from the database checkpoint without a new initial audit');
}

// 3. Migration and wiring contracts.
{
 const sql=readFileSync(new URL('./supabase/008_final_checkpoint.sql',import.meta.url),'utf8');
 assert.match(sql,/create table if not exists public\.dl_final_checkpoints/);
 for(const fn of ['dl_final_checkpoint_put','dl_final_checkpoint_get','dl_final_checkpoint_delete'])assert.match(sql,new RegExp(`create or replace function public\\.${fn}\\(`));
 assert.match(sql,/lease_token=p_token and lease_until>clock_timestamp\(\)/);
 assert.match(sql,/exists\(select 1 from public\.dl_final_pdfs where project_id=p_project\)/);
 assert.match(sql,/from public,anon,authenticated/);assert.match(sql,/to service_role/);
 assert.match(sql,/enable row level security/);
 const active=sql.split('\n').filter(l=>!l.trim().startsWith('--')).join('\n');
 assert.doesNotMatch(active,/\b(?:alter table public\.dl_(?!final_checkpoints)|drop |truncate )/i,'migration is additive');
 assert.doesNotMatch(active,/function public\.dl_(?:commit_final_pdf|ai_job_)/,'existing functions untouched');
 const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 assert.match(server,/DROP_LAB_FINAL_CHECKPOINT_DB==='1'/);assert.match(server,/resume:await finalCheckpoints\.get\(checkpointRef\)/);
 assert.match(server,/await finalCheckpoints\.idle\(checkpointKey\)/);assert.match(server,/await finalCheckpoints\.delete\(checkpointRef\)/);
 console.log('PASS migration 008 is additive and service_role only; server wiring is opt-in');
}
