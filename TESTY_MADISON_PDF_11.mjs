/** DROP LAB v5.26.23: PDF export regression for a completed 11/11 USD report.
 * Includes financing gap + financialGuard to exercise the exact v5.26.22 crash.
 * All project details below are synthetic test data, not a customer's snapshot. */
import assert from 'node:assert/strict';
import {createReportHTML} from './report_print.mjs';
import {auditCompletedProject} from './integrity_engine.mjs';
import {generateDirectPDF} from './report_pdf.mjs';

export function syntheticCompletedProject(){
 const monthly=Array.from({length:12},(_,i)=>({month:i+1,units:4,revenue:320,variable:120,fixed:75,operating:125,cumulative:125*(i+1)}));
 const scenarios=Object.fromEntries(['pessimistic','realistic','optimistic'].map((key,i)=>[key,{minimumCapital:1900+i*100,recommendedCapital:2100+i*100,revenue:3840,operating:1500,cumulative:1500,monthly}]));
 const funding=Object.fromEntries(Object.keys(scenarios).map((key,i)=>[key,{startupExpensesShortfall:100+i*100,preSaleFundingShortfall:250+i*100,totalFundingShortfall:900+i*100}]));
 const plan={currency:'USD',base:{unit:'ceramic restoration',price:80,unitCost:30,initialUnits:4,growth:0,initialCash:1500,cashReserve:500,cashReserveFloor:500,startup:[['Basic tools',1200]],fixed:[['Insurance',75]],streams:[{name:'Ceramic repair',price:80,unitCost:30,serviceMinutes:90}],assetAdvice:'Workshop access subject to confirmation'},scenarios,financialGuard:{budget:1500,currency:'USD',protectedReserve:500,scenarios:funding},assumptions:['Four orders a month is an estimate.'],checks:['Verify demand before investing.'],rationale:'Assumptions require verification.'};
 return {
  language:'en',meta:{name:'Madison Mended — PDF regression',language:'en',businessCountry:'United States',region:'Madison, Wisconsin, United States',generatedAt:'2026-12-07T12:00:00Z'},
  idea:{language:'en',questions:[{id:'idea_description',prompt:'What is your idea?'},{id:'starting_budget',prompt:'Starting budget?'}],answers:{idea_description:{value:'Local ceramic repair service',informationStatus:'confirmed'},starting_budget:{value:'1500 USD',informationStatus:'confirmed'},cash_reserve:{value:'500 USD protected cash reserve',informationStatus:'confirmed'},existing_resources:{value:'Basic hand tools, no confirmed premises',informationStatus:'confirmed'}}},
  market:{analysis:{report:{research:{summary:'Local demand requires confirmation.',signals:['Interview customers.'],competition:['Compare direct local providers.']},customer:{summary:'Local households',segments:[{name:'Collectors',need:'Broken ceramic repair'}]},opportunity:{summary:'Potential conditional demand.',directions:['Validate price acceptance.']},swot:{strengths:['Small-scale service'],weaknesses:['Unknown demand'],opportunities:['Local repair enquiries'],threats:['Substitutes']}},sources:[]}},
  model:{selected:'minimal',budget:'1500 USD',assets:'Basic tools',team:'Solo',sections:{revenue:'Fee per repair',pricing:'Quote by item',costs:'Materials and insurance',channels:'Direct enquiry',operations:'One order at a time',resources:'Tools owned, premises unconfirmed'}},
  product:{draft:{name:'Ceramic repairs',description:'Repaired household ceramic goods',pricing:'Per repair quote',delivery:'By appointment',resources:'Hand tools',benefits:['Avoid waste'],tasks:['Check tools and insurance'],unknowns:['Demand and permits']}},
  brand:{name:'Madison Mended',tagline:'Repair with care'},
  marketing:{plan:{audience:'Local households',acquisition:'Word of mouth',scheduleReason:'Pre-launch only',channels:[],slots:[],campaigns:[],setup:['Create a business profile'],assumptions:['Wait for operating approval']}},
  finance:{plan},
  launch:{plan:{periodWeeks:12,firstSaleWeek:4,weeks:[{week:1,title:'Prepare',objective:'Confirm operations',tasks:['Review insurance'],deliverable:'Requirements listed',dependency:[]}],phases:[{title:'Preparation',desc:'Complete prerequisites',goal:'Ready to register'}],prelaunch:['Confirm insurance'],formal:'Review applicable US regulations',risks:['Confirm premises'],startingAdvice:'Document initial scope'}},
  deepStages:{reality:{report:{headline:'Validate before spending',summary:'Confirm local requirements and customer demand',nextSteps:['Request insurance quote'],findings:[]}},optimization:{report:{headline:'Reduce fixed expenses',summary:'Test price and demand before investment',profitability:'Unconfirmed',levers:[],constraints:['Preserve $500 reserve']}},guide:{report:{headline:'Begin with verification',summary:'Practical checklist',firstAction:'Confirm insurance requirements',steps:[{title:'Verify requirements',how:'Contact insurance provider',result:'Written quote',dependsOn:[]}],checkpoints:['Verify actual demand']}}}
 };
}

const sample=syntheticCompletedProject();
const html=createReportHTML(sample);
assert.ok(html.includes('FINANCING GAP') || html.includes('FINANCING GAP —'), 'must enter financing-gap branch');
assert.ok(html.includes('Startup-expenses gap:'),'financialGuard gap must render');
assert.ok(html.includes('Madison Mended'));
for(let i=1;i<=11;i++)assert.ok(html.includes(`id="chapter-${i}"`),`chapter ${i}`);
assert.ok(html.includes('id="chapter-A"'));
console.log('PASS report HTML: completed 11-stage USD report, reserve $500, funding gap and financialGuard');
const shortPlan=structuredClone(sample);
shortPlan.finance.plan.scenarios=Object.fromEntries(Object.entries(shortPlan.finance.plan.scenarios).map(([k,v])=>[k,{...v,minimumCapital:100,recommendedCapital:100}]));
assert.ok(createReportHTML(shortPlan).includes('BUSINESS LAUNCH'));
console.log('PASS no-gap branch of report HTML');
const integrity=auditCompletedProject(sample);
assert.ok(Array.isArray(integrity.issues),'project audit should not throw');
console.log(`PASS integrity audit does not throw (${integrity.issues.filter(i=>i.severity==='blocking').length} synthetic fixture blocking findings)`);
if(process.argv.includes('--pdf')){
 const pdf=await generateDirectPDF(sample);
 assert.equal(pdf.subarray(0,5).toString('latin1'),'%PDF-');
 assert.ok(pdf.length>5000);
 const fs=await import('node:fs/promises');
 const path=process.env.DROP_LAB_PDF_SMOKE_OUTPUT;
 if(path)await fs.writeFile(path,pdf);
 console.log('PASS real Chromium/CDP PDF for 11/11 report: '+pdf.length+' bytes');
}
