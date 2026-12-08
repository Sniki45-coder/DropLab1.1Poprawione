/** Direct PDF export for the local DROP LAB server.
 * Converts the already-approved, saved project to HTML, then uses a LOCAL
 * Chromium-family browser (Windows Edge, Chrome or Chromium) in headless mode.
 * No internet service, npm install, or API key is required.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createReportHTML} from './report_print.mjs';
import {chapterPageNumbers} from './pdf_toc.mjs';

const scenePattern=/\/generated\/([a-f0-9]{40})\/([a-z]{2,20})\.jpg/g;
const MAX_PDF_SIZE=30*1024*1024;

export async function findPdfBrowser({platform=process.platform,env=process.env}={}){
 const candidates=[];
 if(env.DROP_LAB_PDF_BROWSER)candidates.push(env.DROP_LAB_PDF_BROWSER);
 // Render: browser installed at build time inside the deployable project directory.
 // Do not assume a system-wide /usr/bin/chromium exists on a Node web service.
 if(platform==='linux'){
  const cache=path.join(path.dirname(fileURLToPath(import.meta.url)),'browser_cache','chrome-headless-shell');
  const builds=await fs.readdir(cache,{withFileTypes:true}).catch(()=>[]);
  for(const build of builds.filter(entry=>entry.isDirectory()).sort((a,b)=>b.name.localeCompare(a.name))){
   candidates.push(path.join(cache,build.name,'chrome-headless-shell-linux64','chrome-headless-shell'));
  }
 }
 if(platform==='win32'){
  for(const base of [env['PROGRAMFILES(X86)'],env['ProgramFiles(x86)'],env.ProgramFiles,env.LOCALAPPDATA].filter(Boolean)){
   for(const relative of ['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe','Chromium/Application/chrome.exe'])candidates.push(path.join(base,relative));
  }
 }else if(platform==='darwin'){
  candidates.push('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium');
 }else{
  candidates.push('/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome','/usr/bin/microsoft-edge','/opt/google/chrome/chrome');
 }
 for(const c of candidates){try{await fs.access(c);return c;}catch{}}
 // The executable may also be available on PATH (macOS/Linux portable builds).
 for(const name of platform==='win32'?['msedge.exe','chrome.exe']:['chromium','google-chrome','microsoft-edge']){
  for(const p of (env.PATH||'').split(path.delimiter).filter(Boolean)){
   const candidate=path.join(p,name);try{await fs.access(candidate);return candidate;}catch{}
  }
 }
 throw Error('Nie znaleziono przeglądarki do eksportu PDF. Na Windows 10/11 potrzebny jest Microsoft Edge lub Google Chrome.');
}

async function embedLocalImages(html,{imageCacheRoot}){
 const originals=[...new Set([...html.matchAll(scenePattern)].map(m=>m[0]))];
 for(const url of originals){
  const m=url.match(/^\/generated\/([a-f0-9]{40})\/([a-z]{2,20})\.jpg$/);
  if(!m)continue;
  try{
   const b=await fs.readFile(path.join(imageCacheRoot,m[1],m[2]+'.jpg'));
   if(b.length<=6_000_000)html=html.split(`src="${url}"`).join(`src="data:image/jpeg;base64,${b.toString('base64')}"`);
  }catch{/* Missing optional visualization: keep the image reference as unresolved. */}
 }
 return html;
}

function delay(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
function withTimeout(promise,ms,description){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(description)),ms);})]).finally(()=>clearTimeout(timer));
}
function createCDP(ws){
 let nextId=0;const pending=new Map(),events=new Map();
 ws.addEventListener('message',ev=>{
  let message;try{message=JSON.parse(ev.data);}catch{return;}
  if(message.id){const p=pending.get(message.id);if(!p)return;pending.delete(message.id);message.error?p.reject(Error(message.error.message||'Błąd renderowania PDF.')):p.resolve(message.result||{});}
  else if(message.method){const callbacks=events.get(message.method)||[];events.delete(message.method);callbacks.forEach(fn=>fn(message.params||{}));}
 });
 function call(method,params={}){return new Promise((resolve,reject)=>{const id=++nextId;pending.set(id,{resolve,reject});try{ws.send(JSON.stringify({id,method,params}));}catch(e){pending.delete(id);reject(e);}});}
 function event(name){return new Promise(resolve=>{events.set(name,[...(events.get(name)||[]),resolve]);});}
 return {call,event};
}
async function renderCDPPdf(executable,{html,profileDir,expectedChapters,timeoutMs=45000}){
 if(typeof WebSocket!=='function')throw Error('Ta wersja Node.js nie obsługuje silnika PDF. Zainstaluj Node.js 22 lub nowszy.');
 const args=['--headless=new','--disable-gpu','--disable-dev-shm-usage','--disable-extensions','--disable-background-networking',
  '--no-first-run','--no-default-browser-check',`--user-data-dir=${profileDir}`,'--remote-debugging-port=0','about:blank'];
 if(process.platform!=='win32'&&typeof process.getuid==='function'&&process.getuid()===0)args.unshift('--no-sandbox');
 const proc=spawn(executable,args,{windowsHide:true,stdio:'ignore'});
 let closed=false,launchError=null;
 proc.on('error',e=>{launchError=e;});
 proc.on('close',()=>{closed=true;});
 let ws=null;
 try{
  const start=Date.now();let port=0;
  while(Date.now()-start<Math.min(timeoutMs,12000)){
   if(launchError)throw launchError;
   if(closed)throw Error('Nie udało się uruchomić Microsoft Edge / Chrome w trybie PDF.');
   try{const t=await fs.readFile(path.join(profileDir,'DevToolsActivePort'),'utf8');port=Number(t.split(/\r?\n/)[0]);if(port>0)break;}catch{}
   await delay(120);
  }
  if(!port)throw Error('Przeglądarka nie uruchomiła silnika eksportu PDF.');
  let pages=[];
  for(let i=0;i<30;i++){
   try{pages=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();if(pages.some(x=>x.type==='page'&&x.webSocketDebuggerUrl))break;}catch{}
   await delay(100);
  }
  const target=pages.find(x=>x.type==='page'&&x.webSocketDebuggerUrl);
  if(!target)throw Error('Nie odnaleziono karty do przygotowania PDF.');
  ws=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{const tm=setTimeout(()=>reject(Error('Przekroczono czas połączenia z silnikiem PDF.')),8000);ws.addEventListener('open',()=>{clearTimeout(tm);resolve();},{once:true});ws.addEventListener('error',()=>{clearTimeout(tm);reject(Error('Błąd połączenia z silnikiem PDF.'));},{once:true});});
  const cdp=createCDP(ws);
  await cdp.call('Page.enable');
  // Avoid file:// navigation: some browsers replace local files with an access-denied page.
  const frame=await cdp.call('Page.getFrameTree');
  const frameId=frame.frameTree?.frame?.id;
  if(!frameId)throw Error('Nie można przygotować pustej karty PDF.');
  await cdp.call('Page.setDocumentContent',{frameId,html});
  // Wait for embedded brand logo and generated images if present.
  for(let i=0;i<25;i++){
   const check=await cdp.call('Runtime.evaluate',{expression:'document.readyState === "complete" && Array.from(document.images).every(i => i.complete)',returnByValue:true});
   if(check.result?.value)break;
   await delay(120);
  }
  // 8 base stages + 0–3 saved AI audit stages + annex.
  // Previous code required exactly 9 chapters, rejecting completed 11-stage projects (12 chapters).
  const checkExpression=`(() => {
    const expected=${JSON.stringify(expectedChapters)};
    const found=Array.from(document.querySelectorAll('main.paper > section.chapter'), el=>el.id);
    const ok=Boolean(document.querySelector('main.paper > section.cover')) &&
      Boolean(document.querySelector('main.paper > section.toc')) &&
      document.body.innerText.includes('BUSINESS LAUNCH') &&
      expected.length===found.length && expected.every((id,index)=>id===found[index]);
    return {ok,expected:expected.length,found:found.length};
  })()`;
  const verified=await cdp.call('Runtime.evaluate',{expression:checkExpression,returnByValue:true});
  const verification=verified.result?.value;
  if(!verification?.ok)throw Error(`Niekompletny raport: oczekiwano ${verification?.expected??expectedChapters.length} rozdziałów, znaleziono ${verification?.found??'?'}. PDF nie został pobrany.`);
  // Measure tall cards in print media so they can break at their fields rather than clip.
  await cdp.call('Emulation.setEmulatedMedia',{media:'print'});
  await cdp.call('Runtime.evaluate',{expression:`(() => {
    const pageBodyPx = 820; // Conservative usable A4 content height at 96 CSS px/in.
    document.querySelectorAll('.twocol,.quad').forEach(el=>{
      if(el.getBoundingClientRect().height>pageBodyPx*.55||Array.from(el.children).some(c=>c.getBoundingClientRect().height>pageBodyPx*.5))el.classList.add('pdf-oversized-grid');
    });
    document.querySelectorAll('.content-card,.week,.field,.quad>.panel,.twocol>.panel,.chapter-insight,.scenario-visual,.breakeven').forEach(el => {
      if(el.getBoundingClientRect().height > pageBodyPx) el.classList.add('pdf-oversized');
    });
  })()`,returnByValue:true});
  const response=await withTimeout(cdp.call('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,generateTaggedPDF:true,generateDocumentOutline:true,transferMode:'ReturnAsBase64'}),timeoutMs,'Przekroczono czas tworzenia PDF.');
  if(!response.data)throw Error('Silnik przeglądarki nie zwrócił danych PDF.');
  return Buffer.from(response.data,'base64');
 }finally{
  try{ws?.close();}catch{}
  try{proc.kill();proc.unref();}catch{}
 }
}

export async function generateDirectPDF(source,{imageCacheRoot,browserExecutable}={}){
 if(!source||typeof source!=='object'||Array.isArray(source))throw Error('Brak poprawnych danych projektu.');
 const executable=browserExecutable||await findPdfBrowser();
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'droplab-pdf-'));
 const profileDir=path.join(folder,'browser-profile');
 try{
  const makeHtml=async pages=>embedLocalImages(createReportHTML(source,{tocPageNumbers:pages}),{imageCacheRoot});
  const html=await makeHtml({});
  if(Buffer.byteLength(html,'utf8')>19_000_000)throw Error('Raport jest zbyt duży do automatycznego eksportu.');
  const deep=source.deepStages||{};
  const expectedChapters=[
   ...Array.from({length:8},(_,index)=>`chapter-${index+1}`),
   ...(deep.reality?.report?['chapter-9']:[]),
   ...(deep.optimization?.report?['chapter-10']:[]),
   ...(deep.guide?.report?['chapter-11']:[]),
   'chapter-A'
  ];
  // Render once to find real page numbers from Chrome's named destinations;
  // render again with the correct TOC. No guessing or static page mapping.
  let pdf=await renderCDPPdf(executable,{html,profileDir:profileDir+'-first',expectedChapters});
  let found=chapterPageNumbers(pdf).chapters;
  if(expectedChapters.some(id=>!found[id]))throw Error('Nie udało się ustalić numerów stron spisu treści.');
  for(let pass=0;pass<2;pass++){
   const nextHTML=await makeHtml(found);
   const nextPDF=await renderCDPPdf(executable,{html:nextHTML,profileDir:profileDir+'-pass'+pass,expectedChapters});
   const nextFound=chapterPageNumbers(nextPDF).chapters;
   pdf=nextPDF;
   if(expectedChapters.every(id=>found[id]===nextFound[id]))break;
   if(pass===1)throw Error('Numeracja stron spisu treści zmienia się między wydrukami.');
   found=nextFound;
  }
  if(pdf.length<1000||pdf.length>MAX_PDF_SIZE||pdf.subarray(0,5).toString('latin1')!=='%PDF-'||
     !pdf.subarray(Math.max(0,pdf.length-1024)).toString('latin1').includes('%%EOF')){
    throw Error('Wygenerowany plik nie jest poprawnym dokumentem PDF.');
  }
  return pdf;
 }finally{await fs.rm(folder,{recursive:true,force:true}).catch(()=>{});}
}
