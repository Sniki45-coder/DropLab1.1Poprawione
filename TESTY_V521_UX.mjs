import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('./portal.html',import.meta.url),'utf8');
const portal=fs.readFileSync(new URL('./portal.mjs',import.meta.url),'utf8');
const studio=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('./platform.css',import.meta.url),'utf8');
const cloud=fs.readFileSync(new URL('./cloud_bridge.mjs',import.meta.url),'utf8');
const server=fs.readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
for(const id of ['createDialog','createProjectForm','newProjectName','createProjectError','confirmCreate','cancelCreate','closeCreate'])
 assert.match(html,new RegExp(`id="${id}"`),`missing modal element: ${id}`);
assert.match(html,/id="newProjectName"[^>]+maxlength="110"[^>]+required/);
assert.match(css,/\.create-shade\{position:fixed/);
assert.doesNotMatch(portal,/\bprompt\(t\('Nazwa nowego projektu/);
assert.match(portal,/\$\('#createProject'\)\.addEventListener\('click',openCreateDialog\)/);
assert.match(portal,/createDialog\.addEventListener\('keydown'/);
assert.match(portal,/if\(e\.key==='Escape'\)/);
assert.match(portal,/const title=\$\('#newProjectName'\)\.value\.trim\(\)/);
assert.match(portal,/if\(!title\)/);
assert.match(portal,/if\(createBusy\)return/);
assert.match(portal,/JSON\.stringify\(\{title(?:,language)?\}\)/);
assert.match(portal,/url\.searchParams\.get\('new'\)!=='1'/);
assert.match(studio,/location\.assign\('\/\?view=profile&new=1'\)/);
assert.match(studio,/window\.location\.assign\(prepared\.downloadUrl\)/);
assert.doesNotMatch(studio,/download\.click\(\);download\.remove\(\)/);
assert.match(studio,/link\.href=prepared\.downloadUrl/);
assert.match(server,/Content-Disposition':'attachment/);
assert.match(cloud,/title:project\.title/);
assert.match(studio,/window\.DLCloud\?\.title\|\|getAnswer\('idea_industry'\)/);
// Run the actual PDF handler against a prepared ticket response. Verify that
// the button immediately initiates normal download navigation, with a manual link.
const start=studio.indexOf('async function downloadBlueprintPDF('),end=studio.indexOf('async function openBlueprintReport()',start);
assert.ok(start>0&&end>start,'PDF handler missing');
const button={id:'dl-finish-download',disabled:false,textContent:''};
const classes=new Set();
const status={textContent:'',children:[],classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},replaceChildren(...args){this.children=args;}};
const ticket='/api/report/download/'+'Z'.repeat(43),navigations=[];
const ctx={
 reportPrintBusy:false,
 $:selector=>selector==='#bl-final-pdf'?button:status,
 canExportBlueprint:()=>true,
 blueprintExportBlockMessage:()=>'',
 blueprintReportSource:()=>({meta:{}}),
 fetch:async()=>({ok:true,json:async()=>({downloadUrl:ticket,bytes:102400})}),
 document:{createElement:()=>({href:'',download:'',textContent:'',style:{cssText:''}}),createTextNode:txt=>({textContent:txt})},
 window:{location:{assign:url=>navigations.push(url)}},
 trace:()=>{},notify:()=>{},console
};
vm.runInNewContext(studio.slice(start,end),ctx,{filename:'index.html:pdf-download'});
const ok=await vm.runInNewContext('downloadBlueprintPDF(__button,__status)',{...ctx,__button:button,__status:status});
assert.equal(ok,true);
assert.deepEqual(navigations,[ticket]);
assert.equal(status.children[1].href,ticket);
assert.equal(button.disabled,false);
assert.equal(classes.has('is-error'),false);
console.log('PASS v5.21 UX: modal, PL/EN text, submit validation, cancel, credit safety, named studio, finish flow, PDF attachment navigation, manual fallback');
