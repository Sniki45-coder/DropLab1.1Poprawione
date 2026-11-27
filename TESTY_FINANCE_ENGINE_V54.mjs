import assert from 'node:assert/strict';
import {FINANCE_SYSTEM, normalizeFinanceOutput, financeContext} from './finance_ai.mjs';
let count=0;
const ok=(v,description)=>{assert.ok(v,description);count++;};
const input={
 project:{answers:{idea:{value:'Warsztat napraw rowerów, jedna osoba, ograniczony czas pracy.'}}},
 model:{budget:'30 000 PLN',assets:'Własne narzędzia',team:'1 osoba'},
 market:{region:'Lublin'},
 product:{approved:true,draft:{name:'Przegląd roweru',pricing:'Ceny wymagają weryfikacji'}},
 brand:{approved:true,name:'Warsztat'},
 marketing:{completed:true,plan:{channels:[{name:'Facebook'}],slots:[],setup:[]}}
};
const context=financeContext(input);
const raw={
 startup:[{name:'Przygotowanie warsztatu',amount:2000},{name:'Uruchomienie strony',amount:950},{name:'Rezerwa startowa',amount:1000}],
 fixed:[{name:'Koszty lokalu',amount:800},{name:'Oprogramowanie',amount:100},{name:'Reklama',amount:300}],
 price:220,unitCost:60,initialUnits:18,growth:.05,unit:'zleceń',
 assetAdvice:'Własne narzędzia są dostępne, ale ich stan i koszty eksploatacji wymagają weryfikacji.',
 rationale:'Plan bazowy zakłada jedną osobę, umiarkowaną liczbę zleceń oraz niepotwierdzone koszty lokalu i materiałów.',
 assumptions:['Brak potwierdzonych cen materiałów u dostawców.','Przychody są hipotezą bez testu popytu.','Zdolność przerobowa jednej osoby wymaga pomiaru czasu.','Wykazane koszty nie obejmują podatków.'],
 checks:['Zweryfikuj koszty najmu lokalu.','Zbierz ceny części zamiennych.','Zbadaj popyt przez testową ofertę.','Sprawdź czas obsługi typowego roweru.'],
 scenarioFactors:{pessimistic:{quantity:.7,growth:.6,description:'Ograniczony popyt i wolniejszy przyrost zleceń.'},realistic:{quantity:1,growth:1,description:'Bazowy scenariusz liczby zleceń.'},optimistic:{quantity:1.25,growth:1.15,description:'Większe zainteresowanie usługą i lepsze obłożenie.'}}
};
const attempt=(changed,match)=>{
 assert.throws(()=>normalizeFinanceOutput(changed,context),match);count++;
};
const report=normalizeFinanceOutput(raw,context);
ok(report.version===2 && report.base.initialUnits===18,'unchanged finance schema');
ok(Object.keys(report.base).sort().join(',')==='assetAdvice,fixed,growth,initialUnits,price,startup,unit,unitCost','unchanged base schema');
ok(report.base.fixed.length===3&&report.checks.length===4,'unchanged list sizes');
attempt({...raw,initialUnits:0},/initialUnits/);
attempt({...raw,fixed:[{name:'Opłata miesięczna',amount:100},{name:'opłata MIESIĘCZNA',amount:60},{name:'Reklama',amount:20}]},/Powtarzający się element/);
attempt({...raw,assumptions:[raw.assumptions[0],raw.assumptions[0],raw.assumptions[2],raw.assumptions[3]]},/Powtarzający się element/);
attempt({...raw,price:200.001,unitCost:200.00},/dodatniej marży/);
attempt({...raw,growth:.2,scenarioFactors:{...raw.scenarioFactors,optimistic:{...raw.scenarioFactors.optimistic,growth:1.5}}},/przekracza 25%/);
attempt({...raw,growth:.15,scenarioFactors:{...raw.scenarioFactors,pessimistic:{...raw.scenarioFactors.pessimistic,quantity:.95,growth:1},realistic:{...raw.scenarioFactors.realistic,growth:.85}}},/niespójne w miesiącu/);
const cents=normalizeFinanceOutput({...raw,price:220.555,unitCost:60.121,startup:[{name:'Pozycja pierwsza',amount:1.234},...raw.startup.slice(1)]},context);
ok(cents.base.price===220.56&&cents.base.unitCost===60.12&&cents.base.startup[0][1]===1.23,'monetary rounding');
ok(FINANCE_SYSTEM.includes('miesiąc') && FINANCE_SYSTEM.includes('budżet startowy'),'financial prompt includes cash constraints');
console.log(`PASS ${count} testów silnika finansowego v5.4`);
