import assert from 'node:assert/strict';
import {launchContext,normalizeLaunchOutput,queryLaunchGemini} from './launch_ai.mjs';
const input={project:{answers:{idea_description:{value:'Sprzedaż holenderskich rowerów miejskich i serwis pogwarancyjny'}},questionTexts:{idea_description:'Jaki biznes chcesz stworzyć?'}},market:{region:'Hrubieszów, Polska',report:{customer:{summary:'Mieszkańcy szukający wygodnego roweru miejskiego.'}}},model:{selected:'minimal',assets:'Narzędzia do samodzielnego serwisowania',team:'Solo',sections:{operations:'Samodzielna sprzedaż i serwis'},budget:'5000 zł'},product:{approved:true,draft:{name:'Rowery miejskie z serwisem',description:'Rowery holenderskie z opcjonalnym serwisem.'}},brand:{approved:true,name:'Rowery u Tomasza'},marketing:{completed:true,plan:{channels:[{name:'Facebook'}],slots:[{day:4,channel:'Facebook',topic:'Prezentacja roweru'}],setup:['Zdjęcia rowerów']}},finance:{completed:true,plan:{base:{unit:'rowerów',price:1500,unitCost:900,initialUnits:6,startup:[['Przygotowanie',1000]],fixed:[['Czynsz',1200]]},scenarios:{realistic:{revenue:108000,operating:23000,minimumCapital:8000}},checks:['Sprawdź ceny rowerów'],assumptions:['Przybliżony popyt'],version:2}}};
const raw={phases:[
 {title:'Zbudowanie fundamentów',desc:'Rozpoznanie potrzeb sklepu i przygotowanie bezpiecznego startu operacyjnego.',goal:'Uzgodniony zakres oferty i zweryfikowane zaplecze.'},
 {title:'Testy sprzedaży i komunikacji',desc:'Test możliwości serwisowych, sprzedaży i kontaktu z klientem.',goal:'Gotowy sposób obsługi i plan promocji.'},
 {title:'Uruchomienie i obserwacja',desc:'Próbna sprzedaż oraz zbieranie opinii na bazie faktycznych zamówień.',goal:'Wnioski do usprawnienia oferty.'}],
 weeks:Array.from({length:12},(_,i)=>({week:i+1,title:'Tydzień przygotowania rowerów '+(i+1),objective:'Sprawdź proces i możliwości przygotowania rowerów miejskich.',tasks:['Porównaj potrzeby klientów i przygotuj zakres oferty.','Zweryfikuj dostępność narzędzi i serwisu przy obecnym budżecie.'],deliverable:'Lista sprawdzonych założeń i zadań do poprawy.',dependency:'Zależy od wykonania podstawowych ustaleń z poprzedniego tygodnia.'})),
 prelaunch:['Sprawdź dostępność rowerów i części serwisowych.','Zbierz rzeczywiste wyceny rowerów oraz transportu.','Potwierdź możliwość wykonania napraw samodzielnie.','Przygotuj kontakt z potencjalnymi nabywcami.'],
 checklist:Array.from({length:7},(_,i)=>({name:'Kontrola obszaru '+i,desc:'Sprawdź rzeczywiste koszty oraz dostępność potrzebnych zasobów.'})),
 resources:Array.from({length:4},(_,i)=>({name:'Zasób operacyjny '+i,desc:'Przygotuj zasób po potwierdzeniu dostępności oraz kosztów jego uzyskania.'})),
 formal:'Sprawdź we właściwych urzędach zasady prowadzenia działalności handlowej, sprzedaży konsumenckiej i ewentualnych usług serwisowych.',
 risks:['Niepewny koszt pozyskania rowerów holenderskich.','Popyt na rowery w małym mieście nie jest potwierdzony.','Dostępność części zamiennych do różnych modeli.','Koszt transportu oraz logistycznych opóźnień.'],
 startingAdvice:'Rozpocznij od sprawdzenia dostaw i kosztów rzeczywistej pierwszej partii rowerów.'};
const ctx=launchContext(input),plan=normalizeLaunchOutput(raw,ctx);
assert.equal(ctx.brand.name,'Rowery u Tomasza');
assert.equal(ctx.model.assets,'Narzędzia do samodzielnego serwisowania');
assert.equal(ctx.finance.verifiedCosts,false);
assert.equal(plan.version,2);
assert.equal(plan.mode,'gemini');
assert.equal(plan.weeks.length,12);
assert.equal(plan.weeks[11].week,12);
assert.equal(plan.phases.length,3);
assert.equal(plan.checklist.length,7);
assert.equal(plan.resources.length,4);
assert.equal(plan.allTasksUnverified,true);
assert.equal(plan.legalAdvice,false);
assert.throws(()=>launchContext({...input,finance:{completed:false,plan:null}}),/finanse/i);
assert.throws(()=>launchContext({...input,marketing:{completed:false}}),/marketing/i);
assert.throws(()=>normalizeLaunchOutput({...raw,weeks:raw.weeks.slice(1)},ctx),/weeks|lista|tygodni/i);
assert.throws(()=>normalizeLaunchOutput({...raw,weeks:raw.weeks.map((w,i)=>({...w,week:i+2}))},ctx),/Tygodnie/i);
assert.throws(()=>normalizeLaunchOutput({...raw,checklist:[]},ctx),/checklist/i);
assert.throws(()=>normalizeLaunchOutput({...raw,weeks:raw.weeks.map((w,i)=>({...w,tasks:i===1?[]:w.tasks}))},ctx),/tasks/i);
assert.throws(()=>normalizeLaunchOutput({...raw,resources:[]},ctx),/resources/i);
const gemini=await queryLaunchGemini(ctx,{apiKey:'fake',fetchFn:async()=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(raw)}]}}]}),{status:200})});
assert.equal(gemini.report.weeks.length,12);
assert.equal(gemini.mode,'gemini');
console.log('PASS 19 stage08 AI validations and query checks');
export {raw,input};
