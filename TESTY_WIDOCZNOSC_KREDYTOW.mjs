import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('./portal.mjs',import.meta.url),'utf8');
const start=src.indexOf('async function refresh(){');
const end=src.indexOf("$('#recoverForm')",start);
assert(start>=0&&end>start,'Nie znaleziono funkcji refresh');
const fn=src.slice(start,end);
for(const enabled of [true,false]){
  const nodes={devCredit:{hidden:true},buyCredit:{textContent:'',disabled:false}};
  const alerts=[];
  const context={config:{localCredit:enabled,stripeEnabled:false},$:(key)=>nodes[key.slice(1)],api:async()=>{throw new Error('testowy błąd Supabase')},alert:x=>alerts.push(x)};
  vm.createContext(context);
  await vm.runInContext(`(async()=>{${fn} await refresh();})()`,context);
  assert.equal(nodes.devCredit.hidden,!enabled,'Widoczność przycisku powinna zależeć od localCredit, a nie od Supabase.');
  assert.equal(alerts.length,1,'Błąd Supabase powinien nadal zostać pokazany.');
}
console.log('PASS: przycisk kredytów testowych widoczny mimo błędu pobierania portfela, wyłączony przy localCredit=false');
