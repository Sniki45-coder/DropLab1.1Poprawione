import assert from 'node:assert/strict';
import {createReportHTML} from './report_print.mjs';
import {generateDirectPDF} from './report_pdf.mjs';

const kinds=['reality','optimization','guide'];
const reality={headline:'Audyt',summary:'Działania do wykonania',findings:[],nextSteps:['Sprawdzić założenia']};
const optimization={headline:'Optymalizacja',summary:'Priorytety',levers:[],profitability:'Do weryfikacji',constraints:[]};
const guide={headline:'Instrukcja',summary:'Działania',steps:[],firstAction:'Pierwszy krok',checkpoints:[]};
const reports={reality,optimization,guide};
const expectedPDF=(pdf)=>assert.ok(pdf.length>1000&&pdf.subarray(0,5).toString()==='%PDF-'&&pdf.subarray(-1024).toString().includes('%%EOF'));
for(const count of [0,1,2,3]){
 const source={meta:{name:'TEST PDF — 11 etapów',region:'Polska',generatedAt:new Date().toISOString()},deepStages:Object.fromEntries(kinds.slice(0,count).map(k=>[k,{report:reports[k]}]))};
 const html=createReportHTML(source);
 const chapters=[...html.matchAll(/<section class="chapter" id="chapter-([0-9A]+)">/g)].map(m=>m[1]);
 assert.equal(chapters.length,9+count);
 assert.deepEqual(chapters.slice(0,8),['1','2','3','4','5','6','7','8']);
 assert.equal(chapters.at(-1),'A');
 const pdf=await generateDirectPDF(source);
 expectedPDF(pdf);
 console.log(`PASS: ${8+count} etapów / ${9+count} rozdziałów / ${(pdf.length/1024).toFixed(1)} KiB PDF`);
}
