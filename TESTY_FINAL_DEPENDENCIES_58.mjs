import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {syntheticCompletedProject} from './TESTY_MADISON_PDF_11.mjs';
import {snapshotWithProjectMemory} from './project_memory.mjs';
import {computeFinanceScenario} from './finance_calculator.mjs';
import {prepareStableFinal} from './stable_final_export.mjs';
import {acknowledgeReviewedDependencies,runFinalJudgeV2,makeV2Packet} from './final_judge_v2.mjs';
import {filterRelevantResearchSources,competitorIdentityMatches,filterMarketClaimReferences} from './research_relevance.mjs';
import {associateMarketClaims} from './market_ai.mjs';
import {additionalCostChecks} from './financial_cost_audit.mjs';
import {reconcileFinalContent} from './final_content_consistency.mjs';
import {createReportHTML} from './report_print.mjs';
import {generateDirectPDF} from './report_pdf.mjs';
import {readRenderedPDF} from './final_pdf_judge.mjs';

const sourceA={title:'Northstar Slide Scanning',url:'https://northstarslides.example/prices',snippet:'Mounted slide scanning, digitisation of 50 slides costs 70 USD.'};
const sourceB={title:'Other Image Lab',url:'https://otherimagelab.example/prices',snippet:'Mounted slide scanning, digitisation of 50 slides costs 70 USD.'};
const sourceC={title:'Local insurance and hosting agency',url:'https://unrelated.example',snippet:'Business marketing budget and local insurance plans.'};
const claim='Northstar Slide Scanning — mounted slide scanning digitisation costs 70 USD.';
assert.equal(competitorIdentityMatches(claim,sourceA),true);assert.equal(competitorIdentityMatches(claim,sourceB),false);
const found=filterRelevantResearchSources([sourceA,sourceB,sourceC,sourceA],{answers:[{id:'idea_description',value:'Mounted slide scanning and digitisation for local families. Budget 900 USD, reserve 250 USD, insurance, marketing.'}]});
assert.deepEqual(found,[sourceA,sourceB]);
const links=associateMarketClaims({research:{competition:[claim]}},[sourceB,sourceA],'en');assert.equal(links.length,1);assert.equal(links[0].sourceUrl,sourceA.url);
const wrong={section:'Competition',claim,sourceUrl:sourceB.url,sourceTitle:sourceB.title};
assert.deepEqual(filterMarketClaimReferences([wrong,...links],found),links);
assert.equal(filterMarketClaimReferences([{...links[0],claim:claim.replace('70 USD','99 USD')}],found).length,0);
console.log('PASS research: topic relevance, deduplication, competitor identity and numerical evidence');

for(const language of ['en','pl']){
 const en=language==='en',currency=en?'USD':'PLN',x=syntheticCompletedProject();
 const idea=en?'I run the project by myself. Mounted slide scanning, one batch of up to 50 slides for 70 USD, 90 minutes per batch. I can work 6 production hours and 2 admin hours weekly, maximum 4 batches per week. I have no customers yet. Protected reserve: 250 USD.':'Prowadzę jednoosobową działalność, samodzielnie. Partia do 50 slajdów za 70 PLN. Partia trwa 90 minut. Maksymalnie 4 partie tygodniowo. Nie mam jeszcze klientów. Chroniona rezerwa: 250 PLN.';
 const base={startup:[[en?'Cleaning supplies':'Środki czyszczące',45],[en?'Intake log':'Rejestr',25]],fixed:[[en?'Website hosting':'Hosting strony',10],[en?'Insurance estimate':'Szacunek ubezpieczenia',35]],unit:en?'batch':'partia',price:70,unitCost:6,unitCostBreakdown:{other:4,purchase:0,shipping:0,packaging:2,platformFees:0},initialUnits:4,growth:.1,serviceMinutes:90,firstSaleWeek:8,monthsBeforeFirstSale:1,cashReserve:250,cashReserveFloor:250};
 const factors={pessimistic:{growth:.5,quantity:.5},realistic:{growth:1,quantity:1},optimistic:{growth:1.2,quantity:1.5}};
 const scenarios=Object.fromEntries(Object.keys(factors).map(k=>[k,computeFinanceScenario(base,k,factors[k])]));
 const longDesc=Array.from({length:36},(_,i)=>`${i+1}. ${en?'Check the documented procedure for safe handling and the condition of each slide.':'Sprawdź udokumentowaną procedurę bezpiecznej obsługi i stan każdego slajdu.'}`).join('\n')+'\nDESCRIPTIONTAIL58 complete.';
 const source=snapshotWithProjectMemory({language,stageApproved:true,questions:[{id:'idea_description',prompt:'Idea'},{id:'starting_budget',prompt:'Budget'}],answers:{idea_description:{value:idea,informationStatus:'confirmed'},starting_budget:{value:`900 ${currency}`,informationStatus:'confirmed'},team_plan:{value:'Samodzielnie',informationStatus:'confirmed'}},businessCountry:en?'United States':'Polska',finalizedAt:x.meta.generatedAt,marketIntelligence:{...x.market,approved:true},businessModel:{...x.model,approved:true,team:'unknown',budget:`900 ${currency}`},productDevelopment:{approved:true,draft:{name:'Slide scan',description:longDesc}},brandDevelopment:{...x.brand,name:'Dependency regression',approved:true},marketingStrategy:{completed:true,plan:{...x.marketing.plan,channels:[{name:'Facebook',plan:'Create the profile'}],setup:[en?'Prepare examples':'Przygotuj przykłady',en?'Verify permission':'Sprawdź zgody'],slots:[{day:1,time:'10:00',topic:en?'Customer testimonials':'Opinie klientów',headline:en?'Hear from our first customers':'Opinie pierwszych klientów',channel:'Facebook',caption:en?'Book now!':'Zarezerwuj termin!',cta:en?'Book now':'Zarezerwuj termin'},{day:2,time:'12:00',topic:en?'Show the scanning process':'Pokaż proces',headline:'Test',channel:'Facebook'}],campaigns:[{title:en?'Referral reward':'Nagroda za polecenie',copy:'Conditional referral offer'}],acquisition:en?'Travel to local drop-off appointments.':'Dojazdy do miejsca odbioru.'}},financialPlanning:{completed:true,plan:{currency,base,scenarioFactors:factors,scenarios,financialGuard:{budget:900,budgetMode:'known',protectedReserve:250},assumptions:[],checks:[],rationale:'Validate demand.'}},businessLaunch:{...x.launch,completed:true,plan:{...x.launch.plan,firstSaleWeek:8}},deepStages:{...x.deepStages,optimization:{report:{...x.deepStages.optimization.report,constraints:[]}}}});
 const normalized=prepareStableFinal(source).snapshot;
 const changed=structuredClone(normalized);changed.marketingStrategy.plan.scheduleReason+=' — revised preparation.';
 const marked=snapshotWithProjectMemory(changed,{previous:normalized});
 const p=prepareStableFinal(marked);
 assert.equal(p.blocked,false);
 for(const n of [7,8,9,10])assert.ok(p.verdict.dependencyRechecksPending.includes(n),`stage ${n} must initially be pending`);
 const staleAfterReview=structuredClone(p.snapshot);staleAfterReview.financialPlanning.plan.rationale='Changed after evaluation';
 const stillPending=acknowledgeReviewedDependencies(p,staleAfterReview,[6,7]);assert.ok(stillPending.verdict.dependencyRechecksPending.includes(7),'different hashes cannot be acknowledged');
 const scope=acknowledgeReviewedDependencies(p,p.snapshot,[6,7]);assert.ok(!scope.verdict.dependencyRechecksPending.includes(7));assert.ok(scope.verdict.dependencyRechecksPending.includes(8));
 const all=Array.from({length:13},(_,i)=>({page:i+1,text:`PAGE ${i+1} FULL CONTENT`}));
 const chapters=Object.fromEntries(Array.from({length:11},(_,i)=>['chapter-'+(i+1),i+2]));chapters['chapter-A']=13;
 const rendering={chapters,pages:all};
 const packet=makeV2Packet(p.snapshot,rendering,{phase:'quality',stage:7});
 for(const n of [8,9,10,11])assert.ok(packet.context.dependentPagesForCriticalChecks.some(q=>q.page===chapters['chapter-'+n]),`S${n} full page required for dependency check`);
 let calls=0;
 const final=await runFinalJudgeV2({initial:p,render:async src=>src,read:async()=>rendering,ask:async({phase})=>{calls++;assert.equal(phase,'initial');return {overall:8.5,chapters:Array.from({length:11},(_,i)=>({stage:i+1,score:8,feedback:'Keep validated details.'})),critical:[]};},repair:async s=>s});
 assert.equal(calls,1);assert.deepEqual(final.verdict.dependencyRechecksPending,[]);assert.deepEqual(final.source.finalValidation.pendingStages,[]);assert.deepEqual(final.snapshot.answers,source.answers);assert.equal(final.snapshot.financialPlanning.plan.base.cashReserve,250);
 const m=final.snapshot.marketingStrategy.plan;const prep=m.calendar.filter(r=>r.kind==='preparation');assert.ok(prep.length>=3);assert.ok(Math.max(...prep.map(r=>r.day))<Math.min(...m.slots.map(r=>r.day)));assert.ok(m.slots.every((slot,i)=>m.calendar.some(r=>r.kind==='publication'&&r.slotIndex===i&&r.day===slot.day&&r.title===slot.topic)));assert.ok(m.slots.every(slot=>slot.publicationGate));assert.doesNotMatch(m.slots[0].headline,/first customers|opinie pierwszych/i);assert.deepEqual(reconcileFinalContent(final.snapshot),final.snapshot);
 const cost=additionalCostChecks(final.snapshot,en);assert.equal(cost.length,3);assert.match(cost.join(' '),en?/Travel\/handovers.*Referral programme.*Hosting/s:/Dojazdy.*Polecenia.*Hosting/s);
 const html=createReportHTML(final.source);assert.match(html,en?/Forecast sales in month 1 — base case/:/Prognozowana sprzedaż w miesiącu 1/);assert.match(html,en?/By myself/:/Samodzielnie/);assert.ok(html.includes('DESCRIPTIONTAIL58'));assert.doesNotMatch(html,en?/Upstream data changed; recheck dependent recommendations/:/Dane wcześniejszych etapów uległy zmianie; zweryfikuj zależne zalecenia/);
 console.log('PASS',language,'actual recheck acknowledgement, exact hash protection, scope coverage, ordered calendar, testimonials, costs and PDF template');
 if(en&&process.argv.includes('--pdf')){const pdf=await generateDirectPDF(final.source);const read=await readRenderedPDF(pdf);assert.ok(read.pages.some(x=>x.text.includes('DESCRIPTIONTAIL58')));assert.ok(read.pages.at(-1).text.includes('Final validation'),'provenance table should not occupy an isolated final page in the long-description fixture');if(process.env.DL58_PDF_OUTPUT)writeFileSync(process.env.DL58_PDF_OUTPUT,pdf);console.log('PASS real PDF',read.pages.length,'pages; final page',read.pages.at(-1).text.length,'characters');}
}
