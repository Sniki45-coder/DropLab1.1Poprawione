import assert from 'node:assert/strict';
import {getContext,validateResult,makePrompt,buildIdeaBrief,MIN_QUESTIONS,EXTRA_BATCH} from './quality.mjs';
let tests=0;
function test(name,fn){fn();tests++;console.log('✓',name)}
const base=()=>({questions:[
 {id:'idea_business_type',prompt:'Jaki typ działalności chcesz stworzyć?',status:'answered'},
 {id:'idea_industry',prompt:'W jakiej branży lub niszy chcesz działać?',status:'answered'},
 {id:'idea_maturity',prompt:'Na jakim etapie jest obecnie Twój pomysł?',status:'answered'},
 {id:'idea_description',prompt:'Opisz własnymi słowami, co chcesz stworzyć?',status:'answered'},
],answers:{
 idea_business_type:{value:'Internetowa',informationStatus:'confirmed'},
 idea_industry:{value:'Narzędzia edukacyjne',informationStatus:'confirmed'},
 idea_maturity:{value:'Mam tylko ogólny pomysł',informationStatus:'confirmed'},
 idea_description:{value:'Platforma z kursami dla maturzystów',informationStatus:'confirmed'},
},aiTargetCount:20});
test('Umowa danych 20 pytań i seria +5 niezmieniona',()=>{
 let c=getContext(base());assert.equal(MIN_QUESTIONS,20);assert.equal(EXTRA_BATCH,5);
 assert.equal(c.asked,4);assert.equal(c.remaining,16);
 assert.equal(getContext({...base(),aiTargetCount:25}).remaining,21);
});
test('Wewnętrzny brief zawiera tylko fakty od użytkownika',()=>{
 const c=getContext(base());assert.equal(c.internalBrief.known['branża'].value,'Narzędzia edukacyjne');
 assert.ok(!c.internalBrief.known['budżet na start']);
 assert.deepEqual(c.internalBrief.possibleConflicts,[]);
 assert.equal('internalBrief' in base(),false);
});
test('Odpowiedź oznaczona do ustalenia nie jest potwierdzonym faktem',()=>{
 const p=base();p.questions.push({id:'starting_budget',prompt:'Jaki budżet możesz przeznaczyć na start?',status:'answered'});
 p.answers.starting_budget={value:'Do ustalenia',informationStatus:'to_be_determined'};
 const c=getContext(p);assert.ok(c.internalBrief.unknown.includes('starting_budget'));
 assert.equal(c.internalBrief.known['budżet na start'],undefined);
});
test('Odpowiedź wymagająca ponownego potwierdzenia nie jest uznawana za ustaloną',()=>{
 const p=base();p.questions.push({id:'team_plan',prompt:'Kto będzie realizować projekt na starcie?',status:'needs_review'});
 p.answers.team_plan={value:'Z zespołem',informationStatus:'confirmed'};
 const c=getContext(p);assert.ok(c.internalBrief.needsReview.includes('team_plan'));
 assert.equal(c.internalBrief.known.realizacja,undefined);
});
test('Wyraźny konflikt online vs tylko stacjonarnie',()=>{
 const p=base();p.answers.idea_description.value='Prowadzę sprzedaż tylko stacjonarnie w lokalu';
 const c=getContext(p);assert.equal(c.internalBrief.possibleConflicts[0].topic,'model działalności');
 assert.deepEqual(c.internalBrief.possibleConflicts[0].answerIds,['idea_business_type','idea_description']);
});
test('Model mieszany nie jest fałszywie oznaczany jako konflikt',()=>{
 const p=base();p.answers.idea_business_type.value='Połączenie obu';
 p.answers.idea_description.value='Sprzedajemy online oraz na miejscu';
 assert.equal(getContext(p).internalBrief.possibleConflicts.length,0);
});
test('Budżet sprzeczny z deklarowanym minimalnym kosztem startu',()=>{
 const p=base();p.questions.push({id:'starting_budget',prompt:'Jaki budżet możesz przeznaczyć na start?',status:'answered'});
 p.answers.starting_budget={value:'1000–5000 zł',informationStatus:'confirmed'};
 p.answers.idea_description.value='Platforma z kursami. Potrzebuję 15 000 zł na start.';
 const c=getContext(p);assert.equal(c.internalBrief.possibleConflicts.length,1);
 assert.equal(c.internalBrief.possibleConflicts[0].topic,'budżet na start');
});
test('Nie wymyślamy kosztu i nie traktujemy ceny sprzedaży jako kosztu startu',()=>{
 const p=base();p.questions.push({id:'starting_budget',prompt:'Jaki budżet możesz przeznaczyć na start?',status:'answered'});
 p.answers.starting_budget={value:'0–1000 zł',informationStatus:'confirmed'};
 p.answers.idea_description.value='Kurs za 15000 zł, dużo filmów, może będę potrzebować sprzętu.';
 assert.deepEqual(getContext(p).internalBrief.possibleConflicts,[]);
});
test('Prompt korzysta z briefu i oznaczenia niepewności bez zmiany schematu odpowiedzi',()=>{
 const c=getContext(base());const p=JSON.parse(makePrompt(c));
 assert.ok(p.internal_brief);assert.ok(p.customer_answer_states);assert.ok(p.customer_answers);
 assert.equal(p.purpose,'generate_adaptive_business_questions');
 assert.equal(p.required.includes('1–3'),true);
});
test('Nie powtarzamy pytania o kwotę budżetu przy innym sformułowaniu',()=>{
 const p=base();p.questions.push({id:'starting_budget',prompt:'Jaki budżet możesz przeznaczyć na start?',status:'answered'});
 p.answers.starting_budget={value:'1000–5000 zł',informationStatus:'confirmed'};
 const c=getContext(p);
 assert.throws(()=>validateResult({done:false,questions:[{id:'p',prompt:'Ile środków finansowych możesz przeznaczyć na start?'}]},c),/zbyt podobne/);
});
test('Pytanie o pochodzenie pieniędzy pozostaje dopuszczalne',()=>{
 const p=base();p.questions.push({id:'starting_budget',prompt:'Jaki budżet możesz przeznaczyć na start?',status:'answered'});
 p.answers.starting_budget={value:'1000–5000 zł',informationStatus:'confirmed'};
 const c=getContext(p);
 const res=validateResult({done:false,questions:[{id:'source',prompt:'Czy środki na rozpoczęcie pochodzą z oszczędności czy z pożyczki?'}]},c);
 assert.equal(res.questions.length,1);
});
test('Nowe pola techniczne nie trafiają do odpowiedzi JSON API',()=>{
 const c=getContext(base());const res=validateResult({done:false,questions:[{id:'new',prompt:'Jak klienci mają otrzymać dostęp do kursu?'}],understandingScore:72},c);
 assert.deepEqual(Object.keys(res),['questions','done','understandingScore','explanation']);
 assert.ok(!('internalBrief' in res));
});
console.log(`PASS ${tests} testów silnika IDEA 01 v5.6`);
// Dodatkowe przypadki regresji (bez zmiany funkcji i pól UI).
{
 const p=base();p.questions.push({id:'starting_budget',prompt:'Jaki budżet możesz przeznaczyć na start?',status:'answered'});
 p.answers.starting_budget={value:'0–1000 zł',informationStatus:'confirmed'};
 p.answers.idea_description={value:'Potrzebuję 20000 zł na start.',informationStatus:'to_be_determined'};
 assert.equal(getContext(p).internalBrief.possibleConflicts.length,0);
 console.log('✓ Niepotwierdzony opis nie jest uznawany za pewną sprzeczność');
}
{
 const p=base();p.answers.idea_description.value='Prowadzę platformę online. '.repeat(240);
 const c=getContext(p);
 assert.equal(c.answers.idea_description.length,4000);
 assert.ok(c.internalBrief.known['opis pomysłu'].value.length<=300);
 console.log('✓ Brief ogranicza zbędne powielanie długich odpowiedzi');
}
