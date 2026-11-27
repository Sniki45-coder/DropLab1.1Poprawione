import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const html=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'index.html'),'utf8');
const start=html.indexOf('function hasSavedFinalBlueprint(){');
const end=html.indexOf('function blueprintReportSource(){',start);
assert(start>=0&&end>start,'No export gate found');
const gate=html.slice(start,end);
function test({finalized,complete,launchReady}){
 const states={marketing:{plan:complete?{}:null},finance:{plan:complete?{}:null},launch:{plan:complete?{}:null}};
 const ctx={isProjectFinalized:()=>finalized,data:{deepStages:complete?{reality:{report:{}},optimization:{report:{}},guide:{report:{}}}:{}},getMarketing:()=>states.marketing,getFinance:()=>states.finance,getLaunch:()=>states.launch,isLaunchReady:()=>launchReady,stages:Array.from({length:11},()=>['']),storedStageDone:()=>complete};
 vm.runInNewContext(gate,ctx);
 return{ok:ctx.canExportBlueprint(),message:ctx.blueprintExportBlockMessage(),saved:ctx.hasSavedFinalBlueprint()};
}
assert.equal(test({finalized:true,complete:true,launchReady:false}).ok,true,'Saved final may not be blocked by stale launch fingerprint');
assert.equal(test({finalized:true,complete:false,launchReady:true}).ok,false,'Do not export missing final content');
assert.match(test({finalized:true,complete:false,launchReady:true}).message,/brakuje części danych/);
assert.equal(test({finalized:false,complete:true,launchReady:false}).ok,true,'Already saved 11-stage report remains exportable without stale validation');
assert.equal(test({finalized:false,complete:true,launchReady:true}).ok,true);
assert.match(html,/if\(!canExportBlueprint\(\)\)\{const message=blueprintExportBlockMessage\(\);/);
assert.match(html,/window\.DROP_LAB_PDF_TEST=\{open:openBlueprintReport,download:downloadBlueprintPDF,isReady:canExportBlueprint,storedFinal:hasSavedFinalBlueprint\}/);
console.log('PASS 5.8.6: finalized report is downloadable after refresh; incomplete snapshots blocked; active gate preserved');
