import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('./studio_i18n.js',import.meta.url),'utf8');
const index=readFileSync(new URL('./index.html',import.meta.url),'utf8');
let checks=0;
function browserCheck(lang,content,protectedValue=false){
 const nodes=content.map(v=>({nodeValue:v,parentElement:{closest:()=>protectedValue?{}:null}}));
 let position=0;
 const body={querySelectorAll:()=>[],getAttribute:()=>null,setAttribute:()=>{},closest:()=>null};
 const document={documentElement:{lang},body,createTreeWalker:()=>({nextNode:()=>nodes[position++]||null})};
 const MutationObserver=class{observe(){}};
 vm.runInNewContext(source,{document,NodeFilter:{SHOW_TEXT:4},MutationObserver,requestAnimationFrame:cb=>cb()},{timeout:2000});
 return nodes.map(n=>n.nodeValue);
}
const sample=[
 ['Twój rynek — analiza DROP LAB','Your market — DROP LAB analysis'],
 ['AI przygotowuje nowe pytania…','AI is preparing new questions…'],
 ['Generowanie zostało przerwane.','Generation was interrupted.'],
 ['Zapisano 20 pytań.','20 questions saved.'],
 ['Minimalny','Minimal'],
 ['Standardowy','Standard'],
 ['Ambitny','Ambitious'],
 ['✦ Wygeneruj propozycję oferty','✦ Generate offer proposal'],
 ['Co zachowujemy z pomysłu?','What are we preserving from your idea?'],
 ['Wszystko z tego etapu znajdzie się w Twoim pełnym biznesplanie.','Everything from this stage will be included in your complete business plan.'],
 ['Zapisano w chmurze','Saved to cloud'],
 ['MIEJSCOWOŚĆ / REGION (WYMAGANE)','CITY / REGION (REQUIRED)'],
 ['✦ Rozpocznij analizę ↗','✦ Start market analysis ↗'],
];
let translated=browserCheck('en',sample.map(([pl])=>pl));
for(let i=0;i<sample.length;i++){assert.equal(translated[i],sample[i][1],`EN: ${sample[i][0]}`);checks++;}
translated=browserCheck('pl',sample.map(([pl])=>pl));
for(let i=0;i<sample.length;i++){assert.equal(translated[i],sample[i][0],`PL unchanged: ${sample[i][0]}`);checks++;}
translated=browserCheck('en',['AI przygotowuje nowe pytania…','Twój rynek — analiza DROP LAB'],true);
assert.equal(translated[0],'AI przygotowuje nowe pytania…');checks++;
assert.equal(translated[1],'Twój rynek — analiza DROP LAB');checks++;
// Render must verify the *behaviour* of the premium notice, not its formatting
// or proximity of two declarations in a half-megabyte HTML file.
const cardSource = index.match(/function reportInclusionCard\(stageNumber,\s*description\)\s*\{[\s\S]*?\n\}(?=\s*\nfunction showSummary)/)?.[0];
assert.ok(cardSource, 'reportInclusionCard missing from index.html; upload a matching release');
function renderReportNotice(lang, stage=2) {
  const context = {
    projectLanguage:()=>lang,
    stages:Array.from({length:11}, (_,i)=>[i===1?'MARKET INTELLIGENCE':'IDEA DISCOVERY']),
    escapeHtml:value=>String(value),
    tr:(pl,en)=>lang==='en'?en:pl,
  };
  return vm.runInNewContext(cardSource+'\nreportInclusionCard('+stage+', "Polski opis testowy")',context,{timeout:2000});
}
const noticeEn=renderReportNotice('en');
assert.match(noticeEn,/Contents of the final DROP LAB report/, 'EN accessibility label');
assert.match(noticeEn,/Market findings, customer profiles/, 'EN stage description');
assert.match(noticeEn,/Everything from this stage will be included/, 'EN notice headline');
assert.doesNotMatch(noticeEn,/Polski opis testowy/, 'English notice must not reuse Polish text');checks++;
const noticePl=renderReportNotice('pl');
assert.match(noticePl,/Zawartość końcowego raportu DROP LAB/, 'PL accessibility label');
assert.match(noticePl,/Polski opis testowy/, 'PL description unchanged');checks++;
assert.match(index,/<script\s+defer\s+src=["']\/?studio_i18n\.js\?v=[^"']+["']/, 'localized script loaded with version parameter');checks++;
assert.match(index,/tr\('Wróć do mapy','Back to project map'\)/,'Idea summary back button localized');checks++;
console.log(`MADISON EN UI: ${checks}/${checks} checks passed`);
