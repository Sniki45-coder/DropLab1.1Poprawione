import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {finalAuditPacket,tagAuditPages,resolveAuditCorrection,auditFinalPacket,FINAL_AUDIT_MAX_BYTES} from './final_pdf_judge.mjs';
import {provenanceContext} from './provenance_map.mjs';
import {queryCerebrasJudge,resetCerebrasJudgeForTests,cerebrasCircuitState} from './cerebras_judge.mjs';
import {resetProviderPacingForTests} from './provider_rate_control.mjs';
const accept={winner:'A',decision:'accept',critical:false,reason:'Reviewed supplied evidence',corrections:[]};
const gate={issues:[],provenance:{records:[{secret:'FULL_MAP_SHOULD_NOT_APPEAR'}]}};
for(const lang of ['en','pl']){
 const quote=lang==='pl'?'Najpierw zweryfikuj zainteresowanie lokalnych klientów.':'Verify demand among local customers before spending.';
 const snapshot={language:lang,answers:{starting_budget:{value:lang==='pl'?'600 PLN':'600 USD',informationStatus:'confirmed'},reserve:{value:'150',informationStatus:'confirmed'},unknown:{value:'unknown',informationStatus:'preliminary'}},marketingStrategy:{completed:true,plan:{acquisition:quote}},productDevelopment:{approved:true,draft:{description:'Different stage text'}},financialPlanning:{completed:true,plan:{currency:lang==='pl'?'PLN':'USD',base:{price:45,streams:[{name:'Service',price:45,serviceMinutes:75}]}}}};
 const chapters=Object.fromEntries(Array.from({length:11},(_,i)=>[`chapter-${i+1}`,i+3]));chapters['chapter-A']=14;
 const rendered={chapters,pages:Array.from({length:15},(_,i)=>({page:i+1,text:`PAGE-${i+1} ${quote} `+'abc def ghi jkl '.repeat(i===8?2300:150)}))};
 const tags=tagAuditPages(rendered);assert.deepEqual(tags[0].stages,['FRONT']);assert.deepEqual(tags[2].stages,['S01']);assert.deepEqual(tags[7].stages,['S06']);assert.deepEqual(tags[13].stages,['S11','APPENDIX']);
 const packet=finalAuditPacket(snapshot,gate,rendered);assert.ok(packet.parts.length>1);assert.ok(packet.parts.every(x=>Buffer.byteLength(x.prompt)<=FINAL_AUDIT_MAX_BYTES));
 const all=packet.parts.flatMap(p=>JSON.parse(p.prompt).rendered.pages);
 for(const row of tags)assert.equal(all.filter(x=>x.page===row.page).map(x=>x.text).join(''),row.text);
 for(const part of packet.parts){const data=JSON.parse(part.prompt);assert.equal(data.language,lang);assert.equal(data.finance.price,45);assert.equal(data.finance.streams[0].serviceMinutes,75);assert.equal(data.customerAnswers.find(x=>x[0]==='unknown')[2],'preliminary');assert.equal(data.fields,undefined);assert.equal(data.provenance,undefined);assert.ok(!part.prompt.includes('FULL_MAP_SHOULD_NOT_APPEAR'));}
 assert.equal(packet.hash,finalAuditPacket(snapshot,gate,rendered).hash);
 assert.equal(resolveAuditCorrection(snapshot,{path:'S06',evidence:quote,issue:'Clarify'}).path,'marketingStrategy.plan.acquisition');
 assert.equal(resolveAuditCorrection(snapshot,{path:'S04',evidence:quote,issue:'Wrong stage'}).path,'S04');
 snapshot.marketingStrategy.plan.duplicate=quote;
 assert.equal(resolveAuditCorrection(snapshot,{path:'S06',evidence:quote,issue:'Ambiguous'}).path,'S06');delete snapshot.marketingStrategy.plan.duplicate;
 let calls=0;const approved=await auditFinalPacket(snapshot,packet,async()=>{calls++;return accept;});assert.equal(calls,packet.parts.length);assert.equal(approved.approved,true);
 calls=0;const rejected=await auditFinalPacket(snapshot,packet,async()=>++calls===2?{...accept,decision:'revise',critical:true,corrections:[{path:'S06',issue:'Conflict',evidence:quote}]}:accept);assert.equal(calls,packet.parts.length);assert.equal(rejected.approved,false);assert.equal(rejected.issues[0].stage,6);assert.ok(rejected.issues[0].dependentStages.includes(7));
 calls=0;await assert.rejects(auditFinalPacket(snapshot,packet,async()=>{if(++calls===2)throw Error('provider failed');return accept;}),/provider failed/);
 assert.deepEqual(provenanceContext(snapshot,'finance').stagePaths.map(x=>x.stage),[1,3,4,6,7]);
 console.log('PASS',lang,'15 pages, all content, bounded parts, origin, all-part approval, unique evidence, stage-local provenance',packet.parts.length,packet.maxPartBytes);
}
resetCerebrasJudgeForTests();resetProviderPacingForTests();
const base={apiKey:'fixture',system:'test',prompt:'test',phase:'final-pdf-judge',rateRetryCount:0,rateMinGapMs:0,delay:async()=>{}};
for(let i=0;i<3;i++)await assert.rejects(queryCerebrasJudge({...base,fetchFn:async()=>Response.json({}, {status:413})}),e=>e.status===413);
assert.equal(cerebrasCircuitState().open,false);
await assert.rejects(queryCerebrasJudge({...base,fetchFn:async()=>Response.json({error:'minute limit'}, {status:429,headers:{'retry-after':'35'}})}),e=>e.status===429);
assert.equal(cerebrasCircuitState().reason,'rate-cooldown');assert.ok(cerebrasCircuitState().openUntil-Date.now()<36000);
resetCerebrasJudgeForTests();
const source=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');assert.match(source,/auditFinalPacket\(snapshot,packet,askJudge,auditOptions\)/);assert.match(source,/auditFinalPacket\(candidate,p,askJudge,auditOptions\)/);assert.match(source,/immutable-v47-bounded-audit/);
assert.match(readFileSync(new URL('./index.html',import.meta.url),'utf8'),/judgeProvider==='cerebras'\?'Cerebras'/);
console.log('PASS final diagnostics, circuit isolation, real provider label, new audit fingerprint');
