import assert from 'node:assert/strict';
import {marketPrompt,normalizeMarketReport,auditMarketReport,marketContext} from './market_ai.mjs';
import {buildMarketQueries} from './tavily_search.mjs';

let n=0;
const check=(label,fn)=>{fn();console.log('✓',label);n++};
const base=normalizeMarketReport({
  research:{summary:'Kupujący wybierają ofertę ze względu na dostępność produktu.',signals:['Dostępność w godzinach zakupowych','Możliwość zamówień'],competition:['Piekarnie w okolicy','Punkty handlowe z pieczywem']},
  customer:{summary:'Klienci szukają wygody.',segments:[{name:'Codzienni kupujący',need:'Odbiór rano'}]},
  opportunity:{summary:'Możliwa jest mała skala na start.',directions:['Sprawdzenie zamówień na odbiór']},
  swot:{strengths:['Własny przepis podany przez właściciela'],weaknesses:['Nieustalony lokal'],opportunities:['Możliwość współpracy z punktami odbioru'],threats:['Rosnące koszty składników']},
  limitations:['Brak danych terenowych']
});
check('Kontrakt JSON pozostaje identyczny',()=>{
  assert.deepEqual(Object.keys(base),['research','customer','opportunity','swot','limitations']);
  assert.deepEqual(Object.keys(base.research),['summary','signals','competition']);
  assert.deepEqual(Object.keys(base.customer),['summary','segments']);
  assert.deepEqual(Object.keys(base.opportunity),['summary','directions']);
});
check('Brak dodatkowego podsumowania i pól',()=>{
  assert(!('conclusion' in base)); assert(!('recommendations' in base));
  assert.match(marketPrompt({scope:'unknown',region:'nieustalony',answers:[]},false),/Bez nowych sekcji/);
});
check('Silnik bez źródeł nie przyjmie pewnej statystyki rynku',()=>{
  const changed=structuredClone(base);
  changed.research.summary='Rynek ma 22% wzrostu rocznie.';
  assert.throws(()=>auditMarketReport(changed,{hasEvidence:false}),/niepotwierdzoną statystykę/);
});
check('Przy dowodach silnik nie zmienia analizy',()=>{
  const changed=structuredClone(base);changed.research.summary='Rynek ma 22% wzrostu rocznie.';
  assert.equal(auditMarketReport(changed,{hasEvidence:true}),changed);
});
check('Odrzucenie powtórzonych punktów',()=>{
  const changed=structuredClone(base); changed.research.signals=['Zakupy rano','Zakupy rano'];
  assert.throws(()=>auditMarketReport(changed),/powtórzone/);
});
check('Nieznany region nie jest zastępowany Polską',()=>{
  const queries=buildMarketQueries(marketContext({answers:{idea_industry:{value:'usługi B2B'},idea_description:{value:'SaaS'}}},'international',''));
  assert(!queries.some(q=>q.includes('Polska')));
});
check('Budżet Tavily nie wzrasta — pozostają dwa zapytania',()=>{
  assert.equal(buildMarketQueries({scope:'local',region:'Lublin',answers:[]}).length,2);
});
console.log(`PASS ${n} testów zgodności silnika v5.3`);
