import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createReportHTML} from './report_print.mjs';
import {translateReportChrome} from './report_i18n.mjs';
const data=JSON.parse(readFileSync(new URL('./fixtures/demo_report.json',import.meta.url)));
// Language is project-scoped; switching display mode must not alter user-authored text or the underlying amounts.
data.meta={...data.meta,name:'My original business name',language:'en',generatedAt:'2026-12-02T00:00:00Z'};
data.idea.answers.idea_description.value='Custom founder text: green plants & gift sets, do not translate.';
const en=createReportHTML(data);
assert.ok(en.includes('<html lang="en">'));
for(const x of ['TABLE OF CONTENTS','STAGE 01 / 11','Your complete business roadmap.','Brand name','Cost structure','BETA: Financial figures below use PLN','Custom founder text: green plants &amp; gift sets, do not translate.']){
 assert.ok(en.includes(x),`Missing English report term: ${x}`);
}
assert.ok(!en.includes('SPIS TREŚCI'));
assert.ok(!en.includes('ETAP 01 / 11'));
assert.ok(en.includes('Operating result'));
const values=data.finance.plan?.base||{};
if(values.price!=null)assert.ok(en.includes(String(values.price)), 'Original monetary values must be preserved');
const pl=createReportHTML({...data,meta:{...data.meta,language:'pl'}});
assert.ok(pl.includes('<html lang="pl">'));
assert.ok(pl.includes('SPIS TREŚCI'));
assert.ok(pl.includes('ETAP 01 / 11'));
assert.equal(translateReportChrome(pl,'pl'),pl);
assert.ok(en.includes('December'));
const changed=translateReportChrome('<html lang="pl"><head><style>.x{color:red}</style></head><body><h3>Źródła i zastrzeżenia</h3><p>Customer sentence unrelated to UI</p></body></html>','en');
assert.ok(changed.includes('Sources and limitations'));
assert.ok(changed.includes('Customer sentence unrelated to UI'));
const script=readFileSync(new URL('./studio_i18n.js',import.meta.url),'utf8');
for(const x of ['STAGE 07 / FINANCIAL PLANNING / AUTOMATED','STAGE 08 / BUSINESS LAUNCH / AUTOMATED','STAGE 05 / BRAND DEVELOPMENT','translateAttributes','MutationObserver'])assert.ok(script.includes(x),x);
// Regression checks from a real A4 PDF visual/text audit.
for(const x of ['11 STAGES','The essentials.','MAIN FEASIBILITY FINDING','FIRST ACTIONS','APPENDIX','This guide combines the founder’s answers']){
 assert.ok(en.includes(x),`Missing translated report template: ${x}`);
}
assert.ok(!en.includes('Najważniejsze informacje.'));
assert.ok(!en.includes('PREMIUM EDITION · 11 ETAPÓW'));
assert.ok(en.includes('01 / IDEA') && en.includes('01 / CUSTOMER'), 'Strategy and overview labels must be translated');
const indexHTML=readFileSync(new URL('./index.html',import.meta.url),'utf8');
assert.equal((indexHTML.match(/<script defer src="\/studio_i18n\.js\?v=524"><\/script>/g)||[]).length,1,'One studio translation observer per page');
const server=readFileSync(new URL('./server.mjs',import.meta.url),'utf8');
assert.ok(server.includes("'/report_i18n.mjs'"));
assert.ok(server.includes("'/studio_i18n.js'"));
console.log('PASS v5.24 UI/EN: English report chrome, PL compatibility, user text, dates, currency disclosure, stage 2-11 translation assets, server paths');
