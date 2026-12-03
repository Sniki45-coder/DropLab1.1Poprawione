import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildProjectMemory,snapshotWithProjectMemory,withProjectMemory} from './project_memory.mjs';

const sample={version:'2.2',language:'en',stageApproved:true,answers:{
 starting_budget:{value:'70000 PLN',informationStatus:'confirmed'},
 idea_description:{value:'Two flower vending machines in Lublin',informationStatus:'confirmed'},
 existing_resources:{value:'I have no delivery van',informationStatus:'confirmed'},
 unknown_lease:{value:'Not sure',informationStatus:'to_be_determined'},
 revised_resource:{value:'I have three vans',informationStatus:'needs_review'}},
 marketIntelligence:{approved:true,region:'Lublin',analysis:{report:{research:{summary:'Working hypothesis: vending machines can sell flowers.'},customer:{summary:'Potential local buyers'},opportunity:{summary:'Validate the foot traffic before renting.'}}}},
 businessModel:{approved:true,selected:'minimal',sections:{revenue:'Revenue from TWO flower vending machines.',resources:'Delivery van must be rented, not owned.',operations:'Owner refills two machines.'}},
 productDevelopment:{approved:true,draft:{name:'Fresh flower bouquets',description:'Bouquets for two machines.',pricing:'Price to be tested.'}},
 brandDevelopment:{approved:true,name:'Florist A',accent:'#998877',logoData:'data:image/png;base64,verysecret',values:'Quality, honesty'},
 marketingStrategy:{completed:true,plan:{channels:[{name:'Instagram',purpose:'Local discovery'}],acquisition:'Test small-budget localized social posts.'}},
 financialPlanning:{completed:true,plan:{base:{startup:[['Machines',65000],['Installation',10000]],fixed:[['Energy',220],['Insurance',130]],price:120,unitCost:60,initialUnits:100,streams:[]},scenarios:{realistic:{revenue:200000,operating:20000}}}},
 businessLaunch:{completed:true,plan:{phases:[{title:'Verify locations',desc:'Count traffic, check rent terms'}]}},
 deepStages:{reality:{report:{findings:[{issue:'Loss of flowers',action:'Measure stock waste'}]}},optimization:{report:{levers:[{change:'Switch to a cheaper supplier',test:'Get 3 quotes'}]}},guide:{report:{steps:[{title:'Verify locations',dependsOn:'No prerequisite'}]}}}
};
let count=0;
function test(name,fn){fn();count++;console.log('PASS',name);}
test('contains direct customer facts and not pending answers',()=>{
 const m=buildProjectMemory(sample);
 assert.equal(m.language,'en');
 assert.ok(m.records.some(r=>r.key==='starting_budget'&&r.kind==='client_fact'));
 assert.ok(!m.records.some(r=>r.key==='unknown_lease'));
 assert.ok(!m.records.some(r=>r.key==='revised_resource')); // Unreviewed edits are not confirmed
 assert.ok(!JSON.stringify(m).includes('verysecret'));
});
test('keeps research, plans, finance, and optimization in separate reliability tiers',()=>{
 const m=buildProjectMemory(sample);
 assert.ok(m.records.some(r=>r.kind==='research_hypothesis'));
 assert.ok(m.records.some(r=>r.kind==='accepted_plan'));
 assert.ok(m.records.some(r=>r.kind==='calculated_estimate'));
 assert.ok(m.records.some(r=>r.kind==='unapproved_option'));
 assert.ok(!m.records.some(r=>r.kind==='client_fact'&&r.value.includes('cheaper supplier')));
});
test('flags financial gap without silently changing estimates',()=>{
 const m=buildProjectMemory(sample);
 assert.equal(m.financeBaseline.startupCost,75000);
 assert.equal(m.financeBaseline.fixedMonthly,350);
 assert.ok(m.issues.some(r=>r.code==='startup_above_budget'));
 assert.equal(m.financeBaseline.price,120);
 assert.equal(m.dependencies.financialRecalculationRequired,true);
});
test('stage 9 cannot see future stage 10 or 11 content',()=>{
 const context=withProjectMemory({idea:'test'},sample,'reality');
 assert.ok(!context.__dlProjectMemory.entries.some(r=>r.stage==='optimization'||r.stage==='guide'||r.stage==='reality'));
 assert.ok(context.__dlProjectMemory.entries.some(r=>r.stage==='finance'));
});
test('stage 11 sees risks and proposals but only as hypotheses',()=>{
 const c=withProjectMemory({language:'en'},sample,'guide');
 assert.ok(c.__dlProjectMemory.entries.some(r=>r.stage==='reality'&&r.kind==='risk_or_missing_data'));
 assert.ok(c.__dlProjectMemory.entries.some(r=>r.stage==='optimization'&&r.kind==='unapproved_option'));
 assert.ok(c.__dlMemoryRules.includes('never an implemented'));
});
test('edits invalidate downstream memory and exclude stale stages',()=>{
 const edited=structuredClone(sample);
 edited.answers.starting_budget.value='0 PLN';
 edited.stageReview={2:{reason:'answer_revised'},3:{reason:'answer_revised'},6:{reason:'answer_revised'},9:{reason:'answer_revised'}};
 const m=buildProjectMemory(edited);
 assert.ok(m.records.some(r=>r.key==='starting_budget'&&r.value==='0 PLN'));
 assert.ok(!m.records.some(r=>r.stage==='model'||r.stage==='finance'||r.stage==='optimization'));
 assert.equal(m.financeBaseline,null);
 assert.ok(m.dependencies.outdatedStages.includes('finance'));
});
test('zero-budget accepted, non-PLN flagged without fake conversion',()=>{
 const s=structuredClone(sample);s.answers.starting_budget.value='0 PLN';
 assert.ok(buildProjectMemory(s).issues.some(i=>i.code==='startup_above_budget'));
 s.answers.starting_budget.value='USD 100000';
 const m=buildProjectMemory(s);
 assert.ok(m.issues.some(i=>i.code==='currency_not_comparable'));
 assert.ok(!m.issues.some(i=>i.code==='startup_above_budget'));
});
test('rebuild overrides any manipulated snapshot memory',()=>{
 const bad={...sample,projectMemory:{version:999,records:[{key:'funded',kind:'client_fact'}]}};
 const patched=snapshotWithProjectMemory(bad);
 assert.equal(patched.projectMemory.version,1);
 assert.ok(!patched.projectMemory.records.some(r=>r.key==='funded'));
 assert.deepEqual({...patched.projectMemory,history:undefined},{...buildProjectMemory(patched),history:undefined});
});
test('change history is bounded and identifies revised or invalidated decisions',()=>{
 const saved=snapshotWithProjectMemory(sample);
 const revision=structuredClone(sample);revision.answers.starting_budget.value='80000 PLN';revision.stageReview={2:{reason:'answer_revised'}};
 revision.updatedAt='2026-12-03T11:00:00Z';
 const next=snapshotWithProjectMemory(revision,{previous:saved});
 assert.ok(next.projectMemory.history.some(x=>x.key==='starting_budget'&&x.event==='updated'));
 assert.ok(next.projectMemory.history.some(x=>x.stage==='model'&&x.event==='invalidated'));
 assert.ok(next.projectMemory.history.every(x=>!Object.hasOwn(x,'value')), 'History must not duplicate personal answers');
 assert.ok(next.projectMemory.history.length<=60);
 const evil={...revision,projectMemory:{version:1,records:[],history:[{event:'fake',key:'fake'}]}};
 const secure=snapshotWithProjectMemory(evil,{previous:saved});
 assert.ok(!secure.projectMemory.history.some(x=>x.event==='fake'));
});
test('same project always yields stable record fingerprints for same content',()=>{
 const m=buildProjectMemory(sample),n=buildProjectMemory(sample);
 assert.deepEqual(m,n);
});
test('browser and server use the same local module and no extra client confirmation',()=>{
 const client=readFileSync(new URL('./cloud_bridge.mjs',import.meta.url),'utf8');
 const ui=readFileSync(new URL('./index.html',import.meta.url),'utf8');
 const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
 const platform=readFileSync(new URL('./platform_api.mjs',import.meta.url),'utf8');
 assert.ok(client.includes('snapshotWithProjectMemory(value)'));
 assert.ok(client.includes('if((pending||processing)&&!(await flush()))'));
 assert.ok(ui.includes('window.DLProjectMemory'));
 assert.ok(server.includes("'/project_memory.mjs'"));
 assert.ok(platform.includes('snapshotWithProjectMemory(body.snapshot,{previous:p.snapshot})'));
});
console.log(`PASS v5.25 Project Memory: ${count} checks`);
