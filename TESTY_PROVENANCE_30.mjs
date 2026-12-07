import assert from 'node:assert/strict';
import {buildProjectProvenance,provenanceContext,dependentStageNumbers,pdfProvenanceIndex} from './provenance_map.mjs';
import {snapshotWithProjectMemory,withProjectMemory} from './project_memory.mjs';
import {createReportHTML} from './report_print.mjs';

const original={language:'en',stageApproved:true,
 answers:{starting_budget:{value:'1200 USD',informationStatus:'confirmed'},available_hours:{value:'6 repair hours per week; 2 admin hours separately',informationStatus:'confirmed'},service_duration:{value:'90 minutes per repair',informationStatus:'confirmed'}},
 businessModel:{approved:true,sections:{revenue:'Book repair only',pricing:'85 USD for 90 min',costs:'15 USD',operations:'6 hours per week'}},
 productDevelopment:{approved:true,draft:{name:'Book repair',pricing:'85 USD for 90 min',description:'Book repair only',benefits:['Keep cover intact']}},
 financialPlanning:{completed:true,plan:{currency:'USD',base:{price:85,unitCost:15,streams:[{name:'Book repair',price:85,unitCost:15}]} }},
 deepStages:{reality:{report:{headline:'Capacity must be respected'}},guide:{report:{headline:'Offer book repairs',steps:[{title:'Confirm intake times'}]}}}
};
const first=snapshotWithProjectMemory(structuredClone(original));
assert.equal(first.projectProvenance.version,1);
assert.equal(first.projectProvenance.stages.length,11);
assert.ok(first.projectProvenance.records.some(x=>x.kind==='client_confirmed'&&x.sourcePath.includes('service_duration')));
assert.ok(first.projectProvenance.records.some(x=>x.stage===7&&x.sourcePath.includes('base.price')));
assert.ok(first.projectProvenance.stages[3].sourcePath==='productDevelopment.draft');
assert.ok(dependentStageNumbers(4).includes(7)&&dependentStageNumbers(4).includes(11));
assert.equal(first.projectProvenance.pendingImpacts.length,0);
const secondInput=structuredClone(first);
secondInput.productDevelopment.draft.pricing='95 USD for 90 min';
secondInput.projectProvenance={version:1,records:[{sourcePath:'forged',kind:'client_confirmed'}],pendingImpacts:[{originStage:5,targetStage:3}]};
const second=snapshotWithProjectMemory(secondInput,{previous:first});
assert.ok(!second.projectProvenance.records.some(x=>x.sourcePath==='forged'),'browser-provided provenance must not be trusted');
assert.ok(second.projectProvenance.pendingImpacts.some(x=>x.originStage===4&&x.targetStage===7),'financial stage should require recheck after product pricing changes');
assert.ok(second.projectProvenance.pendingImpacts.some(x=>x.originStage===4&&x.targetStage===11),'guide should require recheck after product pricing changes');
assert.ok(!second.projectProvenance.pendingImpacts.some(x=>x.targetStage===3),'no retrograde dependency');
const thirdInput=structuredClone(second);
thirdInput.financialPlanning.plan.base.price=95;
const third=snapshotWithProjectMemory(thirdInput,{previous:second});
assert.ok(!third.projectProvenance.pendingImpacts.some(x=>x.originStage===4&&x.targetStage===7),'finance recheck clears pending finance impact');
assert.ok(third.projectProvenance.pendingImpacts.some(x=>x.originStage===4&&x.targetStage===11),'unchanged guide still marked');
const fourthInput=structuredClone(third);fourthInput.deepStages.guide.report.headline='Use updated pricing';
const fourth=snapshotWithProjectMemory(fourthInput,{previous:third});
assert.ok(!fourth.projectProvenance.pendingImpacts.some(x=>x.originStage===4&&x.targetStage===11),'updated guide clears outstanding impact');
const context=withProjectMemory({language:'en'},first,'finance');
assert.equal(context.__dlProvenance.version,1);
assert.ok(context.__dlProvenance.confirmedFactPaths.some(x=>x.includes('service_duration')));
assert.ok(JSON.stringify(context.__dlProvenance).length<12000,'bounded producer provenance pointers');
assert.equal(pdfProvenanceIndex(first).chapters[6].sourcePath,'financialPlanning.plan');
const report=createReportHTML({language:'en',meta:{name:'Test'},idea:{answers:{}},finance:{plan:{currency:'USD'}},deepStages:{reality:{report:{headline:'Reality'}},optimization:{report:{headline:'Optimization'}},guide:{report:{headline:'Guide'}}}});
for(let i=1;i<=11;i++)assert.ok(report.includes(`id="chapter-${i}" data-dl-stage="${i}"`));
assert.ok(report.includes('data-dl-origin="financialPlanning.plan"'));
assert.ok(!report.includes('data-dl-origin="forged"'));
console.log('PASS v5.26.30 provenance: trusted origins, 11 PDF stage maps, updates, cleared impacts, bounded context, legacy compatibility');
