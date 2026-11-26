import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const checks=[
 ['Okno końcowe',()=>assert.match(html,/id="dl-finish-overlay"[^>]*role="dialog"|id="dl-finish-overlay"[^>]*aria-modal="true"/)],
 ['Komunikat końcowy',()=>assert.match(html,/Twój raport jest gotowy\./)],
 ['Dwa przyciski',()=>{assert.match(html,/id="dl-finish-download"/);assert.match(html,/id="dl-finish-new"/)}],
 ['Brak fałszywej obietnicy archiwum',()=>assert.match(html,/Zakładkę „Moje projekty” i dostęp do raportów na różnych urządzeniach dodamy/)],
 ['Zapis flagi finalizacji',()=>assert.match(html,/data\.finalizedAt=new Date\(\)\.toISOString\(\)/)],
 ['Auto finalizacja po etapie 11',()=>assert.match(html,/if\(isDeepReady\(\)\)\{\$\('#dl-auto-current'\)[^}]*finalizeReport\(\)/)],
 ['Blokada powrotu do etapów',()=>assert.match(html,/function enterStage\(index\)\{if\(isProjectFinalized\(\)\)/)],
 ['Blokada po odświeżeniu',()=>assert.match(html,/if\(isProjectFinalized\(\)\)\{showFinishDialog\(\);return;\}if\(data\.stageApproved/)],
 ['Zabezpieczenie nowego projektu',()=>{assert.match(html,/if\(!data\.finalPdfDownloadedAt\)/);assert.match(html,/if\(!confirm\('Utworzyć nowy projekt/)}],
 ['Nie przenosi starego znacznika PDF',()=>assert.match(html,/delete data\.finalPdfDownloadedAt/)],
 ['Brak kontrolek JSON',()=>{for(const id of ['import-btn','import-file','export-btn','market-export','model-export','product-export','brand-export','ms-export','fp-export','launch-export','bl-final-export'])assert.doesNotMatch(html,new RegExp(`id="${id}"`))}],
 ['Brak integracji z chmurą udawanej w UI',()=>assert.doesNotMatch(html,/id="dl-projects-overlay"/)]
];
for(const [name,fn] of checks){fn(); console.log('PASS',name)}
console.log(`PASS ${checks.length} testów statycznych nowego zakończenia`);
