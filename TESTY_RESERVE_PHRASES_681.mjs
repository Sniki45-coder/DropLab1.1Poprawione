// v5.26.68.1 hotfix (Lublin): a separately stated budget and protected reserve must parse
// in the wording customers actually use, PL and EN. Genuine ambiguity still needs
// confirmation; bookings ("rezerwacja") and the verb "reserve" are not a reserve.
import assert from 'node:assert/strict';
import './financial_contract.js';
const {confirmedReserve}=globalThis.DLFinancialContract;
const parse=(value,currency='PLN')=>{try{return confirmedReserve({currency,answers:{idea_description:{value,informationStatus:'confirmed'}}})?.amount??null;}catch(e){return String(e.message).split(':')[0];}};
const reserve1000=[
 'Mam 3500 zł budżetu i 1000 zł nienaruszalnej rezerwy.', // Lublin production case
 'Budżet: 3500 zł. Nienaruszalna rezerwa: 1000 zł.',
 'Budżet całkowity 3500 zł, w tym 1000 zł rezerwy, której nie mogę ruszyć.',
 'Budżet 3500 zł, rezerwa nienaruszalna 1000 zł.',
 'Mam 3500 zł, z czego 1000 zł to nienaruszalna rezerwa.',
 'Budżet startowy 3500 zł. 1000 zł zostawiam jako żelazną rezerwę.',
 'Budżet 3500 zł; poduszka finansowa 1000 zł, której nie wydaję.',
 'Budżet 3 500 zł, rezerwa 1 000 zł.',
 'Naprawiam walizki: kółka 120 zł, rączki 240 zł. Budżet 3500 zł, nienaruszalna rezerwa 1000 zł.',
 '1000 zł rezerwy i 3500 zł budżetu.',
 'My budget is 3500 PLN and 1000 PLN is an untouchable reserve.',
 'Budget 3500 PLN, of which 1000 PLN is a protected reserve I must not spend.',
 'Budget 3500 PLN; emergency fund of 1000 PLN.',
];
for(const v of reserve1000)assert.equal(parse(v),1000,v);
assert.equal(parse('My budget is 600 USD and 150 USD is an untouchable cash reserve.','USD'),150);
for(const v of ['Nie mam rezerwy. Budżet 3500 zł, cena 120 zł.','Rezerwacja terminu kosztuje 50 zł, budżet 3500 zł.','Budżet 3500 zł, część chcę zachować jako rezerwę.','Budget 3500 PLN. I will reserve 200 PLN for ads.','Budżet 3500 zł. Rezerwuję 200 zł na reklamę.'])assert.equal(parse(v),null,v);
assert.equal(parse('Rezerwa 1000 zł lub 1500 zł, budżet 3500 zł.'),'PROTECTED_RESERVE_CONFLICT');
assert.equal(parse('3500 zł budżetu, rezerwa około 1000-1500 zł.'),'PROTECTED_RESERVE_AMBIGUOUS');
console.log('PASS reserve phrases PL/EN: separate budget and protected reserve parse; real ambiguity still requires confirmation');
