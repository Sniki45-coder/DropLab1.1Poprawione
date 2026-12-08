import assert from 'node:assert/strict';
import {auditFinalPacket,finalAuditPacket} from './final_pdf_judge.mjs';
import {mergeFinanceRepair} from './final_finance_repair.mjs';
const accept={winner:'A',decision:'accept',critical:false,reason:'Verified',corrections:[]};
for(const lang of ['pl','en']){
 const s={language:lang,answers:{starting_budget:{value:lang==='pl'?'600 PLN':'600 USD'}},marketingStrategy:{plan:{summary:'Before'}},deepStages:{optimization:{report:{summary:'Original'}}},financialPlanning:{plan:{currency:lang==='pl'?'PLN':'USD',base:{cashReserve:150},financialGuard:{budget:600,availableAfterReserve:450,protectedReserve:150},scenarios:{realistic:{minimumCapital:300,monthly:[{cumulative:-155}]}}}}};
 const make=(stages,text)=>({prompt:JSON.stringify({rendered:{pages:[{page:1,stages,text}]}})});
 const a=make(['S06'],'unchanged marketing'),b=make(['S10'],'optimization');const packet={hash:'first',parts:[a,b]};
 const cache=new Map();let calls=0;const ask=async()=>{calls++;return accept;};
 assert.equal((await auditFinalPacket(s,packet,ask,{cache})).approved,true);assert.equal(calls,2);
 const changed=structuredClone(s);changed.deepStages.optimization.report.summary='Revised';const newer={hash:'second',parts:[a,make(['S10'],'revised optimization')]};
 assert.equal((await auditFinalPacket(changed,newer,ask,{cache})).approved,true);assert.equal(calls,3);
 const upstream=structuredClone(changed);upstream.marketingStrategy.plan.summary='Changed marketing facts';await auditFinalPacket(upstream,newer,ask,{cache});assert.equal(calls,5,'dependent packet must be re-reviewed even if its PDF text stays the same');
 const rejected={winner:'A',decision:'revise',critical:true,reason:'Still wrong',corrections:[{path:'S10',issue:'Conflict',evidence:'Observed mismatch'}]};const rejectCache=new Map();const blocked=await auditFinalPacket(s,packet,async()=>rejected,{cache:rejectCache});assert.equal(blocked.approved,false);assert.equal((await auditFinalPacket(s,packet,async()=>{throw Error('must reuse exact verdict')},{cache:rejectCache})).approved,false);let crossCalls=0;await auditFinalPacket(changed,packet,async()=>{crossCalls++;return accept;},{cache:rejectCache});assert.equal(crossCalls,2,'a previously rejected packet pointing to a changed remote stage is invalidated');
 const rendered={chapters:{'chapter-7':1},pages:[{page:1,text:'Net flow'}]};const real=JSON.parse(finalAuditPacket(s,{issues:[]},rendered).prompt).finance;assert.equal(real.scenarios.realistic.firstMonthSpendableBalance,295);assert.equal(real.scenarios.realistic.minimumSpendableBalance,150);assert.match(real.cashDefinition,/includes subsequent cash flows/);
 const raw={fixed:[{name:'Transport',amount:50}],startup:[{name:'Equipment',amount:100}],currency:'USD',price:45};assert.deepEqual(mergeFinanceRepair(raw,{changes:[{category:'fixed',index:0,amount:40}]}),{...raw,fixed:[{name:'Transport',amount:40}]});assert.equal(raw.fixed[0].amount,50);assert.throws(()=>mergeFinanceRepair(raw,{changes:[{category:'price',index:0,amount:1}]}));assert.throws(()=>mergeFinanceRepair(raw,{changes:[{category:'fixed',index:1,amount:1}]}));assert.throws(()=>mergeFinanceRepair(raw,{changes:[{category:'fixed',index:0,amount:-1}]}));
 console.log('PASS',lang,'exact reuse, dependency invalidation, retained rejection, cash balance, sparse finance corrections');
}
