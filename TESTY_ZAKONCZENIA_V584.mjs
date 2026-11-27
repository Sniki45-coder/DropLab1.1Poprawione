import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const bridge=fs.readFileSync(path.join(root,'cloud_bridge.mjs'),'utf8');
const server=fs.readFileSync(path.join(root,'server.mjs'),'utf8');
assert.match(html,/id="dl-finish-projects"/);
assert.match(html,/id="dl-finish-new"/);
assert.match(html,/id="dl-finish-download"/);
assert.doesNotMatch(html,/if\(!data\.finalPdfDownloadedAt\)\s*\{/);
assert.match(bridge,/async function createNewProject\(/);
assert.match(bridge,/await request\('projects',\{method:'POST'/);
assert.match(bridge,/if\(!finalized\)throw Error/);
assert.match(server,/['"]\/snapshot_recovery\.mjs['"]/);
assert.match(bridge,/import \{shouldRecover, progressScore\} from '\.\/snapshot_recovery\.mjs'/);
console.log('PASS static: 3 final actions, no PDF gate, recovery route available');

const start=html.indexOf('async function confirmFinishedProjectSaved(status){');
const end=html.indexOf('window.DROP_LAB_FINISH_TEST=',start);
assert(start>0&&end>start,'No closing action handlers found');
const handlers=html.slice(start,end);
function harness({cloud=true,saved=true,finalized=true,createError=null}={}){
 const callbacks=new Map(),assigns=[],calls={flush:0,create:0,download:0};
 const buttons={
  '#dl-finish-new':{disabled:false,dataset:{},textContent:''},
  '#dl-finish-projects':{disabled:false,dataset:{},hidden:!cloud},
  '#dl-finish-status':{textContent:''},
  '#dl-finish-download':{disabled:false}
 };
 const bridgeObj=cloud?{
  finalized:()=>finalized,
  flush:async()=>{calls.flush++;return saved;},
  createNewProject:async title=>{calls.create++;assert.equal(title,'Nowy biznesplan');if(createError)throw Error(createError);return {id:'12345678-1234-1234-1234-123456789012'};}
 }:null;
 const ctx={
  $:selector=>buttons[selector],
  window:{DLCloud:bridgeObj},
  isProjectFinalized:()=>true,
  location:{assign:uri=>assigns.push(uri)},
  localStorage:{removeItem:()=>{}},
  storageKey:'localStorageKey',
  encodeURIComponent,
 };
 for(const sel of ['#dl-finish-new','#dl-finish-projects']){
  buttons[sel].addEventListener=(type,fn)=>{assert.equal(type,'click');callbacks.set(sel,fn);};
 }
 vm.runInNewContext(handlers,ctx,{filename:'index.html:finish-handler'});
 return{buttons,assigns,calls,async click(selector){await callbacks.get(selector)();}};
}
{
 const h=harness();await h.click('#dl-finish-projects');
 assert.deepEqual(h.assigns,['/']);assert.equal(h.calls.flush,1);assert.equal(h.calls.create,0);
 console.log('PASS cloud: My projects returns without buying a credit or downloading PDF');
}
{
 const h=harness();await h.click('#dl-finish-new');
 assert.deepEqual(h.assigns,['/studio?project=12345678-1234-1234-1234-123456789012']);
 assert.equal(h.calls.create,1);assert.equal(h.calls.flush,1);assert.equal(h.calls.download,0);
 console.log('PASS cloud: New project creates an actual 1-credit project without PDF');
}
{
 const h=harness({saved:false});await h.click('#dl-finish-new');
 assert.deepEqual(h.assigns,[]);assert.equal(h.calls.create,0);
 assert.match(h.buttons['#dl-finish-status'].textContent,/Supabase/);
 console.log('PASS cloud: failed save blocks navigation and credit spending');
}
{
 const h=harness({finalized:false});await h.click('#dl-finish-projects');
 assert.deepEqual(h.assigns,[]);
 assert.match(h.buttons['#dl-finish-status'].textContent,/Supabase/);
 console.log('PASS cloud: unfinished finalization blocks leaving');
}
{
 const h=harness({createError:'Brak kredytów.'});await h.click('#dl-finish-new');
 assert.deepEqual(h.assigns,[]);assert.equal(h.calls.create,1);
 assert.match(h.buttons['#dl-finish-status'].textContent,/Brak kredytów/);
 assert.equal(h.buttons['#dl-finish-new'].disabled,false);
 console.log('PASS cloud: out-of-credits keeps the previous project open');
}
{
 const h=harness({cloud:false});await h.click('#dl-finish-new');
 assert.deepEqual(h.assigns,[]);
 assert.equal(h.buttons['#dl-finish-new'].dataset.confirmReset,'yes');
 await h.click('#dl-finish-new');assert.deepEqual(h.assigns,['/']);
 console.log('PASS local: one warning + second click, no forced PDF download');
}
console.log('ALL v5.8.4 finish action tests passed');
