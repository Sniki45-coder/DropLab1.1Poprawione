import assert from 'node:assert/strict';
import {financeContext,normalizeFinanceOutput,financeSystemForContext,financePrompt} from './finance_ai.mjs';
import {rawFinanceInputsFromReport,validateServiceEstimate} from './finance_service_estimates.mjs';
import {compareStage} from './comparative_ai.mjs';
let count=0;
function fixture(language){
 const en=language==='en', currency=en?'USD':'PLN', name=en?'Wool sweater mending':'Naprawa swetrów',t=(a,b)=>en?a:b;
 const input={language,project:{currency,answers:{first_offer:{informationStatus:'confirmed',value:t('Services: ','Usługi: ')+name+' (45 '+currency+', 75 min)'},starting_budget:{informationStatus:'confirmed',value:'600 '+currency},cash_reserve:{informationStatus:'confirmed',value:'150 '+currency}},questionTexts:{cash_reserve:t('Protected cash reserve','Rezerwa gotówkowa')}},product:{approved:true,draft:{name,description:t('Single repair service','Jedna usługa naprawy')}},model:{selected:'solo',sections:{},team:t('Solo','Samodzielnie')},brand:{approved:true,name:'Mending Studio'},marketing:{completed:true,plan:{slots:[],channels:[],setup:[]}}};
 const ctx=financeContext(input); assert.equal(ctx.language,language);assert.equal(ctx.product.approvedServiceCatalog[0].price,45);assert.equal(ctx.product.approvedServiceCatalog[0].serviceMinutes,75);
 const doc={currency,startup:[{name:t('Opening tools','Narzędzia na start'),amount:'100'},{name:t('Workshop materials','Materiały warsztatowe'),amount:'60,00'},{name:t('Launch tasks','Zadania startowe'),amount:20}],fixed:[{name:t('Workshop utilities','Media warsztatu'),amount:20},{name:t('Local marketing','Marketing lokalny'),amount:10},{name:t('Basic supplies','Podstawowe wyposażenie'),amount:10}],price:999,unitCost:'5,00',unitCostBreakdown:{purchase:'5',shipping:0,platformFees:0,packaging:0,other:0},initialUnits:'5',growth:'5%',unit:t('repair service','usługa naprawy'),serviceMinutes:1,cashReserve:'150',scenarioFactors:{pessimistic:{quantity:2,growth:.7},realistic:{quantity:1,growth:1},optimistic:{quantity:1.3,growth:1.2}},rationale:t('The cautious initial demand and all proposed costs must be checked before launch.','Ostrożne założenia popytu oraz proponowane koszty należy sprawdzić przed uruchomieniem.'),assetAdvice:t('Verify which tools are owned before purchasing additional equipment.','Sprawdź posiadane narzędzia przed zakupem dodatkowego wyposażenia.'),assumptions:t(['Materials are estimated from the proposed repair process.','Demand estimates require a customer pilot.','The workshop has not started trading.','Owner work is not included in fixed cash costs.'],['Materiały oszacowano na podstawie procesu naprawy.','Szacunek popytu wymaga próbnej sprzedaży.','Warsztat nie rozpoczął jeszcze sprzedaży.','Praca właściciela nie stanowi kosztu stałego.']),checks:t(['Confirm equipment and materials costs.','Validate the initial monthly demand.','Check local regulatory requirements.','Measure the time for each service.'],['Potwierdź koszty sprzętu i materiałów.','Zweryfikuj początkowy miesięczny popyt.','Sprawdź lokalne wymagania formalne.','Zmierz czas wykonania każdej usługi.'])};
 return {ctx,doc};
}
const results=[];
for(const lang of ['pl','en']){
 const {ctx,doc}=fixture(lang);
 assert.match(financeSystemForContext(ctx),/0\.25/);assert.match(financePrompt(ctx),/0\.25/);
 const report=normalizeFinanceOutput(doc,ctx);
 assert.equal(report.base.price,45);assert.equal(report.base.serviceMinutes,75);assert.equal(report.base.cashReserve,150);assert.equal(report.base.unitCost,5);assert.equal(report.base.initialUnits,5);assert.equal(report.base.growth,.05);assert.equal(report.scenarioFactors.pessimistic.quantity,.7);
 assert.match(report.rationale,lang==='en'?/Standard hypothetical/:/standardowe hipotetyczne/);assert.match(report.scenarioFactors.realistic.description,lang==='en'?/Base-case/:/Bazowy/);count++;
 const repaired=normalizeFinanceOutput({...doc,growth:5,scenarioFactors:undefined},ctx);assert.equal(repaired.base.growth,0);assert.match(repaired.rationale,lang==='en'?/zero growth/:/zerowy wzrost/);count++;
 const capped=normalizeFinanceOutput({...doc,growth:.25},ctx);assert.ok(capped.base.growth*1.2<=.25+1e-10);count++;
 const valid=normalizeFinanceOutput({...doc,scenarioFactors:{pessimistic:{quantity:.6,growth:.6},realistic:{quantity:1,growth:1},optimistic:{quantity:1.4,growth:1.2}},growth:.03},ctx);assert.equal(valid.scenarioFactors.pessimistic.quantity,.6);assert.equal(valid.base.growth,.03);count++;
 const round=normalizeFinanceOutput(rawFinanceInputsFromReport(repaired,ctx),ctx);assert.match(round.rationale,lang==='en'?/zero growth/:/zerowy wzrost/);assert.equal(round.base.growth,0);count++;
 const missingBreakdown=normalizeFinanceOutput({...doc,unitCostBreakdown:undefined},ctx);assert.ok(missingBreakdown.base.costAudit.some(x=>x.code==='COST_BREAKDOWN_MISSING'));count++;
 for(const invalid of [{unitCost:undefined},{unitCost:'5 USD'},{initialUnits:undefined},{currency:'GBP'},{unitCost:99},{unitCostBreakdown:{purchase:4}},{streams:[{name:'Unknown service'},{name:'Other service'}]}])assert.throws(()=>normalizeFinanceOutput({...doc,...invalid},ctx));count++;
 const stream={serviceId:'SVC-001',unit:doc.unit,unitCost:'5',unitCostBreakdown:doc.unitCostBreakdown,initialUnits:'5',growth:'5%'};
 const service={id:'SVC-001',name:ctx.product.name,price:45,serviceMinutes:75};assert.equal(validateServiceEstimate(stream,service,ctx.currency).growth,'5%');count++;
 // Multiple approved services use the same numeric policy; compatibility
 // totals from a producer cannot block the real weighted inputs.
 const secondName=lang==='en'?'Clothing alteration':'Przeróbka odzieży';
 const second={name:secondName,price:80,serviceMinutes:100,source:'approved_offer'};
 const multiCtx={...ctx,product:{...ctx.product,approvedServiceCatalog:[{name:ctx.product.name,price:45,serviceMinutes:75,source:'approved_offer'},second],approvedRevenueTypes:[ctx.product.name,secondName]}};
 const multiDoc={...doc,price:'unused',unitCost:'unused',initialUnits:'unused',growth:'unused',streams:[{name:ctx.product.name,unit:doc.unit,price:999,serviceMinutes:1,unitCost:'5',unitCostBreakdown:doc.unitCostBreakdown,initialUnits:'5',growth:'5%'},{name:secondName,unit:doc.unit,price:999,serviceMinutes:1,unitCost:'10',unitCostBreakdown:{purchase:10},initialUnits:'2',growth:5}]};
 const multi=normalizeFinanceOutput(multiDoc,multiCtx);
 assert.deepEqual(multi.base.streams.map(x=>[x.price,x.serviceMinutes,x.initialUnits,x.growth]),[[45,75,5,.05],[80,100,2,0]]);
 assert.equal(multi.base.initialUnits,7);assert.equal(multi.base.cashReserve,150);assert.match(multi.rationale,lang==='en'?/zero growth/:/zerowy wzrost/);count++;
 const multiRound=normalizeFinanceOutput(rawFinanceInputsFromReport(multi,multiCtx),multiCtx);assert.match(multiRound.rationale,lang==='en'?/zero growth/:/zerowy wzrost/);assert.deepEqual(multiRound.base.streams,multi.base.streams);count++;
 // Both producer routes independently accept the two failure classes seen in Eugene.
 for(const useGemini of [true,false]){
  const result=await compareStage({stage:'finance',context:ctx,apiKey:'fixture',primaryModel:'gemini',openRouterKey:'fixture',openRouterModel:'fake',reserve:()=>true,fetchFn:async()=>{if(!useGemini)throw Error('fixture producer unavailable');return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(doc)}]}}]});},openRouterFetchFn:async()=>{if(useGemini)throw Error('fixture producer unavailable');return Response.json({choices:[{message:{content:JSON.stringify({...doc,growth:5})}}]});},judgeOverride:async()=>({winner:'A',decision:'accept',critical:false,reason:'Validated',corrections:[]})});
  assert.equal(result.report.base.price,45);assert.equal(result.report.base.cashReserve,150);assert.equal(result.review.judgeVerified,true);assert.equal(result.report.base.growth,useGemini?.05:0);count++;
 }
 results.push([report.base.price,report.base.serviceMinutes,report.base.cashReserve,report.base.unitCost,report.base.initialUnits,report.base.growth,...Object.values(report.scenarioFactors).flatMap(x=>[x.quantity,x.growth])]);
}
assert.deepEqual(results[0],results[1]);count++;
console.log('PASS '+count+' PL/EN checks and mocked producer/judge paths; equivalent arithmetic inputs, protected facts, scenario recovery and hard errors');
for(const lang of ['pl','en']){
 const {ctx,doc}=fixture(lang);const original=normalizeFinanceOutput(doc,ctx);let fresh=0,ordinary=0,judges=0;
 const result=await compareStage({stage:'finance',context:ctx,apiKey:'fixture',primaryModel:'first',secondaryModel:'second',reserve:()=>true,
  queryOverrides:{finance:{system:'stub',prompt:()=>'',normalize:v=>v,query:async c=>{
   if(c.__dlJudgeRepair?.includes('FRESH CONSERVATIVE RECOVERY')){fresh++;assert.equal(c.__dlPreviousDraft,undefined);return{report:normalizeFinanceOutput({...doc,initialUnits:'4'},ctx)};}
   if(c.__dlJudgeRepair)ordinary++;return{report:structuredClone(original)};
  }}},judgeOverride:async()=>++judges===1?{winner:'A',decision:'revise',critical:true,reason:'Demand estimate needs refinement.',corrections:[{path:'initialUnits',issue:'Use a more conservative assumption.'}]}:{winner:'A',decision:'accept',critical:false,reason:'Checked.',corrections:[]}});
 assert.equal(fresh,1);assert.equal(ordinary,1);assert.equal(judges,2);assert.equal(result.report.base.initialUnits,4);assert.equal(result.report.base.price,45);assert.equal(result.report.base.serviceMinutes,75);assert.equal(result.report.base.cashReserve,150);assert.equal(result.review.judgeVerified,true);
 console.log('PASS',lang,'finance bounded fresh recovery, actual calculator, locked facts');
}
