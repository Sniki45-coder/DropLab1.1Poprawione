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
assert.match(index,/const english=projectLanguage\(\)==='en';[\s\S]{0,800}const englishDescription=/,'premium report text uses explicit locale');checks++;
assert.match(index,/studio_i18n\.js\?v=52624_madison/,'cache-busted localized script');checks++;
assert.match(index,/tr\('Wróć do mapy','Back to project map'\)/,'Idea summary back button localized');checks++;
console.log(`MADISON EN UI: ${checks}/${checks} checks passed`);
