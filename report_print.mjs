import {additionalCostChecks} from './financial_cost_audit.mjs';
import {filterRelevantResearchSources,filterMarketClaimReferences} from './research_relevance.mjs';
import {declaredResourceStatements,launchReadinessChecklist} from './resource_readiness.mjs';
import './financial_contract.js';
import {costLedger,financeTotalsLabels,newSpendingLimit} from './final_funding_facts.mjs';
import {translateReportChrome} from './report_i18n.mjs';
import {auditReliability} from './report_reliability.mjs';
import {auditScenarioCapacity} from './final_quality.mjs';
import {assertCurrencyMatchesBudget,budgetForSnapshot,selectedBudget,formatProjectMoney} from './currency_policy.mjs';
/** DROP LAB / Complete Business Blueprint - offline A4 printable report.
 * No AI calls, paid dependencies or external assets. The source project stays local.
 * All user/AI text is escaped before entering HTML.
 */
const clean=v=>String(v??'').trim();
// Humanize only known internal identifiers in report prose; do not strip source links.
const humanizeTechnical=v=>String(v??'')
 .replace(/\bcapacityPerMonth\b/g,currentReportLocale==='en-GB'?'monthly capacity':'miesięczna przepustowość')
 .replace(/\bserviceMinutes\b/g,currentReportLocale==='en-GB'?'service time (minutes)':'czas obsługi (minuty)')
 .replace(/\bunitCost\b/g,currentReportLocale==='en-GB'?'cost per unit':'koszt na jednostkę')
 .replace(/\bfinance\.price\b/g,currentReportLocale.startsWith('en')?'selling price':'cena sprzedaży')
 .replace(/\bidea_description\b/g,currentReportLocale.startsWith('en')?'business idea':'opis pomysłu')
 .replace(/\bbusinessModel\.sections\.pricing\b/g,currentReportLocale.startsWith('en')?'pricing strategy':'strategia cenowa')
 .replace(/\bbusinessModel\.sections\.(revenue|costs|channels|operations|resources)\b/g,(_v,key)=>({revenue:'revenue streams',costs:'cost structure',channels:'sales channels',operations:'operations',resources:'available resources'})[key])
 .replace(/\bESTIMATE_(MINIMUM|OPTIMAL|REQUIRED)\s+(PLN|USD|GBP|EUR)\b/gi,(_all,kind,currency)=>(currentReportLocale.startsWith('en')?(kind.toUpperCase()==='OPTIMAL'?'Recommended startup capital estimate':'Minimum startup capital estimate'):(kind.toUpperCase()==='OPTIMAL'?'Szacowanie optymalnego kapitału na start':'Szacowanie minimalnego kapitału na start'))+' ('+currency.toUpperCase()+')')
 .replace(/\bfinance\.streams\b/g,'revenue streams').replace(/\bfinance\.base\b/g,'financial assumptions').replace(/\breview\.mode\b/g,'review status')
 .replace(/\b(?:B0?\d{2}_[a-z0-9_]+|stage_\d+_[a-z0-9_]+|projectMemory|sourceFingerprint|scenarioFactors)\b/gi,'internal review item');
const esc=v=>clean(humanizeTechnical(v)).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notEmpty=v=>v!==null&&v!==undefined&&clean(v)!=='';
let currentReportLocale='pl-PL', currentReportCurrency='PLN';
const fmt=(v)=>notEmpty(v)&&Number.isFinite(Number(v))?new Intl.NumberFormat(currentReportLocale,{maximumFractionDigits:0}).format(Number(v)):'—';
const money=v=>notEmpty(v)&&Number.isFinite(Number(v))?(currentReportLocale==='pl-PL'&&currentReportCurrency==='PLN'?new Intl.NumberFormat(currentReportLocale,{maximumFractionDigits:2}).format(Number(v))+' zł':new Intl.NumberFormat(currentReportLocale,{style:'currency',currency:currentReportCurrency,minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(v))):(currentReportLocale==='pl-PL'?'do ustalenia':'To be determined');
// Preserve user/AI content verbatim while improving its visual structure.
// Only a small, escaped text subset is interpreted: paragraphs, explicit bullets and headings.
function readableText(value,fallback=null){
 const raw=clean(humanizeTechnical(notEmpty(value)?value:(fallback??(currentReportLocale.startsWith('en')?'To be determined':'Do ustalenia')))).replace(/\r\n?/g,'\n');
 if(!raw)return '<p class="muted">'+(currentReportLocale.startsWith('en')?'To be determined':'Do ustalenia')+'</p>';
 const lines=raw.split('\n');
 let output='',list='';
 const close=()=>{if(list){output+=`</${list}>`;list='';}};
 for(const line of lines){
  const v=line.trim();
  if(!v){close();continue;}
  const bullet=v.match(/^(?:[-*•]\s+)(.+)$/);
  const ordered=v.match(/^\d{1,2}[.)]\s+(.+)$/);
  if(bullet||ordered){const type=ordered?'ol':'ul';if(list!==type){close();output+=`<${type} class="smart-list">`;list=type;}output+=`<li>${esc((ordered||bullet)[1])}</li>`;continue;}
  close();
  if(/^#{1,3}\s+/.test(v))output+=`<h4 class="text-subhead">${esc(v.replace(/^#{1,3}\s+/,''))}</h4>`;
  else output+=`<p>${esc(v)}</p>`;
 }
 close();return output;
}
const text=(v,fallback='Do ustalenia')=>readableText(v,fallback);
const bullets=(items,empty=null)=>{const arr=(Array.isArray(items)?items:[]).filter(notEmpty);return arr.length?`<ul class="smart-list">${arr.map(x=>`<li>${esc(typeof x==='string'?x:(x?.description||x?.name||x?.title||x?.message||'Additional information requiring review'))}</li>`).join('')}</ul>`:`<p class="muted">${esc(empty|| (currentReportLocale.startsWith('en')?'Not specified.':'Nie określono.'))}</p>`;};
const taskDependency=value=>{const s=String(value??'').trim();if(!currentReportLocale.startsWith('en'))return s;return s.replace(/\bKrok\s*(\d+)\b/gi,(_x,n)=>'Step '+n).replace(/^\s*(?:Brak|Nie dotyczy|Bez wymagań wstępnych)\s*$/i,'No prerequisites');};
const field=(name,val)=>notEmpty(val)?`<div class="field"><small>${esc(name)}</small><div class="field-body">${readableText(val)}</div></div>`:'';
const block=(name,html,cls='')=>`<section class="panel ${cls}"><h3>${esc(name)}</h3>${html||('<p class="muted">'+(currentReportLocale.startsWith('en')?'No data available.':'Brak danych.')+'</p>')}</section>`;
const chapter=(num,name,description,html)=>`<section class="chapter" id="chapter-${num}" data-dl-stage="${num}" data-dl-origin="${({1:"answers",2:"marketIntelligence.analysis",3:"businessModel",4:"productDevelopment.draft",5:"brandDevelopment",6:"marketingStrategy.plan",7:"financialPlanning.plan",8:"businessLaunch.plan",9:"deepStages.reality.report",10:"deepStages.optimization.report",11:"deepStages.guide.report",A:"project_sources"})[num]||"unknown"}"><div class="chapter-top"><span>${num==='A'?(currentReportLocale.startsWith('en')?'APPENDIX':'ANEKS'):(currentReportLocale.startsWith('en')?'STAGE ':'ETAP ')+String(num).padStart(2,'0')+' / 11'}</span><span>DROP LAB · BUSINESS INTELLIGENCE</span></div><div class="chapter-heading"><span class="chapter-index">${num==='A'?'A':String(num).padStart(2,'0')}</span><div><h2>${esc(name)}</h2><p class="chapter-lead">${esc(description)}</p></div></div>${html}</section>`;
const table=(headers,rows,cls='')=>`<div class="table-container"><table class="${cls}"><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map(v=>`<td>${typeof v==='object'&&v?.html?v.html:esc(v)}</td>`).join('')}</tr>`).join(''):`<tr><td class="no-data" colspan="${headers.length}">${currentReportLocale.startsWith('en')?'No data available for this table.':'Brak danych do zestawienia.'}</td></tr>`}</tbody></table></div>`;
const instructionList=value=>{
 if(Array.isArray(value))return `<ol class="smart-list">${value.filter(notEmpty).map(v=>`<li>${esc(String(v))}</li>`).join('')}</ol>`;
 const raw=String(value||'').trim();
 // AI sometimes serialises several discrete instructions as `...,Research ...`.
 // Only split at a comma before a recognised imperative, not normal commas.
 const rows=raw.split(/,(?=\s*(?:Research|Open|Contact|Draft|Identify|Schedule|Complete|Begin|Create|Register|Set up|Verify|Select|Order|Test|Confirm|Document|Review|Prepare|Check|Gather|Apply|Arrange|Develop|Publish|Measure|Update|Ask|Perform|List|Compare|Sprawdź|Przygotuj|Zapisz|Wykonaj|Ustal|Otwórz|Skontaktuj|Zarejestruj|Przetestuj)\b)/g).map(s=>s.trim()).filter(Boolean);
 return rows.length<2?readableText(raw):`<ol class="smart-list">${rows.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`;
};
const itemLines=items=>(Array.isArray(items)?items:[]).map(a=>Array.isArray(a)?`${a[0]} — ${a[1]}`:typeof a==='object'?(a.name||(currentReportLocale.startsWith('en')?'Item':'Pozycja'))+': '+(a.description||a.detail||''):a);
const label=(k,dict)=>dict[k]||String(k||(currentReportLocale.startsWith('en')?'To be determined':'Do ustalenia'));
const modelMap={revenue:'Źródła przychodów',pricing:'Strategia cenowa',costs:'Struktura kosztów',channels:'Kanały sprzedaży',operations:'Realizacja zamówień i obsługa',resources:'Zasoby i współprace'};
const scenarioMap={pessimistic:'Ostrożny',realistic:'Bazowy',optimistic:'Optymistyczny'};
// Only app-owned, stable initial question IDs may be localised. Preserve custom AI
// questions and the customer's exact answers verbatim (no speculative translation).
const EN_STANDARD_QUESTION_LABELS={
 idea_business_type:'What type of business do you want to start?',
 idea_industry:'Which industry or niche will your business operate in?',
 idea_maturity:'How far along is your business idea?',
 idea_description:'What will your business do? Describe the products or services.',
 starting_budget:'Available startup capital or request for an estimate',
 target_customer:'Who is the main customer for your offer?',
 customer_problem:'What customer problem or need does your business address?',
 unique_value:'How will your business stand out from alternatives?',
 target_market:'Which market will you enter first (city, country, region)?',
 existing_resources:'What resources do you already own?',
 team_plan:'Who will run the business at launch?',
 start_timing:'When do you hope to start selling or operating?',
 biggest_uncertainty:'What is the biggest unresolved issue or obstacle?',
 physical_location:'Where will your physical location or service operate?'
};

// Translate only the fixed, app-owned select answers. Never rewrite a founder's
// own free-text answer or an AI-generated business description.
const EN_CLOSED_ANSWERS={
 idea_business_type:{'Internetowa':'Online','Stacjonarna / fizyczna':'Physical / in person','Połączenie obu':'Hybrid (online and physical)','Jeszcze nie wiem':'Not sure yet'},
 idea_maturity:{'Mam tylko ogólny pomysł':'I only have a broad idea','Mam kilka konkretnych koncepcji':'I have several specific concepts','Mam już szczegółowy plan':'I already have a detailed plan','Mam produkt lub usługę i chcę zbudować wokół nich biznes':'I have a product or service and want to build a business around it'},
 team_plan:{'Samodzielnie':'By myself','Z partnerem / wspólnikiem':'With a partner / co-founder','Z zespołem':'With a team','Z wykonawcami zewnętrznymi':'With external contractors','Jeszcze nie wiem':'Not sure yet'},
 start_timing:{'W ciągu miesiąca':'Within one month','1–3 miesiące':'1–3 months','3–6 miesięcy':'3–6 months','Później / bez terminu':'Later / no fixed date'},
 premises:{'Tak':'Yes','Nie':'No','Jeszcze nie wiem':'Not sure yet'},
 physical_location:{'Jeszcze nie wiem':'Not sure yet'},
};
const enGenericChoices={'Tak':'Yes','Nie':'No','Jeszcze nie wiem':'Not sure yet','Do ustalenia':'To be determined','Samodzielnie':'By myself','Nie dotyczy':'Not applicable'};
function reportClosedAnswer(id,value){
 if(!currentReportLocale.startsWith('en')||typeof value!=='string')return value;
 const plain=value.trim();return EN_CLOSED_ANSWERS[id]?.[plain]||enGenericChoices[plain]||value;
}
const EN_CONTENT_TYPES={
 'Reel / krótkie wideo':'Reel / short video','Karuzela / post':'Carousel / post',
 'Post graficzny':'Graphic post','Karuzela / grafika':'Carousel / graphic',
 'Krótki film':'Short video','Krótki film wideo':'Short video',
 'Post tekstowy':'Text post','Relacja':'Story','Stories / relacje':'Stories',
 'Post':'Post','Wideo':'Video','Artykuł':'Article','Newsletter':'Newsletter',
 'Grafika':'Graphic','Karuzela':'Carousel','Reels':'Reels',
 'Film instruktażowy':'Tutorial video','Wideo instruktażowe':'Tutorial video',
 'Publikacja':'Publication','Bez publikacji':'No publication',
 'Przygotowanie':'Preparation'
};
function reportContentType(value){if(!currentReportLocale.startsWith('en'))return value;return EN_CONTENT_TYPES[String(value||'').trim()]||value;}

const reviewedMode=(mode,review)=>review?.judgeVerified?(
 currentReportLocale.startsWith('en')?'AI analysis · independently reviewed ('+(review.judgeProvider==='gemini-fallback'?'Gemini fallback':review.judgeProvider==='mistral'?'Mistral':review.judgeProvider==='cerebras'?'Cerebras':review.judgeProvider==='groq'?'Groq (legacy)':'Gemini')+')':
 'Analiza AI · oceniona przez niezależnego sędziego ('+(review.judgeProvider==='gemini-fallback'?'Gemini awaryjnie':review.judgeProvider==='mistral'?'Mistral':review.judgeProvider==='cerebras'?'Cerebras':review.judgeProvider==='groq'?'Groq (legacy)':'Gemini')+')'
):readableMode(mode);
const readableMode=v=>{
 const s=clean(v).toLowerCase();
 if(!s||s==='—')return currentReportLocale.startsWith('en')?'No information':'Brak danych';
 if(/demo|offline|mock/.test(s))return currentReportLocale.startsWith('en')?'Demonstration data':'Dane demonstracyjne';
 if(/client|klient|user/.test(s))return currentReportLocale.startsWith('en')?'Founder input':'Informacje klienta';
 return currentReportLocale.startsWith('en')?'AI-assisted analysis':'Analiza wspomagana AI';
};
const displayDate=v=>{
 const d=new Date(v);
 return Number.isFinite(d.getTime())?new Intl.DateTimeFormat(currentReportLocale,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(d):(currentReportLocale.startsWith('en')?'Date not available':'Data nieustalona');
};
const genericPair=(a,b)=>`<div class="twocol">${a}${b}</div>`;
function financeChart(months){
 if(!Array.isArray(months)||!months.length)return '';
 const max=Math.max(1,...months.map(m=>Math.max(Number(m.revenue)||0,(Number(m.variable)||0)+(Number(m.fixed)||0))));
 const w=675,h=210,left=46,bottom=29,top=10,usable=h-top-bottom,group=(w-left-10)/12,bar=group*.26;
 const bars=months.map((m,i)=>{
  const r=Math.max(0,Number(m.revenue)||0),c=Math.max(0,(Number(m.variable)||0)+(Number(m.fixed)||0));
  const x=left+i*group+group*.16,hr=r/max*usable,hc=c/max*usable;
  return `<rect x="${x.toFixed(1)}" y="${(h-bottom-hr).toFixed(1)}" width="${bar.toFixed(1)}" height="${hr.toFixed(1)}" fill="#c5a366"/><rect x="${(x+bar+3).toFixed(1)}" y="${(h-bottom-hc).toFixed(1)}" width="${bar.toFixed(1)}" height="${hc.toFixed(1)}" fill="#606d77"/><text x="${(left+(i+.5)*group).toFixed(1)}" y="${h-10}" text-anchor="middle" font-size="10" fill="#64635b">${i+1}</text>`;
 }).join('');
 const grid=Array.from({length:4},(_,i)=>{const val=i*max/3,y=h-bottom-i*usable/3;return `<line x1="${left}" y1="${y.toFixed(1)}" x2="${w}" y2="${y.toFixed(1)}" stroke="#d9d4c9" stroke-width=".8"/><text x="${left-5}" y="${(y+3).toFixed(1)}" font-size="9" fill="#777" text-anchor="end">${esc(fmt(val))}</text>`;}).join('');
 const english=currentReportLocale.startsWith('en');
 const chartLabel=english?'Revenue and operating costs over 12 months':'Przychody i koszty operacyjne w 12 miesiącach';
 const salesLabel=english?'Revenue':'Przychody';
 const costLabel=english?'Operating costs · indicative, monthly':'Koszty operacyjne · orientacyjne, miesięcznie';
 return `<figure class="finance-graph"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" aria-label="${chartLabel}">${grid}${bars}</svg><figcaption><span class="dot gold"></span> ${salesLabel} <span class="dot slate"></span> ${costLabel} (${currentReportCurrency})</figcaption></figure>`;
}
// DROP LAB v4.4 - evidence-bound premium data visualizations.
// Do not invent figures or recommendations: every label below reads saved project fields.
const firstValue=v=>Array.isArray(v)?firstValue(v.find(x=>notEmpty(x))):typeof v==='object'&&v!==null?(v.title||v.name||v.description||v.change||v.action||v.issue||''):v;
const brief=(v,max=145)=>{const c=clean(firstValue(v)).replace(/\s+/g,' ');if(c.length<=max)return c;
 const head=c.slice(0,max+1), lastSentence=Math.max(head.lastIndexOf('. '),head.lastIndexOf('! '),head.lastIndexOf('? '));
 if(lastSentence>=Math.floor(max*.55))return head.slice(0,lastSentence+1);
 return head.slice(0,max).replace(/\s+\S*$/,'').replace(/[,:;–-]\s*$/,'')+'…';};
const contextLabel=(v,max=132)=>esc(brief(v,max)||'Brak potwierdzonych danych');
const nval=v=>notEmpty(v)&&Number.isFinite(Number(v))?Number(v):null;
function businessModelDiagram(d){
 const market=d.market?.analysis?.report||{},model=d.model||{},product=d.product?.draft||{},marketing=d.marketing?.plan||{};
 const seg=market.customer?.segments||[],channels=marketing.channels||[];
 const items=[
  {number:'01',label:'ODBIORCA',value:seg.length?seg.map(x=>x.name).filter(notEmpty).slice(0,2).join(' · '):marketing.audience},
  {number:'02',label:'OFERTA',value:product.name||product.description},
  {number:'03',label:'DOTARCIE',value:channels.length?channels.map(x=>x.name).filter(notEmpty).slice(0,3).join(' · '):model.sections?.channels},
  {number:'04',label:'REALIZACJA',value:model.sections?.operations||product.delivery},
  {number:'05',label:'PRZYCHÓD',value:model.sections?.revenue}
 ];
 return `<div class="biz-flow" role="img" aria-label="Schemat biznesu: odbiorca, oferta, dotarcie, realizacja i przychód">${items.map((x,i)=>`${i?'<span class="biz-arrow" aria-hidden="true">→</span>':''}<div class="biz-node"><small>${x.number} / ${x.label}</small><p>${contextLabel(x.value,96)}</p></div>`).join('')}</div>`;
}
function roadmapVisual(weeks,phases){
 if(!Array.isArray(weeks)||!weeks.length)return '<p class="muted">Harmonogram graficzny będzie dostępny po przygotowaniu tygodniowych działań.</p>';
 const ordered=Array.from({length:weeks.length},(_,i)=>weeks.find(w=>Number(w.week)===i+1)||weeks[i]||null);
 const phaseSize=Math.ceil(ordered.length/3);
 return `<figure class="roadmap"><div class="roadmap-grid">${Array.from({length:3},(_,phase)=>`<div class="roadmap-phase"><div class="roadmap-phase-head"><small>FAZA ${phase+1} · TYGODNIE ${phase*phaseSize+1}–${Math.min(ordered.length,(phase+1)*phaseSize)}</small><strong>${esc(brief(phases?.[phase]?.title||'Etap planu',50))}</strong></div>${ordered.slice(phase*phaseSize,(phase+1)*phaseSize).map((w,k)=>`<div class="roadmap-week"><b>${String(phase*phaseSize+k+1).padStart(2,'0')}</b><div><strong>${esc(brief(w?.title||'Nie zaplanowano',65))}</strong><span>${esc(brief(w?.deliverable||'Rezultat do ustalenia',90))}</span></div></div>`).join('')}</div>`).join('')}</div><figcaption>Oś czasu jest oparta na zapisanym planie. Zależności i szczegółowe zadania znajdują się w dalszej części rozdziału.</figcaption></figure>`;
}
function scenarioVisual(scenarios){
 const pairs=[['pessimistic','Ostrożny'],['realistic','Bazowy'],['optimistic','Optymistyczny']];
 const parsed=pairs.map(([key,label])=>({label,v:nval(scenarios?.[key]?.operating)})).filter(x=>x.v!==null);
 if(!parsed.length)return '';
 const max=Math.max(1,...parsed.map(x=>Math.abs(x.v)));
 return `<figure class="scenario-visual"><div class="visual-heading"><div><span>PORÓWNANIE WYNIKÓW</span><h4>Trzy możliwe scenariusze.</h4></div><small>Wynik operacyjny / 12 mies. · ${currentReportCurrency}</small></div>${parsed.map(x=>{const width=Math.max(1.5,50*Math.abs(x.v)/max);const left=x.v<0?50-width:50;return `<div class="scenario-line"><span>${esc(x.label)}</span><div class="scenario-track"><i class="zero-line"></i><i class="scenario-fill ${x.v<0?'negative':''}" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%"></i></div><strong>${esc(money(x.v))}</strong></div>`;}).join('')}<figcaption>Linia środkowa oznacza 0 ${currentReportCurrency}. Wykres pokazuje wyłącznie scenariusze zapisane w projekcie — nie są gwarancją wyniku.</figcaption></figure>`;
}
function breakevenVisual(base){
 const price=nval(base?.price),unitCost=nval(base?.unitCost),fixed=base?.fixed;
 if(price===null||unitCost===null||price<=unitCost||!Array.isArray(fixed)||!fixed.length)return '';
 const amounts=fixed.map(row=>Array.isArray(row)?nval(row[1]):nval(row?.cost));
 if(amounts.some(x=>x===null||x<0))return '';
 const total=amounts.reduce((a,b)=>a+b,0),margin=price-unitCost,units=Math.ceil(total/margin);
 const hybrid=Array.isArray(base?.streams)&&base.streams.length>1;
 if(!Number.isFinite(units))return '';
 return `<div class="breakeven"><div><span>PRÓG RENTOWNOŚCI OPERACYJNEJ · MODEL UPROSZCZONY</span><strong>${esc(fmt(units))} <em>jednostek / mies.</em></strong><p>${hybrid?'Orientacyjna liczba transakcji przy niezmienionym początkowym miksie sprzedaży. Wynik zmieni się, jeśli zmienią się udziały poszczególnych źródeł przychodu.':'Szacunkowa sprzedaż potrzebna do pokrycia wpisanych kosztów stałych, przy niezmiennej cenie i koszcie jednostkowym.'}</p></div><div class="breakeven-formula"><small>Stałe koszty / mies.</small><b>${esc(money(total))}</b><small>Marża jednostkowa</small><b>${esc(money(margin))}</b></div></div><p class="fineprint">To nie jest próg rentowności netto: model nie obejmuje m.in. podatków, finansowania i zmian cen.</p>`;
}
function isActionableReportTask(value){
 const text=String(value||'').trim();
 return /^(?:(?:\d+[.)]\s*)?)(?:check|test|prepare|create|write|draft|compare|measure|contact|list|confirm|research|set up|build|document|calculate|validate|collect|run|book|request|identify|plan|launch|ask|visit|outline|arrange|find|audit|call|buy|define|register|schedule|recruit|obtain|conduct|review|verify|choose|start|assess|sprawdź|przetestuj|przygotuj|zapisz|porównaj|zmierz|skontaktuj|stwórz|ustal|zbierz|oblicz|zweryfikuj|przeprowadź|opracuj|wypisz|wyślij)(?=\s|[,.!?:;]|$)/i.test(text);
}
function insightBlock(primary,action){
 const p=brief(primary,400),a=isActionableReportTask(action)?brief(action,320):'';if(!p&&!a)return '';
 return `<div class="chapter-insight"><div class="insight-kicker">CO TO OZNACZA DLA TWOJEGO BIZNESU?</div><div class="insight-grid">${p?`<div><small>KLUCZOWY WNIOSEK Z ANALIZY</small><p>${esc(p)}</p></div>`:''}${a?`<div><small>NAJBLIŻSZE DZIAŁANIE LUB WERYFIKACJA</small><p>${esc(a)}</p></div>`:''}</div><div class="insight-note">Wniosek opiera się na zapisanym etapie. Sprawdź założenia przed podjęciem decyzji.</div></div>`;
}
function makeStrategySpread(p){
 const deep=p.deepStages||{},real=deep.reality?.report||{},guide=deep.guide?.report||{};
 const steps=(guide.steps||[]).filter(x=>notEmpty(x?.title)).slice(0,3);
 const checks=(real.nextSteps||[]).filter(notEmpty).slice(0,3);
 return `<section class="strategy-spread" aria-label="Wizualna mapa i rekomendacje biznesowe"><div class="chapter-top"><span>DROP LAB / ZAPISANY MODEL</span><span>MAPA STRATEGII</span></div><div class="strategy-head"><span>JAK DZIAŁA TEN BIZNES</span><h2>Od klienta.<br><em>Do przychodu.</em></h2><p>Schemat przedstawia pięć elementów biznesu opisanych w projekcie. Pola bez danych oznaczono wprost — nie są automatycznie uzupełniane.</p></div>${businessModelDiagram(p)}<div class="strategy-two"><div class="strategy-decision"><small>WNIOSEK Z AUDYTU WYKONALNOŚCI</small><h3>${esc(brief(real.headline||'Brak ukończonego audytu.',160))}</h3><p>${esc(brief(real.summary||'Wniosek będzie dostępny po ukończeniu etapu Reality Check.',260))}</p></div><div class="strategy-actions"><small>NAJBLIŻSZE DZIAŁANIA</small>${steps.length?steps.map((x,i)=>`<div class="action-line"><span>${String(i+1).padStart(2,'0')}</span><div><strong>${esc(brief(x.title,75))}</strong><p>${esc(brief(x.result,125))}</p></div></div>`).join(''):`<p>${esc(brief(guide.firstAction||p.launch?.plan?.startingAdvice||'Brak opracowanej instrukcji wykonania.',260))}</p>`}</div></div>${checks.length?`<div class="strategy-checks"><span>DO ZWERYFIKOWANIA</span>${checks.map(v=>`<p>◆ ${esc(brief(v,180))}</p>`).join('')}</div>`:''}<div class="strategy-foot">Dane pochodzą z zapisanych analiz DROP LAB. Schemat jest mapą założeń, nie potwierdzeniem popytu ani rentowności.</div></section>`;
}

function makeSections(p){
 const d=p||{},idea=d.idea||{},market=d.market||{},model=d.model||{},product=d.product||{},brand=d.brand||{},ms=d.marketing||{},fin=d.finance||{},launch=d.launch||{},deep=d.deepStages||{};
 const marketReport=market.analysis?.report||{},prod=product.draft||{},strategy=ms.plan||{},fp=globalThis.DLFinancialContract.normalizeFundingBaseline(fin.plan||{}),base=fp.base||{},scenarios=fp.scenarios||{},lp=launch.plan||{};
 const answerRows=(idea.questions||[]).filter(q=>idea.answers?.[q.id]&&notEmpty(idea.answers[q.id].value)&&q.status!=='archived').map((q,i)=>[String(i+1).padStart(2,'0'),currentReportLocale.startsWith('en')&&EN_STANDARD_QUESTION_LABELS[q.id]?EN_STANDARD_QUESTION_LABELS[q.id]:(q.prompt||q.id),q.id==='starting_budget'&&selectedBudget(idea.answers[q.id].value)?.amount===null?((currentReportLocale.startsWith('en')?(selectedBudget(idea.answers[q.id].value)?.mode==='optimal'?'Requested recommended startup budget in ':'Requested minimum startup budget in '):(selectedBudget(idea.answers[q.id].value)?.mode==='optimal'?'Prośba o oszacowanie optymalnego budżetu w ':'Prośba o oszacowanie minimalnego budżetu w '))+selectedBudget(idea.answers[q.id].value)?.currency):reportClosedAnswer(q.id,idea.answers[q.id].value),idea.answers[q.id].informationStatus==='unknown'?'Do potwierdzenia':'Deklaracja klienta']);
 const c1=chapter(1,'IDEA DISCOVERY','Pomysł, cele i odpowiedzi właściciela projektu.',
  genericPair(block('Istota pomysłu',text(idea.answers?.idea_description?.value)),block('Zakres działalności',field('Branża',idea.answers?.idea_industry?.value)+field('Forma',reportClosedAnswer('idea_business_type',idea.answers?.idea_business_type?.value))+field('Rynek',idea.answers?.target_market?.value)+field('Kraj działalności (jeśli wskazano)',d.businessCountry||d.meta?.businessCountry||'')))+
  block('Odpowiedzi z wywiadu',answerRows.length?table(['Nr','Pytanie','Odpowiedź','Status'],answerRows):text('Brak zapisanych odpowiedzi.'),'longtable'));
 const r=marketReport;
 const sources=filterRelevantResearchSources(Array.isArray(market.analysis?.sources)?market.analysis.sources:[],{answers:Object.entries(idea.answers||{}).map(([id,row])=>({id,value:row?.value??row}))});
 const sourceRows=sources.filter((s,i,a)=>a.findIndex(z=>String(z?.url?.uri||z?.url||z?.uri||'')===String(s?.url?.uri||s?.url||s?.uri||''))===i).slice(0,20).map((s,i)=>[i+1,s.title||s.name||'Źródło',(typeof s.url==='string'?s.url:s.url?.uri)||s.uri||'Brak adresu']);

 const sourceLinks=filterMarketClaimReferences(market.analysis?.claimReferences,sources);
 const sourceClaims=sourceLinks.filter((x,i,a)=>a.findIndex(z=>String(z?.claim||'')===String(x?.claim||'')&&String(z?.sourceUrl||'')===String(x?.sourceUrl||''))===i).slice(0,12).map(x=>[x.section||'Rynek',x.claim||'Twierdzenie wymagające weryfikacji',x.sourceTitle||'Nieokreślono',x.sourceUrl||'Brak adresu']);
 const trustWarnings=auditReliability({...d,market:{...market,analysis:{...market.analysis,sources,claimReferences:sourceLinks}}}).filter(x=>x.severity==='warning').slice(0,12);
 // Built-in audit messages must use the chosen report language; do not translate user answers.
 const auditEN={
 B001_assets_not_confirmed:'Available resources have not been confirmed. Do not deduct unverified equipment from startup costs.',
 B001_unverified_vehicle:'Vehicle ownership has not been confirmed by the founder.',
 B002_revenue_streams:'Multiple revenue streams appear in the model but are not separately calculated.',
 B003_profit_interpretation:'Operating result must not be presented as take-home profit.',
 B004_budget_missing:'Available startup capital has not been confirmed.',
 B005_scope_unapproved:'The proposed offer may exceed the approved business scope.',
 B006_employees_unpriced:'The plan refers to staff, but the full employment cost is not clearly included.',
 B007_ad_claims:'Some advertising claims require independent evidence before publication.',
 B007_unverified_marketing_availability:'Claims about current availability, appointments or past orders have not been confirmed by the founder. Treat them as conditional until verified.',
 B008_machine_opex:'Insurance, repairs and servicing costs for equipment require checking.',
 B009_task_too_generic:'Some tasks need clearer actions, conditions and measurable outcomes.',
 B011_source_attribution:'A source list alone does not substantiate individual claims.',
 B012_research_without_sources:'External evidence for these market findings has not been recorded.',
 B013_optimization_unrecalculated:'Numerical optimisations require fresh scenario calculations before use.',
 B014_technical_parameters:'Technical specifications require manufacturer documentation or testing.',
 B015_owner_work_unpriced:'The operating forecast does not clearly cost the founder’s labour.',
 B022_source_mismatch:'A claim lacks a matching source in the saved research.',
 B022_source_title_mismatch:'The saved source title differs from the claim’s source title.',
 B022_low_evidence_match:'The search excerpt does not sufficiently match the particular claim.',
 B022_numeric_claim_unverified:'The source excerpt does not support the stated numerical claim.'
 };
 const warningLines=[...new Set(trustWarnings.map(x=>currentReportLocale.startsWith('en')?(auditEN[x.code]||'An assumption in the project requires further verification.'):x.message))];

 const c2=chapter(2,'MARKET INTELLIGENCE','Analiza rynku i odbiorców oraz jawne ograniczenia źródeł.',
  genericPair(block('Otoczenie rynkowe',text(r.research?.summary)+bullets(r.research?.signals)),block('Konkurencja i alternatywy',bullets(r.research?.competition)))+
  block('Odbiorcy',text(r.customer?.summary)+((r.customer?.segments||[]).length?table(['Segment klientów','Potrzeba / problem'],r.customer.segments.map(s=>[s.name||'Segment',s.need||'Do ustalenia'])):''))+
  block('Szanse i kierunki',text(r.opportunity?.summary)+bullets(r.opportunity?.directions))+
  block('Analiza SWOT',`<div class="quad">${['strengths','weaknesses','opportunities','threats'].map((k,i)=>block(['Mocne strony','Słabe strony','Szanse','Zagrożenia'][i],bullets(r.swot?.[k]))).join('')}</div>`));
 const c3=chapter(3,'BUSINESS MODEL','Wybrany sposób zarabiania, organizacji i dostarczenia wartości.',
  block('Wybrana koncepcja',field('Wariant',label(model.selected,{minimal:'Minimalny',standard:'Standardowy',ambitious:'Ambitny'}))+field('Dostępny budżet',model.budget)+field('Zasoby',model.assets)+field('Zespół',idea.answers?.team_plan?.value&&idea.answers.team_plan.informationStatus!=='unknown'?reportClosedAnswer('team_plan',idea.answers.team_plan.value):(/\b(?:by myself|solo|sole operator|single.person business|samodzielnie|jednoosobow\p{L}*)\b/iu.test(String(idea.answers?.idea_description?.value||''))?(currentReportLocale.startsWith('en')?'Solo founder':'Samodzielnie'):(!model.team||String(model.team).toLowerCase()==='unknown'?'Do ustalenia':reportClosedAnswer('team_plan',model.team)))))+
  `<div class="twocol">${Object.entries(modelMap).map(([k,n])=>block(n,text(model.sections?.[k]))).join('')}</div>`+
  (model.aiAssumptions?.length?block('Założenia modelu',bullets(model.aiAssumptions)):''));
 const pfields=['name','description','variants','pricing','delivery','resources'].map((k,i)=>block(['Nazwa oferty','Opis','Warianty i zakres','Sposób ustalania cen','Realizacja','Zasoby i materiały'][i],text(prod[k]))).join('');
 const c4=chapter(4,'PRODUCT DEVELOPMENT','Zakres oferty, korzyści, sposób dostarczenia i otwarte kwestie.',
  `<div class="twocol">${pfields}</div>`+
  genericPair(block('Co otrzymuje klient',bullets(prod.benefits)),block('Zadania przed sprzedażą',bullets(itemLines(prod.tasks))))+
  block('Do zweryfikowania',bullets(prod.unknowns)));
 const brandLogo=/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(brand.logoData||'')?`<img class="logo" src="${brand.logoData}" alt="Logo marki">`:'';
 const colors=['accent','secondary','surface'].map((k,i)=>/^#[0-9a-f]{6}$/i.test(brand[k]||'')?`<span class="swatch"><i style="background:${brand[k]}"></i>${['Akcent','Kolor tekstu','Tło'][i]}<small>${esc(brand[k])}</small></span>`:'').join('');
 const c5=chapter(5,'BRAND DEVELOPMENT','Nazwa, logo, hasło, wartości i paleta kolorów marki.',
  `<section class="brand-banner">${brandLogo}<div><small>IDENTYFIKACJA MARKI</small><h3>${esc(brand.name|| (currentReportLocale.startsWith('en')?'Brand name to be decided':'Nazwa marki do ustalenia'))}</h3><p>${esc(brand.tagline)}</p></div></section>`+
  genericPair(block('Charakter',field('Pozycjonowanie',brand.aiPositioning)+field('Ton komunikacji',brand.tone)+field('Wartości',brand.values)+field('Kierunek',brand.concept)),block('Paleta kolorów',`<div class="swatches">${colors}</div>`+field('Typografia',brand.font)))+
  block('Ważne',text('Przed użyciem nazwy, hasła i logo sprawdź dostępność oraz prawa do znaków. Załączone logo pochodzi od użytkownika.')));
 const slots=Array.isArray(strategy.slots)?strategy.slots:[];
 const calendar=Array.isArray(strategy.calendar)?strategy.calendar:[];
 const c6=chapter(6,'MARKETING STRATEGY','30-dniowy kalendarz, kanały, scenariusze i kampanie.',
  block('Kierunek promocji',text(strategy.scheduleReason)+field(currentReportLocale.startsWith('en')?'Launch and publication conditions':'Warunki uruchomienia i publikacji',strategy.launchCondition)+field('Pozyskiwanie klientów',strategy.acquisition)+field('Grupa docelowa',strategy.audience))+
  block('Kanały komunikacji',`<div class="twocol">${(strategy.channels||[]).map(c=>block(c.name,text(c.plan)+field('Cel',c.purpose))).join('')}</div>`)+
  block('Kalendarz na 30 dni',table(['Dzień','Typ','Godzina','Działanie / temat'],calendar.length?calendar.map(x=>[x.day,x.kind==='publication'?reportContentType('Publikacja'):x.kind==='rest'?reportContentType('Bez publikacji'):reportContentType('Przygotowanie'),x.time||'—',x.publicationGate?`${x.title||''} — ${currentReportLocale.startsWith('en')?'Conditional on readiness':'Warunkowo po potwierdzeniu gotowości'}`:x.title||'']):slots.map(x=>[x.day,reportContentType('Publikacja'),x.time,x.topic])),'longtable')+
  block('Scenariusze publikacji',slots.map((x,i)=>`<article class="content-card"><div class="tagline">${esc('DZIEŃ '+x.day+' · '+x.time+' · '+x.channel+' · '+reportContentType(x.contentType))}</div><h4>${esc(x.headline||x.topic||'Publikacja '+(i+1))}</h4>${field('Temat',x.topic)}${field('Scenariusz',x.script)}${field('Opis / caption',x.caption)}${field('CTA',x.cta)}${field('Wizualizacja',x.visual)}${field('Dlaczego ten termin',x.timingReason)}${field(currentReportLocale.startsWith('en')?'Publication condition':'Warunek publikacji',x.publicationGate)}</article>`).join(''))+
  block('Kampanie i materiały reklamowe',(strategy.campaigns||[]).map(c=>`<article class="content-card"><h4>${esc(c.title)}</h4>${field('Cel',c.goal)}${field('Tekst reklamy',c.copy)}${field('Nagłówek',c.headline)}${field('Kreacja',c.creative)}${field('Miernik',c.measurement)}</article>`).join(''))+
  genericPair(block('Przygotowania',bullets(strategy.setup)),block('Założenia',bullets(strategy.assumptions))));
 const finRows=Object.entries(scenarioMap).map(([key,name])=>{const x=scenarios[key];return [name,money(x?.revenue),money(x?.operating),money(x?.minimumCapital),money(x?.cumulative)];});
 const metricCards=Object.entries(scenarioMap).map(([key,name])=>{const x=scenarios[key];return `<div class="stat"><small>${esc(name)}</small><strong>${esc(money(x?.operating))}</strong><span>Wynik operacyjny / 12 mies. · szacunek</span></div>`;}).join('');
 const monthly=Object.entries(scenarioMap).map(([key,name])=>{
  const x=scenarios[key];if(!Array.isArray(x?.monthly))return '';
  return block('12 miesięcy · '+name,table(['Mies.','Sprzedaż','Przychód','Koszt zmienny','Koszt stały','Wynik',(currentReportLocale.startsWith('en')?'Cumulative net cash flow*':'Skumul. przepływ netto*')],x.monthly.map(m=>[m.month,fmt(m.units),money(m.revenue),money(m.variable),money(m.fixed),money(m.operating),money(m.cumulative)]),'numeric'));
 }).join('');
 const ledger=costLedger(fp),labels=financeTotalsLabels(currentReportLocale);
 const exactMoney=v=>Number.isFinite(v)?new Intl.NumberFormat(currentReportLocale,{style:'currency',currency:currentReportCurrency,minimumFractionDigits:0,maximumFractionDigits:2}).format(v):money(v);
 const costRows=(group,label)=>group?[...group.items.map(({name,amount})=>[name,exactMoney(amount)]),[label,exactMoney(group.total)]]:[];
 const c7=chapter(7,'FINANCIAL PLANNING','Uproszczona symulacja 12 miesięcy, trzy scenariusze i jawne założenia.',
  (currentReportLocale.startsWith('en')?`<div class="warning">BETA: Financial figures below use ${esc(currentReportCurrency)}. Changing the report language does not convert values or apply country-specific taxes, legal rules or financial assumptions. Verify locally before investing.</div>`:'')+
  (()=>{const budget=budgetForSnapshot(d),heldReserve=Math.max(0,Number(base.cashReserve)||0,Number(base.cashReserveFloor)||0);if(!budget)return '';
   return Object.entries(scenarioMap).map(([key,title])=>{const needed=scenarios[key]?.minimumCapital;if(!Number.isFinite(needed)||needed+heldReserve<=budget.amount)return '';
    const gap=Math.round((needed+heldReserve-budget.amount)*100)/100;
    const funding=fp.financialGuard?.scenarios?.[key]||{};
    const timingNote=currentReportLocale.startsWith('en')?' Minimum capital includes the greater of the month-end cash deficit and the estimated cost before the first planned sale; fixed costs are prorated using four-week months.':' Kapitał minimalny uwzględnia większy z niedoborów: na koniec miesiąca lub przed pierwszą planowaną sprzedażą; koszty stałe rozłożono proporcjonalnie w czterotygodniowych miesiącach.';
    const breakdown=Number.isFinite(funding.startupExpensesShortfall)&&Number.isFinite(funding.preSaleFundingShortfall)?(currentReportLocale.startsWith('en')?` Startup-expenses gap: ${exactMoney(funding.startupExpensesShortfall)}; gap before first sale: ${exactMoney(funding.preSaleFundingShortfall)}; total projected funding gap: ${exactMoney(funding.totalFundingShortfall)}.`:` Luka na wydatki startowe: ${exactMoney(funding.startupExpensesShortfall)}; luka przed pierwszą sprzedażą: ${exactMoney(funding.preSaleFundingShortfall)}; łączna luka finansowania: ${exactMoney(funding.totalFundingShortfall)}.`):'';
    const message=currentReportLocale.startsWith('en')?`Estimated funding needed excluding reserve: ${exactMoney(needed)}; cash reserve to retain: ${exactMoney(heldReserve)} (not an expense). Total required capital including reserve: ${exactMoney(needed+heldReserve)}. This exceeds the ${exactMoney(budget.amount)} total budget by ${exactMoney(gap)}. Verify before committing funds.${breakdown}`:`Kapitał wymagany bez rezerwy: ${exactMoney(needed)}; rezerwa do zachowania: ${exactMoney(heldReserve)} (nie jest wydatkiem). Łączny wymagany kapitał z rezerwą: ${exactMoney(needed+heldReserve)}. Kwota przekracza całkowity budżet ${exactMoney(budget.amount)} o ${exactMoney(gap)}. Sprawdź możliwość sfinansowania.${breakdown}`;
    return `<div class="warning"><strong>${currentReportLocale.startsWith('en')?'FINANCING GAP — '+({pessimistic:'CONSERVATIVE',realistic:'BASE CASE',optimistic:'OPTIMISTIC'}[key]):'LUKA FINANSOWANIA — '+title.toUpperCase()}</strong><p>${esc(message+timingNote)}</p></div>`;
   }).join('');})()+
  (()=>{const selected=selectedBudget(d?.idea?.answers?.starting_budget?.value??d?.answers?.starting_budget?.value);if(!selected||selected.mode==='known')return '';
   const isOptimal=selected.mode==='optimal';const label=currentReportLocale.startsWith('en')?(isOptimal?'RECOMMENDED STARTUP BUDGET':'MINIMUM STARTUP BUDGET'):(isOptimal?'OPTYMALNY BUDŻET NA START':'MINIMALNY BUDŻET NA START');
   const key='realistic',estimate=scenarios[key],min=Number(estimate?.minimumCapital),rec=Number(estimate?.recommendedCapital);
   if(!Number.isFinite(min)||!Number.isFinite(rec))return '';
   const selectedValue=isOptimal?rec:Math.max(min,min+Math.max(0,Number(base.cashReserveFloor)||0));
   const subtitle=currentReportLocale.startsWith('en')?`Minimum estimate: ${money(min)}; recommended with buffer: ${money(rec)}. These are modelled funding needs, not money already available to the customer.`:`Szacunek minimum: ${money(min)}; budżet z buforem: ${money(rec)}. To potrzeby kapitałowe wynikające z symulacji, nie środki zadeklarowane przez klienta.`;
   return `<div class="warning"><strong>${esc(label)} · ${esc(money(selectedValue))}</strong><p>${esc(subtitle)}</p></div>`;
  })()+
  (Number(base.cashReserve)>0?`<div class="warning">${currentReportLocale.startsWith('en')?'Cash reserve (not a startup expense): ':'Rezerwa gotówkowa (nie jest wydatkiem): '}${esc(money(base.cashReserve))}</div>`:'')+  (()=>{const warnings=auditScenarioCapacity(d);if(!warnings.length)return '';
   const names={pessimistic:currentReportLocale.startsWith('en')?'Conservative':'Ostrożny',realistic:currentReportLocale.startsWith('en')?'Base case':'Bazowy',optimistic:currentReportLocale.startsWith('en')?'Optimistic':'Optymistyczny'};
   const peakText=Object.keys(names).map(k=>{const rows=scenarios[k]?.monthly;if(!Array.isArray(rows))return '';const peak=Math.max(0,...rows.map(x=>Number(x.units)||0));return `${names[k]}: ${fmt(peak)}`;}).filter(Boolean).join(' · ');
   return `<div class="warning"><strong>${currentReportLocale.startsWith('en')?'OPERATING CAPACITY CHECK':'KONTROLA PRZEPUSTOWOŚCI'}</strong><p>${esc(currentReportLocale.startsWith('en')?`Forecast peak units per month — ${peakText}. The capacity of staff, premises and equipment must support every scenario. These volumes are not confirmed capacity.`:`Szczytowa liczba jednostek na miesiąc — ${peakText}. Zespół, lokal i sprzęt muszą obsłużyć każdy wariant. Prognozowana sprzedaż nie jest potwierdzoną przepustowością.`)}</p></div>`;
  })()+

  `<div class="warning">Wszystkie kwoty to szacunki do weryfikacji, nie potwierdzone ceny ani prognoza gwarantowanych zysków. Wyniki nie obejmują pełnych podatków, VAT, amortyzacji, finansowania ani rzeczywistych terminów płatności. Wynik operacyjny nie jest wynagrodzeniem właściciela; jeśli go nie uwzględniono w kosztach, należy oddzielnie odjąć wartość własnej pracy. Oferty leasingu, stawki ubezpieczeń i koszty serwisu wymagają potwierdzenia u dostawców. Podana wpłata leasingowa nie oznacza całkowitego kapitału potrzebnego do uruchomienia firmy.</div>`+
  `<div class="stats">${metricCards}</div>`+
  (()=>{const capped=Object.entries(scenarios).filter(([,v])=>Number(v?.capacityCappedMonths)>0);return capped.length?`<div class="warning">${currentReportLocale.startsWith('en')?'CAPACITY-ADJUSTED FORECAST':'PROGNOZA OGRANICZONA PRZEPUSTOWOŚCIĄ'}: ${esc(capped.map(([name,v])=>name+' — '+v.capacityCappedMonths+'/12').join('; '))}. ${currentReportLocale.startsWith('en')?'Demand, revenue and variable costs were recalculated from available confirmed limits; service times remain assumptions unless separately measured.':'Sprzedaż, przychody i koszty zmienne przeliczono zgodnie z potwierdzonymi limitami; czas obsługi pozostaje szacunkiem do pomiaru.'}</div>`:'';})()+
  ((Array.isArray(base.streams)&&base.streams.length>1)?block('Czas realizacji według źródeł przychodu',table(['Źródło przychodu','Czas jednej realizacji'],base.streams.map(v=>[v.name,v.serviceMinutes?`${v.serviceMinutes} min (${currentReportLocale.startsWith('en')?'estimate':'szacunek'})`:(currentReportLocale.startsWith('en')?'Requires measurement':'Do pomiaru')]))):'')+
  (()=>{const english=currentReportLocale.startsWith('en'),rows=Array.isArray(base.streams)&&base.streams.length>1?base.streams:[{name:base.unit||'Sales',unitCostBreakdown:base.unitCostBreakdown,unitCost:base.unitCost,warrantyReservePerUnit:base.warrantyReservePerUnit}];
   const costNames=english?['Purchase / materials','Shipping','Platform / payment fees','Packaging','Other direct costs']:['Zakup / materiały','Wysyłka','Prowizje platform i płatności','Opakowanie','Pozostałe koszty bezpośrednie'];
   const parts=['purchase','shipping','platformFees','packaging','other'];
   const blocks=rows.filter(x=>x.unitCostBreakdown).map(x=>{
    const warranty=Number(x.warrantyReservePerUnit??(rows.length===1?base.warrantyReservePerUnit:0))||0;
    const detail=parts.map((key,i)=>[costNames[i],money(x.unitCostBreakdown[key])]);
    if(warranty>0)detail.push([english?'Warranty allowance (separate)':'Rezerwa gwarancyjna (osobno)',money(warranty)]);
    detail.push([english?'Total variable cost used by calculator':'Łączny koszt zmienny w kalkulatorze',money(Number(x.unitCost??base.unitCost))]);
    return block(x.name,table([english?'Cost component':'Składnik kosztu',english?'Per unit':'Na sztukę'],detail));
   }).join('');
   const audit=Array.isArray(base.costAudit)?base.costAudit:[];
   const localCostIssues={MATERIALS_FIXED_AND_VARIABLE:'Materiały mogą być policzone podwójnie jako koszt stały i jednostkowy. Rozdziel koszty przed użyciem prognozy.',VARIABLE_COST_IN_FIXED:'Koszty naliczane za zamówienie mogą znajdować się w kosztach stałych. Przed wykorzystaniem prognozy trzeba rozdzielić koszty stałe od zmiennych i sprawdzić, czy nic nie zostało naliczone podwójnie.',COST_BREAKDOWN_MISSING:'Brakuje rozbicia kosztu jednostkowego na zakup, wysyłkę, prowizje, pakowanie i pozostałe wydatki.',STOCK_UNIT_COUNT_MISSING:'Zapas początkowy ma wycenę, ale brak liczby sztuk. Nie można zweryfikować kosztu zakupu jednej sztuki.',STOCK_UNIT_COST_MISMATCH:'Koszt jednej sztuki z zapasu początkowego różni się od kosztu zakupu jednej sztuki w prognozie. Różnicę trzeba wyjaśnić przed oceną opłacalności.',STOCK_UNIT_COST_DIFFERENCE_EXPLAINED:'Podano wyjaśnienie rozbieżności kosztu pierwszej partii i kosztu jednostkowego. Wyjaśnienie nadal wymaga potwierdzenia.',STOCK_MULTIPLE_STREAMS:'Zapas początkowy obejmuje kilka źródeł przychodu. Trzeba rozdzielić ilości i ceny zakupu dla każdego z nich.',STOCK_UNIT_COST_UNKNOWN:'Brak danych pozwalających ustalić koszt zakupu przypadający na jedną sztukę.'};
   const explanations=audit.length?`<div class="warning"><strong>${english?'COST CONSISTENCY — VERIFY':'SPÓJNOŚĆ KOSZTÓW — DO WERYFIKACJI'}</strong>${bullets(audit.map(x=>english?x.message:localCostIssues[x.code]||'Sprawdź spójność pozycji kosztowych.'))}</div>`:'';
   const inv=base.inventory;const stockNote=inv&&Number(inv.initialStockCost)>0?`<p class="fineprint">${esc(english?'Initial inventory paid at startup: ':'Zapas opłacony na początku: ')}${esc(money(inv.initialStockCost))}${Number(inv.initialUnits)>0?' · '+esc(fmt(inv.initialUnits))+' '+(english?'units':'szt.')+' · '+esc(money(inv.initialStockCost/inv.initialUnits))+' '+(english?'per stocked unit':'za sztukę zapasu'):''}. ${esc(english?'Inventory paid at startup is not paid again as a cash expense when sold; replenishment is modelled separately.':'Zapas opłacony na starcie nie jest ponownie opłacany gotówką przy sprzedaży; uzupełnianie zapasów jest liczone osobno.')}</p>`:'';
   return (blocks?block(english?'Variable cost breakdown':'Rozbicie kosztu zmiennego',blocks):'')+stockNote+explanations;
  })()+
  block('Parametry obliczeń',genericPair(field('Jednostka sprzedaży',base.unit)+field('Cena średnia / jednostka',money(base.price))+field('Koszt zmienny / jednostka',money(base.unitCost)),field(currentReportLocale.startsWith('en')?'Initial monthly demand assumption (before launch constraints)':'Początkowe założenie miesięcznego popytu (przed ograniczeniami startu)',fmt(base.initialUnits))+field(currentReportLocale.startsWith('en')?'Forecast sales in month 1 — base case':'Prognozowana sprzedaż w miesiącu 1 — scenariusz realistyczny',fmt(scenarios.realistic?.monthly?.[0]?.units))+field('Założony miesięczny wzrost',notEmpty(base.growth)?(Number(base.growth)*100).toFixed(1)+'%':'—')+field('Wyjaśnienie',fp.rationale)))+
  `<p class="fineprint">${esc(currentReportLocale.startsWith('en')?'One-time startup expenses total: ':'Łączne jednorazowe koszty uruchomienia: ')}${esc(money(scenarios.realistic?.start))}. ${esc(currentReportLocale.startsWith('en')?'Monthly fixed overhead (separate): ':'Koszty stałe miesięczne (osobno): ')}${esc(money(scenarios.realistic?.fixed))}.</p>`+
  block('Koszty uruchomienia',table(['Pozycja','Kwota'],costRows(ledger.oneTimeStartup,labels.start)))+
  block('Stałe koszty miesięczne',table(['Pozycja','Kwota'],costRows(ledger.monthlyFixed,labels.fixed)))+
  (()=>{const limit=newSpendingLimit(fp);if(limit===null)return '';const en=currentReportLocale.startsWith('en');return `<p class="fineprint">${esc(en?`Maximum additional spending after planned startup: ${exactMoney(limit)}. Upper bound before other obligations; verify actual available cash before committing to any new expenditure.`:`Maksymalny dodatkowy wydatek po planowanych kosztach startowych: ${exactMoney(limit)}. Górna granica przed innymi zobowiązaniami; sprawdź rzeczywiste dostępne saldo przed nowym wydatkiem.`)}</p>`;})()+
  (()=>{const checks=additionalCostChecks(d,currentReportLocale.startsWith('en'));return checks.length?block(currentReportLocale.startsWith('en')?'Additional costs to validate before committing funds':'Dodatkowe koszty do sprawdzenia przed wydatkiem',bullets(checks)):'';})()+
  scenarioVisual(scenarios)+
  breakevenVisual(base)+
  block('Porównanie scenariuszy',table(['Scenariusz','Przychód / rok','Wynik operacyjny','Min. kapitał*',(currentReportLocale.startsWith('en')?'Cumulative net cash flow*':'Skumul. przepływ netto*')],finRows,'numeric'))+
  (scenarios.realistic?.monthly?block('Wykres scenariusza bazowego',financeChart(scenarios.realistic.monthly)):'')+
  monthly+
  (()=>{const budget=budgetForSnapshot(d);if(!budget)return '';const reserve=Math.max(0,Number(base.cashReserve)||0,Number(base.cashReserveFloor)||0),spendable=budget.amount-reserve,en=currentReportLocale.startsWith('en');return `<p class="fineprint">${esc(en?'Cumulative net cash flow starts at minus one-time startup expenses, not at the bank balance. Spendable closing cash = total budget minus protected reserve plus cumulative net cash flow. Do not subtract startup twice. Protected reserve is not spent.':'Skumulowany przepływ netto zaczyna się od ujemnych kosztów startowych, nie od salda rachunku. Dostępne saldo = cały budżet minus chroniona rezerwa plus skumulowany przepływ netto. Nie odejmuj kosztów startowych dwukrotnie. Rezerwa nie jest wydawana.')}</p>`+table([en?'Scenario':'Scenariusz',en?'Spendable cash after month 1':'Dostępne saldo po mies. 1',en?'Minimum spendable cash':'Minimalne dostępne saldo'],Object.entries(scenarioMap).map(([k,name])=>[name,money(Number.isFinite(scenarios[k]?.monthly?.[0]?.cumulative)?spendable+scenarios[k].monthly[0].cumulative:null),money(Number.isFinite(scenarios[k]?.minimumCapital)?spendable-scenarios[k].minimumCapital:null)]),'numeric');})()+
  (Number.isInteger(base.firstSaleWeek)&&base.firstSaleWeek>0?block(currentReportLocale.startsWith('en')?'First sale — forecast':'Pierwsza sprzedaż — prognoza',text(currentReportLocale.startsWith('en')?`Forecast first sale: week ${base.firstSaleWeek}; not a confirmed booking. Defer sales until readiness requirements are fulfilled.`:`Prognozowana pierwsza sprzedaż: tydzień ${base.firstSaleWeek}; nie jest to potwierdzone zamówienie. Przesuń sprzedaż, jeżeli warunki gotowości nie zostały spełnione.`)):'')+
  (base.monthsBeforeFirstSale>0?block('Wydatki przed pierwszą sprzedażą',text((currentReportLocale.startsWith('en')?'Estimated months before the first sale: ':'Szacunkowa liczba miesięcy przed pierwszą sprzedażą: ')+base.monthsBeforeFirstSale+'. '+(currentReportLocale.startsWith('en')?'Fixed operating costs accrue from the first month.':'Koszty stałe są naliczane już od pierwszego miesiąca.'))):'')+
  genericPair(block('Założenia i ograniczenia',bullets(fp.assumptions)+field('Zasoby',base.assetAdvice)),block('Do weryfikacji przed inwestycją',bullets(fp.checks)))+
  `<p class="fineprint">* Uproszczony przepływ gotówki bez podatków, terminów płatności i finansowania. Zapas opłacony na starcie nie jest ponownie opłacany w miesiącu sprzedaży, jeśli model ma potwierdzony podział magazynu; późniejsze zakupy pokrywa symulacja. Prognozowana sezonowość i rezerwy gwarancyjne są szacunkowe. Min. kapitał jest wynikiem symulacji, nie rekomendacją inwestycyjną.</p>`);
 const weeks=Array.isArray(lp.weeks)?lp.weeks:[];
 const c8=chapter(8,'BUSINESS LAUNCH',currentReportLocale.startsWith('en')?`${lp.periodWeeks||lp.weeks?.length||12}-week implementation roadmap, resources and readiness checks.`:`${lp.periodWeeks||lp.weeks?.length||12} tygodni działań, zasoby i kontrola gotowości przed startem.`,
  roadmapVisual(weeks,lp.phases)+
  block('Trzy fazy',(lp.phases||[]).map((ph,i)=>`<article class="content-card"><div class="tagline">FAZA ${i+1} · TYGODNIE ${i*Math.ceil((lp.periodWeeks||12)/3)+1}–${Math.min(lp.periodWeeks||12,(i+1)*Math.ceil((lp.periodWeeks||12)/3))}</div><h4>${esc(ph.title)}</h4>${text(ph.desc)}${field('Oczekiwany rezultat',ph.goal)}</article>`).join(''))+
  block('Harmonogram tygodniowy',weeks.map(w=>`<article class="week"><div class="tagline">TYDZIEŃ ${esc(w.week)}</div><h4>${esc(w.title)}</h4>${text(w.objective)}${bullets(w.tasks)}${field('Rezultat do sprawdzenia',w.deliverable)}${field('Zależność',taskDependency(w.dependency))}</article>`).join('')||text('Wersja demonstracyjna pokazuje tylko zarys faz.'))+
  genericPair(block('Lista przedstartowa',bullets(lp.prelaunch)),block('Formalności i ryzyka',text(!(d.businessCountry||d.meta?.businessCountry)&&/\b(?:HMRC|IRS|ZUS|KRS|Companies House|Gewerbeamt|US sales tax)\b/i.test(String(lp.formal||''))?(currentReportLocale.startsWith('en')?'Check the registration and tax requirements in the country where the business will actually operate. The country has not yet been specified.':'Sprawdź wymogi rejestracyjne i podatkowe w kraju faktycznego prowadzenia działalności. Kraj nie został jeszcze wskazany.'):lp.formal)+bullets(lp.risks)))+
  block('Lista kontrolna',table(['Obszar','Co należy sprawdzić'],(lp.checklist||[]).map(x=>Array.isArray(x)?x:[x.name,x.desc])))+
  block('Zasoby',table(['Rodzaj zasobu','Opis'],(lp.resources||[]).map(x=>Array.isArray(x)?x:[x.name,x.desc])))+
  block('Pierwszy krok',text(lp.startingAdvice)));
 const reality=deep.reality?.report||{},opt=deep.optimization?.report||{},guide=deep.guide?.report||{};
 const c9=chapter(9,'REALITY CHECK','Audyt wykonalności: co może nie zadziałać i co sprawdzić.',
   block('Wniosek',text(reality.headline)+text(reality.summary),'feature-panel')+
   (()=>{const en=currentReportLocale.startsWith('en'),keys=['pessimistic','realistic','optimistic'],baseCase=scenarios.realistic;
    if(!baseCase||!keys.every(k=>Array.isArray(scenarios[k]?.monthly)&&scenarios[k].monthly.length===12&&['revenue','operating','cumulative'].every(m=>Number.isFinite(scenarios[k][m]))))return '';
    const names=en?['Conservative','Base case','Optimistic']:['Ostrożny','Realistyczny','Optymistyczny'];
    const rows=keys.map((k,i)=>{const sc=scenarios[k],gap=fp.financialGuard?.scenarios?.[k]?.totalFundingShortfall??fp.financialGuard?.scenarios?.[k]?.fundingGap;return [names[i],exactMoney(sc.revenue),exactMoney(sc.operating),exactMoney(sc.cumulative),Number.isFinite(gap)?exactMoney(gap):'—',fmt(Math.max(...sc.monthly.map(r=>Number(r.units)||0)))];});
    const conclusion=en?`Base case: ${baseCase.operating>=0?'the projected operating result is non-negative':'the projected operating result is negative'}. ${baseCase.cumulative>=0?'The forecast recovers the initial cash expenditure within the 12-month horizon.':'The forecast does not recover the initial cash expenditure within 12 months.'} ${Number.isInteger(baseCase.firstCashPositive)?`Projected cumulative cash flow first becomes non-negative in month ${baseCase.firstCashPositive}.`:''} These are calculated estimates, not guaranteed demand or take-home income. Operating result excludes initial investment; cumulative cash flow includes it. Check taxes, founder compensation and payment timing separately where not modelled.`:`Scenariusz realistyczny: ${baseCase.operating>=0?'prognozowany wynik operacyjny jest nieujemny':'prognozowany wynik operacyjny jest ujemny'}. ${baseCase.cumulative>=0?'Prognoza odzyskuje początkowe wydatki gotówkowe w okresie 12 miesięcy.':'Prognoza nie odzyskuje początkowych wydatków gotówkowych w ciągu 12 miesięcy.'} ${Number.isInteger(baseCase.firstCashPositive)?`Skumulowany przepływ gotówki po raz pierwszy jest nieujemny w miesiącu ${baseCase.firstCashPositive}.`:''} To szacunki z kalkulatora, nie gwarancja popytu ani dochód do kieszeni. Wynik operacyjny nie uwzględnia nakładu początkowego, który jest uwzględniony w przepływie skumulowanym. Zweryfikuj podatki, wynagrodzenie właściciela i terminy płatności, jeżeli nie ujęto ich w modelu.`;
    const cap=base.confirmedCapacity,capText=cap?.unitsPerWeek? (en?`Confirmed weekly limit: ${cap.unitsPerWeek} transactions. Forecasts use four-week months and the approved duration per transaction.`:`Potwierdzony limit tygodniowy: ${cap.unitsPerWeek} transakcji. Prognozy wykorzystują czterotygodniowe miesiące i zatwierdzony czas transakcji.`):'';
    return block(en?'Financial reality — current approved scenarios':'Wykonalność finansowa — aktualne zatwierdzone scenariusze',table(en?['Scenario','12-month revenue','Operating result','Cumulative cash flow','Funding gap','Peak units/month']:['Scenariusz','Przychód 12 mies.','Wynik operacyjny','Przepływ skumul.','Luka finansowania','Maks. jednostek/mies.'],rows,'numeric')+text(conclusion)+(capText?text(capText):''));})()+
   ((reality.findings||[]).length?block('Rejestr ryzyk',table(['Priorytet','Ryzyko','Jak sprawdzić'],reality.findings.map(f=>[f.severity==='high'?'Wysoki':f.severity==='medium'?'Średni':'Niższy',f.issue||'Do ustalenia',f.action||'Do ustalenia'])),'longtable'):'')+
   block('Ryzyka i sprzeczności',(reality.findings||[]).map(f=>`<article class="content-card"><div class="tagline">${esc(f.severity==='high'?'WYSOKI PRIORYTET':f.severity==='medium'?'DO SPRAWDZENIA':'OBSZAR DO ROZWAŻENIA')}</div><h4>${esc(f.issue)}</h4>${field('Podstawa oceny',f.evidence)}${field('Sposób weryfikacji',f.action)}</article>`).join(''))+
   block('Najbliższe kroki',bullets(reality.nextSteps)));
 const c10=chapter(10,'BUSINESS OPTIMIZATION','Jak ograniczyć straty, zwiększyć wykonalność i poprawić plan.',
   block('Wniosek',text(opt.headline)+text(opt.summary)+field('Rentowność',opt.profitability),'feature-panel')+
   ((opt.levers||[]).length?block('Priorytety optymalizacji',table(['Zmiana','Sposób testu','Kompromis'],opt.levers.map(l=>[l.change||'—',l.test||'Do ustalenia',l.tradeoff||'Do ustalenia'])),'longtable'):'')+
   block('Propozycje do przetestowania',(opt.levers||[]).map(l=>`<article class="content-card"><h4>${esc(l.change)}</h4>${field('Dlaczego',l.why)}${field('Jak przetestować',l.test)}${field('Koszt / kompromis',l.tradeoff)}</article>`).join(''))+
   block('Granice analizy',bullets(opt.constraints)));
 const c11=chapter(11,'EXECUTION GUIDE','Praktyczna instrukcja przejścia od planu do działania.',
   block('Kierunek działania',text(guide.headline)+text(guide.summary)+field('Pierwszy krok',guide.firstAction),'feature-panel')+
   block(currentReportLocale.startsWith('en')?'Mandatory checks before customer intake':'Warunki przed przyjęciem pierwszego zlecenia',bullets(guide.readinessChecklist||launchReadinessChecklist(d)))+
   block('Jak wykonać kolejne zadania',(guide.steps||[]).map((x,i)=>`<article class="week"><div class="tagline">KROK ${String(i+1).padStart(2,'0')}</div><h4>${esc(x.title)}</h4>${notEmpty(x.how)?`<div class="field"><small>${esc(currentReportLocale.startsWith('en')?'How to do it':'Jak to zrobić')}</small><div class="field-body">${instructionList(x.how)}</div></div>`:''}${field('Co powinno powstać',x.result)}${field('Co potrzebne wcześniej',taskDependency(x.dependsOn))}</article>`).join(''))+
   block('Punkty kontrolne',bullets(guide.checkpoints)));
 const appendix=chapter('A','ŹRÓDŁA I ZASTRZEŻENIA','Jak należy korzystać z raportu.',
  block('Charakter dokumentu',text('Raport łączy odpowiedzi klienta oraz robocze propozycje DROP LAB. AI może popełniać błędy. Raport ma charakter informacyjny i edukacyjny, nie gwarantuje sukcesu i nie stanowi porady inwestycyjnej, finansowej, prawnej, podatkowej ani księgowej. Informacje, źródła i prognozy wymagają niezależnej weryfikacji przed podjęciem decyzji.')+text((currentReportLocale.startsWith('en')?'Prepared: ':'Data przygotowania: ')+displayDate(d.meta?.generatedAt)))+
  block(currentReportLocale.startsWith('en')?'Declared resources and ownership':'Zadeklarowane zasoby i własność',
   field(currentReportLocale.startsWith('en')?"Founder's statement":'Deklaracja właściciela',idea.answers?.existing_resources?.value)+
   (declaredResourceStatements(d).length?block(currentReportLocale.startsWith('en')?'Resources confirmed in the interview':'Zasoby potwierdzone w wywiadzie',bullets(declaredResourceStatements(d).map(x=>x.text))):'')+
   text(currentReportLocale.startsWith('en')?'Only the founder’s explicitly declared resources are treated as confirmed. Resources suggested in the business model are hypotheses until checked against this declaration; they must not be automatically removed from startup costs.':'Za potwierdzone uznaje się wyłącznie zasoby jednoznacznie zadeklarowane przez klienta. Zasoby zaproponowane przez AI stanowią hipotezy do weryfikacji, a nie podstawę do automatycznego odjęcia kosztów startowych.'))+
  block('Ograniczenia analizy rynku i źródła',bullets(r.limitations,'Źródła nie potwierdzają jeszcze wszystkich założeń.')+(sourceRows.length?table(['#','Źródło','Adres'],sourceRows):text('Brak zapisanych zewnętrznych źródeł. Analiza zawiera hipotezy do weryfikacji.')))+
  block('Powiązanie twierdzeń ze źródłami',sourceClaims.length?table(['Sekcja','Twierdzenie','Powiązany wynik wyszukiwarki','Adres'],sourceClaims,'longtable')+text('Dopasowanie oparte na fragmencie wyniku wyszukiwania. Nie zastępuje otwarcia i sprawdzenia źródła.') : text('Brak wiarygodnych powiązań poszczególnych twierdzeń ze źródłami. Powyższa bibliografia nie jest dowodem dla każdego zdania.'))+
  (warningLines.length?block('Kontrola brakujących założeń',bullets(warningLines),'longtable'):'')+
  (['deterministic-only','final-judge-v2'].includes(d.finalValidation?.method)?block(currentReportLocale.startsWith('en')?'Final validation':'Końcowa weryfikacja',text(d.finalValidation.method==='final-judge-v2'?(currentReportLocale.startsWith('en')?'The report underwent an initial independent review, a critical-error review when needed, and bounded chapter refinement. Automated arithmetic and consistency checks remain authoritative. Recommendations are estimates to validate before implementation.':'Raport przeszedł początkową niezależną ocenę, w razie potrzeby kontrolę błędów krytycznych oraz ograniczone dopracowanie rozdziałów. Kontrole obliczeń i spójności pozostają rozstrzygające. Zalecenia wymagają weryfikacji przed wdrożeniem.'):(currentReportLocale.startsWith('en')?'The final export uses automated consistency and arithmetic checks, not a separate AI review of the entire PDF. Stage recommendations remain estimates to validate before implementation.':'Eksport końcowy wykorzystuje automatyczne kontrole spójności i obliczeń, a nie osobną ocenę całego PDF przez AI. Zalecenia etapów pozostają szacunkami wymagającymi weryfikacji przed wdrożeniem.'))+(d.finalValidation.pendingStages?.length?text((currentReportLocale.startsWith('en')?'Upstream data changed; recheck dependent recommendations in stages ':'Dane wcześniejszych etapów uległy zmianie; zweryfikuj zależne zalecenia w etapach ')+d.finalValidation.pendingStages.map(n=>String(n).padStart(2,'0')).join(', ')+(currentReportLocale.startsWith('en')?'. Current calculations in stage 07 take precedence over earlier projections. Do not commit funds on the basis of superseded estimates.':'. Aktualne obliczenia etapu 07 mają pierwszeństwo przed wcześniejszymi prognozami. Nie wydawaj środków na podstawie nieaktualnych szacunków.')):'')):'')+
  block('Pochodzenie treści',(()=>{const rows=[['01',currentReportLocale.startsWith('en')?'Founder answers':'Odpowiedzi klienta'],['02',reviewedMode(market.analysis?.mode,market.analysis?.review)],['03',reviewedMode(model.mode,model.review)],['04',reviewedMode(product.mode,product.review)],['05',brand.aiResult?reviewedMode('gemini',brand.review):(currentReportLocale.startsWith('en')?'Founder input / demonstration':'Projekt własny / demo')],['06',reviewedMode(ms.mode,ms.review)],['07',reviewedMode(fin.mode,fin.review)],['08',reviewedMode(launch.mode,launch.review)],['09',reviewedMode(deep.reality?.mode,deep.reality?.review)],['10',reviewedMode(deep.optimization?.mode,deep.optimization?.review)],['11',reviewedMode(deep.guide?.mode,deep.guide?.review)]];return table(['Etap','Zapisany tryb','Etap','Zapisany tryb'],rows.slice(0,6).map((r,i)=>[...r,...(rows[i+6]||['',''])]),'provenance-compact');})()));
 const insightData={
  1:[idea.answers?.idea_description?.value,idea.answers?.idea_goal?.value],
  2:[r.opportunity?.summary,r.limitations?.[0]],
  3:[model.sections?.revenue,model.aiAssumptions?.[0]],
  4:[prod.description,firstValue(prod.tasks?.[0])],
  5:[brand.aiPositioning,null],
  6:[strategy.acquisition,firstValue(strategy.setup?.[0])],
  7:[fp.rationale,firstValue(fp.checks?.[0])],
  8:[lp.startingAdvice,firstValue(lp.prelaunch?.[0])],
  9:[reality.headline,firstValue(reality.nextSteps?.[0])],
  10:[opt.headline,firstValue(opt.levers?.[0])],
  11:[guide.headline,guide.firstAction]
 };
 const chapterList=[c1,c2,c3,c4,c5,c6,c7,c8,...(deep.reality?.report?[c9]:[]),...(deep.optimization?.report?[c10]:[]),...(deep.guide?.report?[c11]:[]),appendix];
 return chapterList.map(section=>{
  const id=section.match(/^<section class="chapter" id="chapter-(\d+)"/);
  if(['deterministic-only','final-judge-v2'].includes(d.finalValidation?.method)&&id&&d.finalValidation.pendingStages?.includes(Number(id[1]))){
   const warning=currentReportLocale.startsWith('en')?'Recheck these recommendations against the updated earlier stages, especially the current financial scenarios in stage 07, before committing funds or accepting orders.':'Przed wydaniem środków lub przyjmowaniem zamówień zweryfikuj te zalecenia na podstawie aktualnych wcześniejszych etapów, zwłaszcza scenariuszy finansowych w etapie 07.';
   section=section.replace(/(<div class="chapter-heading">[\s\S]*?<\/div><\/div>)/,whole=>whole+`<div class="warning">${esc(warning)}</div>`);
  }
  const m=section.match(/^<section class="chapter" id="chapter-(\d+)">/);
  if(!m)return section;
  const item=insightData[Number(m[1])]||[];
  return section.replace(/(<div class="chapter-heading">[\s\S]*?<\/div><\/div>)/,(whole)=>whole+insightBlock(item[0],item[1]));
 });
}
function previewText(v,max=240){return brief(v,max);}
function makeExecutive(payload){
 const p=payload||{},i=p.idea||{},m=p.model||{},b=p.brand||{},f=globalThis.DLFinancialContract.normalizeFundingBaseline(p.finance?.plan||{}),deep=p.deepStages||{};
 const ideaText=i.answers?.idea_description?.value;
 const headlines=[
  ['01','POMYSŁ',ideaText||p.meta?.name],
  ['02','MODEL',m.sections?.revenue||m.sections?.pricing],
  ['03','MARKA',b.name|| (currentReportLocale.startsWith('en')?'Brand name to be decided':'Nazwa marki do ustalenia')],
 ];
 const checkpoints=[...(deep.reality?.report?.nextSteps||[]),...(deep.guide?.report?.checkpoints||[])].filter(notEmpty).slice(0,4);
 const steps=(deep.guide?.report?.steps||[]).filter(x=>notEmpty(x.title)).slice(0,3);
 const fin=f.scenarios?.realistic;
 return `<section class="executive" aria-label="Raport w skrócie">
  <div class="chapter-top"><span>DROP LAB / TWOJA DROGA</span><span>RAPORT W SKRÓCIE</span></div>
  <div class="executive-hero"><span class="eyebrow">EXECUTIVE OVERVIEW</span><h2>Najważniejsze informacje.<br><em>W jednym miejscu.</em></h2><p>Krótka orientacja przed szczegółowymi analizami. Informacje poniżej pochodzą z zapisanych etapów projektu.</p></div>
  ${notEmpty(deep.reality?.report?.headline)?`<div class="executive-verdict"><small>GŁÓWNY WNIOSEK Z AUDYTU</small><p>${esc(brief(deep.reality.report.headline,245))}</p><span>${esc(brief(deep.reality.report.summary,255))}</span></div>`:''}
  <div class="overview-grid">${headlines.map(([n,h,v])=>`<div class="overview-card"><span>${n} / ${esc(h)}</span>${readableText(previewText(v))}</div>`).join('')}</div>
  ${notEmpty(fin?.revenue)||notEmpty(fin?.operating)||notEmpty(fin?.minimumCapital)?`<div class="overview-label">SCENARIUSZ BAZOWY · SZACUNKI</div><div class="stats">
     <div class="stat"><small>Przychód / 12 mies.</small><strong>${esc(money(fin?.revenue))}</strong><span>Wartość szacunkowa</span></div>
     <div class="stat"><small>Wynik operacyjny</small><strong>${esc(money(fin?.operating))}</strong><span>Bez pełnych podatków</span></div>
     <div class="stat"><small>Min. kapitał*</small><strong>${esc(money(fin?.minimumCapital))}</strong><span>Model uproszczony</span></div></div>`:''}
  ${steps.length?`<div class="overview-label">PIERWSZE DZIAŁANIA</div>${table(['Kolejność','Zadanie','Rezultat'],steps.map((v,k)=>[String(k+1).padStart(2,'0'),v.title,v.result||'Do ustalenia']))}`:''}
  ${checkpoints.length?`<div class="overview-label">CO WARTO SPRAWDZIĆ</div><div class="overview-checks">${bullets(checkpoints)}</div>`:''}
  <p class="overview-disclaimer">* Syntetyczna strona orientacyjna. Wszystkie szacunki i propozycje wymagają weryfikacji w odpowiednich rozdziałach.</p>
 </section>`;
}
export function createReportHTML(payload,{tocPageNumbers={}}={}){
 const currencyCheck=assertCurrencyMatchesBudget(payload?.finance?.plan,payload);
 if(!currencyCheck.valid)throw Error('B016: Financial report currency '+currencyCheck.actual+' does not match confirmed budget '+currencyCheck.budget.currency+'. PDF export blocked.');
 const reportLanguage=(payload?.meta?.language||payload?.language||payload?.idea?.language)==='en'?'en':'pl';
 currentReportLocale=reportLanguage==='en'?'en-GB':'pl-PL';
 const chosenCurrency=String(payload?.finance?.plan?.currency||'PLN').toUpperCase();
 currentReportCurrency=/^[A-Z]{3}$/.test(chosenCurrency)?chosenCurrency:'PLN';
 const meta=payload?.meta||{},brand=payload?.brand||{};
 const unknown=v=>!notEmpty(v)||/^(nie określono|do ustalenia|brak danych|brak|unknown|n\/a|—)$/i.test(clean(v));
 const projectName=[meta.name,brand.name,payload?.product?.draft?.name,'Projekt biznesowy'].find(v=>!unknown(v));
 const name=clean(projectName).slice(0,160);
 const region=unknown(meta.region)?'':clean(meta.region).slice(0,160);
 const businessCountry=clean(payload?.businessCountry||meta.businessCountry||'').slice(0,160);
 const sections=makeSections(payload||{});
 const date=new Intl.DateTimeFormat(currentReportLocale,{dateStyle:'long'}).format(new Date(meta.generatedAt||Date.now()));
 const coverLogo=/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(brand.logoData||'')?`<img class="cover-logo" src="${brand.logoData}" alt="Logo klienta">`:'';
 const contents=['Idea Discovery','Market Intelligence','Business Model','Product Development','Brand Development','Marketing Strategy','Financial Planning','Business Launch',...(payload?.deepStages?.reality?.report?['Reality Check']:[]),...(payload?.deepStages?.optimization?.report?['Business Optimization']:[]),...(payload?.deepStages?.guide?.report?['Execution Guide']:[]),'Źródła i zastrzeżenia'];
 const html=`<!doctype html><html lang="${reportLanguage}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(name)} — Complete Business Blueprint</title><style>
 :root{color-scheme:light;--ink:#20201e;--muted:#6d6b63;--gold:#987548;--pale:#f5f2ea;--border:#dedbd2;--dark:#1c211f}
 *{box-sizing:border-box}body{margin:0;background:#ddd9d0;color:var(--ink);font:13px/1.58 "Segoe UI",Arial,sans-serif}h1,h2,h3,h4{line-height:1.23;overflow-wrap:anywhere}h1{font-size:43px;margin:13px 0 18px;letter-spacing:-1.5px}h2{font-size:28px;margin:8px 0 8px;letter-spacing:-.9px}h3{font-size:14px;margin:0 0 12px;color:#423b30}h4{font-size:13px;margin:0 0 7px}p{margin:6px 0 12px;white-space:normal;overflow-wrap:anywhere}small{font-size:9px}ul{margin:7px 0 0;padding-left:19px}li{margin:0 0 6px;overflow-wrap:anywhere}b,strong{color:#2c2a25}a{color:var(--gold)}.muted{color:var(--muted)}
 .toolbar{position:sticky;top:0;z-index:5;padding:12px 24px;background:#121716;color:white;display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:12px}.toolbar strong{color:#edcf9a}.toolbar button{background:#bd9b64;color:#161513;border:0;border-radius:7px;padding:11px 17px;cursor:pointer;font-weight:800}.paper{width:210mm;max-width:100%;margin:20px auto;background:white;padding:18mm 17mm 20mm;box-shadow:0 14px 50px #0002;min-height:297mm}
 .cover{min-height:258mm;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(circle at 95% 3%,#ad865c33 0%,transparent 35%),var(--dark);color:#f8f5eb;margin:-18mm -17mm -20mm;padding:25mm 20mm}.cover h1{color:#f8f5eb;font-size:46px;max-width:150mm}.cover h1 em{font-style:normal;color:#d5b27a}.cover .kicker,.cover .edition{letter-spacing:.24em;font-size:11px;color:#d5b27a;font-weight:800}.cover-brand{border-left:3px solid #ba965c;padding-left:20px;margin-top:34mm}.cover-brand h2{font-size:26px;color:white;margin-top:16px}.cover-brand p{color:#c2c9c0}.cover-logo{max-width:90px;max-height:70px;object-fit:contain;background:white;padding:6px;border-radius:9px}.cover-foot{display:flex;justify-content:space-between;align-items:end;border-top:1px solid #796d5c;padding-top:18px;color:#c6c6bd;font-size:11px}
 .toc{break-before:page;margin-top:38px}.toc-row{display:flex;gap:12px;border-bottom:1px solid var(--border);padding:10px 0;align-items:center}.toc-row b{color:var(--gold);width:33px}.toc-row span{font-weight:600}.toc .intro{font-size:14px;color:var(--muted);max-width:130mm}
 .chapter{break-before:page;margin-top:0}.chapter-top{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #bda16d;padding-bottom:10px;font-size:9px;color:var(--gold);letter-spacing:.11em;font-weight:800}.chapter-lead{font-size:13px;color:var(--muted);margin-bottom:23px}.panel{border:1px solid var(--border);background:#fff;padding:14px 16px;border-radius:7px;margin:0 0 12px;min-width:0;overflow-wrap:anywhere;break-inside:avoid-page}.panel:has(.table-container),.panel.longtable,.panel:has(.content-card),.panel:has(.week){break-inside:auto}.panel h3{border-bottom:1px solid var(--border);padding-bottom:9px}.panel .panel{background:#faf9f6}.twocol{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.quad{display:grid;grid-template-columns:1fr 1fr;gap:10px}.quad .panel{margin:0}.field{margin:0 0 12px;break-inside:avoid-page}.field small{display:block;text-transform:uppercase;letter-spacing:.1em;color:var(--gold);font-weight:800;margin-bottom:3px}.field div{overflow-wrap:anywhere}.keyline{border-bottom:1px solid var(--border);padding:9px 0}.keyline:last-child{border:0}
 .table-container{overflow:visible}table{border-collapse:collapse;width:100%;font-size:10.5px;text-align:left;table-layout:auto}th{background:#242b29;color:#faf6ea;font-weight:700}th,td{padding:8px 7px;border-bottom:1px solid #dedbd4;text-align:left;vertical-align:top;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid-page}table.numeric td:not(:first-child){white-space:nowrap;font-size:9px}.fineprint{font-size:10px;color:#6c6a62}.warning{background:#f7f0e1;border-left:4px solid #ad874b;padding:15px;color:#59472b;margin:0 0 16px;break-inside:avoid-page}.brand-banner{background:#192222;color:#fff;border-radius:10px;display:flex;align-items:center;gap:20px;padding:24px;margin-bottom:15px;break-inside:avoid-page}.brand-banner h3{font-size:24px;color:white;margin:0 0 6px}.brand-banner small{color:#c8ab7b;letter-spacing:.12em}.brand-banner .logo{max-height:80px;max-width:90px;object-fit:contain;background:white;padding:8px;border-radius:7px}.brand-banner p{color:#e9e5dc}.swatches{display:flex;gap:10px;flex-wrap:wrap}.swatch{display:flex;flex-direction:column;font-size:10px}.swatch i{height:37px;width:72px;border-radius:4px;border:1px solid #aaa}.swatch small{color:#6c6b67}.visual-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}.visual-grid figure{margin:0;break-inside:avoid-page}.visual-grid img{width:100%;max-height:150px;object-fit:cover;border-radius:5px}.visual-grid figcaption{font-size:9px;color:#6d6a61}
 .tagline{color:#a58048;letter-spacing:.1em;font-size:9px;font-weight:850;margin-bottom:7px}.content-card,.week{background:var(--pale);padding:13px;border-left:3px solid #b69660;margin-bottom:11px;break-inside:avoid-page}.content-card .field{margin:9px 0}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}.stat{padding:14px;background:var(--dark);color:white;border-radius:7px}.stat small{display:block;color:#d6b780}.stat strong{display:block;color:white;font-size:17px;margin-top:7px}.stat span{font-size:10px;color:#ddd6ca}.finance-graph{margin:0;break-inside:avoid-page}.finance-graph svg{width:100%;height:auto}.finance-graph figcaption{font-size:10px;text-align:center;color:#6f675f}.dot{display:inline-block;height:8px;width:8px;border-radius:2px;margin-left:12px}.dot.gold{background:#c5a366}.dot.slate{background:#606d77}
 .ending{border-top:1px solid var(--border);margin-top:22px;padding-top:12px;font-size:9px;color:#757268}.print-only{display:none}
 @page{size:A4;margin:16mm 14mm 16mm 14mm;@bottom-left{content:"DROP LAB · PREMIUM EDITION";font-size:8pt;color:#827b70}@bottom-right{content:counter(page);font-size:8pt;color:#827b70}}
 @media print{body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.toolbar{display:none!important}.paper{width:auto;max-width:none;box-shadow:none;margin:0;padding:0;min-height:0}.cover{margin:-16mm -14mm 0;padding:25mm 19mm;height:265mm;min-height:265mm;break-after:page;page-break-after:always}.toc{margin-top:0;break-before:page}.chapter{break-before:page;orphans:3;widows:3}.print-only{display:block}.panel{box-shadow:none}.brand-banner,.stats,.warning,.finance-graph{break-inside:avoid-page}}
 @media(max-width:670px){.paper{padding:20px;min-height:0}.cover{padding:40px 26px;margin:-20px}.cover h1{font-size:32px}.twocol,.quad,.stats{grid-template-columns:1fr}.toolbar{align-items:flex-start}.toc{margin-top:0}}

 /* V4.3 - editorial hierarchy / tables / readable report */
 :root{--gold:#aa8855;--gold-light:#d3b681;--pale:#f8f6f2;--border:#e7e3dc;--dark:#161919;--ink:#222321;--muted:#676b6a}
 body{font-size:13.3px;line-height:1.63}
 .paper{padding:18mm 18mm 19mm}
 p{margin:7px 0 10px;line-height:1.6;hyphens:auto;orphans:3;widows:3}
 h2{font-size:26px;line-height:1.16}h3{font-size:13px;letter-spacing:.012em}h4{font-size:12.5px}
 .chapter-top{padding:0 0 11px;border-bottom:1px solid #b29a75;color:#897450;font-size:9px;letter-spacing:.13em}
 .chapter-heading{display:flex;gap:16px;align-items:flex-start;margin:19px 0 22px;break-inside:avoid-page}
 .chapter-index{min-width:56px;height:56px;border:1px solid #cfb78b;color:#896a3b;display:flex;align-items:center;justify-content:center;font:700 24px/1 Georgia,serif;background:#f8f5ed}
 .chapter-heading h2{margin:0 0 7px;letter-spacing:-.35px}.chapter-lead{margin:0;color:#7b7c77;font-size:12px}
 .panel{border:0;border-bottom:1px solid #e7e3dd;border-radius:0;padding:11px 0 15px;margin-bottom:11px;background:white;break-inside:auto}
 .panel h3{color:#38342d;font-size:12px;letter-spacing:.035em;margin:0 0 12px;padding:0 0 8px;border-bottom:1px solid #e8e3d9;break-after:avoid-page}
 .panel h3:before{content:"";display:inline-block;width:15px;height:2px;background:#b89c6e;margin:0 9px 3px 0}
 .panel .panel{border:1px solid #e7e1d5;border-radius:5px;padding:11px 12px;background:#faf9f6}
 .panel.feature-panel{padding:16px 18px;background:#f6f2e8;border-left:3px solid #b49a6b;border-bottom:0;margin-bottom:16px;break-inside:avoid-page}
 .twocol,.quad{gap:14px}.twocol > .panel,.quad > .panel{min-width:0}
 .field{margin-bottom:13px;break-inside:auto}.field small{font-size:9px;color:#927344;letter-spacing:.11em}
 .field-body p{margin:2px 0 7px}.panel > p:first-of-type{margin-top:0}
 .smart-list{margin:6px 0 9px;padding-left:18px}.smart-list li{padding:0 0 2px 3px;line-height:1.55;margin:0 0 6px}
 .smart-list li::marker{color:#af8d59}.text-subhead{color:#615239;font-size:12px;margin:13px 0 5px}
 .table-container{margin:11px 0 7px;border:1px solid #e2ddd5;border-radius:6px;overflow:visible}
 table{border-collapse:collapse;table-layout:fixed;width:100%;font-size:11.1px;line-height:1.48}
 th{background:#242827;color:#f6f0e5;padding:10px 9px;font-size:9px;font-weight:750;letter-spacing:.03em}
 td{padding:9px 9px;border-bottom:1px solid #e6e1d7;vertical-align:top;overflow-wrap:anywhere;word-break:normal}
 tbody tr:nth-child(even){background:#f7f6f3}tbody tr:last-child td{border-bottom:0}
 .no-data{font-style:italic;color:#777}.longtable tr{break-inside:auto}
 table.numeric{font-size:9.6px}table.numeric th,table.numeric td{padding:7px 5px}table.numeric td:not(:first-child){font-size:9.6px;white-space:normal;text-align:right;font-variant-numeric:tabular-nums}
 .stats{gap:9px}.stat{padding:15px 13px;border-radius:4px;background:#212625}.stat strong{font-size:16px;line-height:1.3}
 .content-card,.week{background:#faf8f2;border:1px solid #eee7db;border-left:3px solid #bb9b64;border-radius:3px;padding:14px 16px;margin-bottom:10px;break-inside:auto}
 .content-card h4,.week h4{break-after:avoid-page}.content-card .field,.week .field{break-inside:auto}
 .warning{border-left:3px solid #b28c52;background:#f9f2e4;padding:13px 15px}
 .cover{background:linear-gradient(140deg,#111313 5%,#1e2423 65%,#262b28 100%);position:relative;overflow:hidden}
 .cover:before{content:"";position:absolute;right:-35mm;top:6mm;width:145mm;height:145mm;border:1px solid #be9f6640;transform:rotate(36deg);box-shadow:0 0 0 25px #b09a6820,0 0 0 54px #be9f660a;pointer-events:none}
 .cover:after{content:"";position:absolute;left:25mm;bottom:68mm;width:120mm;height:1px;background:linear-gradient(90deg,#c0a06b,transparent);pointer-events:none}
 .cover-mark{display:block;margin:0 0 18px}.cover .kicker{font-size:9px;letter-spacing:.3em}.cover h1{font-size:48px;letter-spacing:-1.8px;line-height:1.09}.cover h1 em{color:#d2b580}
 .cover-brand{margin-top:37mm;position:relative;z-index:1}.cover .edition{font-size:10px}
 .toc h2{margin:20px 0 8px}.toc-row{padding:9px 8px 9px 3px}.toc-row:nth-child(2n){background:#f8f7f4}
 .toc .toc-row{color:#353533;text-decoration:none}.toc-arrow{margin-left:auto;color:#b3955b}.toc-group{font-size:9px;color:#ad8852;font-weight:800;letter-spacing:.16em;margin-top:16px;margin-bottom:3px}.toc-group:first-child{margin-top:5px}
 .executive{break-before:page;min-height:0}
 .executive-hero{margin:22px 0 16px}.executive-hero .eyebrow,.overview-label{font-size:9px;font-weight:800;letter-spacing:.16em;color:#a07d48}
 .executive-hero h2{font-size:31px;line-height:1.17;margin:7px 0 12px}.executive-hero h2 em{font-style:normal;color:#a88857}
 .executive-hero p{font-size:12px;color:#74736e;max-width:136mm}
 .overview-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:17px 0 21px}
 .overview-card{background:#f8f5ee;border-top:3px solid #b79a6a;padding:15px 12px;min-height:110px;overflow-wrap:anywhere}
 .overview-card span{font-size:9px;letter-spacing:.09em;color:#9a7e55;font-weight:800;display:block;margin-bottom:12px}
 .overview-card p{font-size:11px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
 .overview-label{padding-top:10px;border-top:1px solid #e1d9cc;margin-top:18px}
 .overview-checks{columns:2;column-gap:24px;margin-top:10px}.overview-checks li{break-inside:avoid-page}
 .overview-disclaimer{font-size:9px;color:#777;line-height:1.6;border-top:1px solid #e9e2d8;padding-top:10px;margin-top:20px}
 @page:first{margin:0} @media print{.cover{width:210mm;margin:0;padding:25mm 19mm;height:297mm;min-height:297mm}.executive{break-before:page}.overview-card{break-inside:avoid-page}.panel,.content-card,.week{break-inside:auto}.panel h3{break-after:avoid-page}}
 @media(max-width:670px){.overview-grid{grid-template-columns:1fr}.executive{min-height:0}.chapter-index{min-width:46px;height:46px}.overview-checks{columns:1}}

 /* DROP LAB v4.4 — visual business intelligence; print-first and data-bound */
 .strategy-spread{break-before:page;min-height:0}
 .strategy-head{margin:20px 0 21px}.strategy-head span,.visual-heading span,.strategy-actions>small,.strategy-decision>small,.strategy-checks>span,.breakeven>div>span{font-size:9px;font-weight:850;letter-spacing:.16em;color:#9b7d4b}
 .strategy-head h2{font-size:34px;line-height:1.12;margin:7px 0 10px;color:#1a201e}.strategy-head h2 em{font-style:normal;color:#aa8958}.strategy-head p{max-width:142mm;font-size:12px;color:#75736e}
 .biz-flow{display:flex;gap:6px;align-items:stretch;padding:19px 10px;background:#222725;border:1px solid #4e4b43;border-radius:6px;break-inside:avoid-page}
 .biz-node{min-width:0;flex:1;background:#343a36;padding:15px 9px 12px;border-top:2px solid #c9a972;color:white;min-height:115px;overflow-wrap:anywhere}.biz-node small{font-size:8px;letter-spacing:.09em;color:#d5bd8a;font-weight:800}.biz-node p{color:#f2f0e8;font-size:10.8px;line-height:1.48;margin-top:12px}.biz-arrow{color:#ddbb7b;display:flex;align-items:center;justify-content:center;flex:0 0 9px;font-size:16px}
 .strategy-two{display:grid;grid-template-columns:.94fr 1fr;gap:17px;margin-top:27px;align-items:start}
 .strategy-decision{padding:23px;background:#f7f3eb;border-left:4px solid #b79b65;min-height:160px}.strategy-decision h3{font-size:20px;line-height:1.25;margin-top:12px;letter-spacing:-.4px}.strategy-decision p{font-size:11px;line-height:1.6;margin-top:15px;color:#5e5d57}
 .strategy-actions{border-top:1px solid #c2a46e;padding-top:13px}.action-line{display:flex;gap:11px;padding:11px 0;border-bottom:1px solid #e8e3d8;break-inside:avoid-page}.action-line>span{color:#a17c49;font-size:15px;font-weight:750;min-width:24px}.action-line strong{font-size:11px}.action-line p{font-size:10px;line-height:1.5;color:#77746f;margin:4px 0}
 .strategy-checks{margin:22px 0 0;background:#f8f7f4;padding:13px 18px;border-top:1px solid #ded6c7}.strategy-checks p{font-size:10.5px;margin:7px 0;color:#444d4b}.strategy-foot{border-top:1px solid #e6e1d8;font-size:9px;color:#8b857d;margin-top:20px;padding-top:9px}
 .executive-verdict{background:#ede8dc;border-left:3px solid #b3945e;padding:13px 17px;margin:10px 0 17px;break-inside:avoid-page}.executive-verdict small{color:#94713d;font-size:9px;letter-spacing:.12em;font-weight:800}.executive-verdict p{font-size:15px;font-weight:750;line-height:1.38;margin:7px 0}.executive-verdict span{font-size:10.5px;color:#6f685d}
 .chapter-insight{margin-top:23px;padding:17px 18px 13px;border:1px solid #d8c5a5;background:linear-gradient(125deg,#f8f3e8,#fff 83%);break-inside:avoid-page}.insight-kicker{font-size:10px;letter-spacing:.12em;font-weight:850;color:#8e6a37;border-bottom:1px solid #e4d6bf;padding-bottom:10px}.insight-grid{display:grid;grid-template-columns:1fr 1fr;gap:17px;margin-top:14px}.insight-grid:has(>div:only-child){grid-template-columns:1fr}.insight-grid small{font-size:8px;color:#90764e;letter-spacing:.07em;font-weight:850}.insight-grid p{font-size:11.2px;line-height:1.58;margin:7px 0}.insight-note{margin-top:11px;padding-top:8px;border-top:1px solid #eae1d0;font-size:8.5px;color:#80776d}
 .scenario-visual{margin:13px 0 20px;padding:17px 17px 13px;background:#f9f8f5;border:1px solid #ddd6ca;border-radius:5px;break-inside:avoid-page}.visual-heading{display:flex;justify-content:space-between;gap:15px;align-items:flex-end;margin-bottom:17px}.visual-heading h4{font-size:17px;margin:6px 0 0}.visual-heading>small{font-size:9px;color:#77716b;max-width:95px;text-align:right}.scenario-line{display:grid;grid-template-columns:90px 1fr 108px;gap:10px;align-items:center;margin:12px 0}.scenario-line>span{font-size:10px;color:#555149}.scenario-line>strong{font-size:11px;text-align:right;white-space:nowrap}.scenario-track{height:16px;background:#e7e3dc;position:relative;border-radius:3px;overflow:hidden}.zero-line{position:absolute;left:50%;top:0;height:100%;width:1px;background:#696760;z-index:2}.scenario-fill{position:absolute;height:100%;top:0;background:#b2945c;border-radius:2px}.scenario-fill.negative{background:#9a7066}.scenario-visual figcaption,.roadmap figcaption{font-size:9px;color:#817970;line-height:1.5;margin-top:12px}
 .breakeven{background:#232826;color:white;display:grid;grid-template-columns:1.65fr 1fr;gap:22px;padding:20px;margin:12px 0 6px;break-inside:avoid-page}.breakeven strong{display:block;font-size:26px;letter-spacing:-.4px;margin:11px 0}.breakeven strong em{font-size:12px;font-weight:500;font-style:normal;color:#e2c797}.breakeven p{font-size:10.5px;color:#d0d0c6;max-width:380px}.breakeven-formula{display:grid;align-content:center;gap:5px;border-left:1px solid #716e64;padding-left:20px}.breakeven-formula small{color:#d8bb85;font-size:9px}.breakeven-formula b{font-size:15px;color:#f5f0e6;margin-bottom:9px}
 .roadmap{margin:0 0 16px;break-inside:auto}.roadmap-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.roadmap-phase{border:1px solid #dfd6c8;border-top:3px solid #b99c69;background:#fcfaf6;min-width:0}.roadmap-phase-head{padding:12px 11px;background:#252a28;color:white;min-height:62px}.roadmap-phase-head small{font-size:8px;color:#d9bb8c;display:block;letter-spacing:.05em}.roadmap-phase-head strong{display:block;font-size:12px;margin-top:4px}.roadmap-week{padding:11px 10px 9px;display:flex;gap:10px;min-height:77px;border-bottom:1px solid #e7dfd1;break-inside:avoid-page}.roadmap-week:last-child{border-bottom:0}.roadmap-week>b{font-size:18px;line-height:1.15;color:#aa8b54;font-weight:700;min-width:23px}.roadmap-week strong{display:block;font-size:10px;color:#252822;line-height:1.3}.roadmap-week span{display:block;font-size:9px;color:#77736b;margin-top:6px;line-height:1.35}
 #chapter-11 .panel:has(>.week){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;align-items:stretch}
 #chapter-11 .panel:has(>.week)>h3{grid-column:1/-1;margin-bottom:1px}
 #chapter-11 .panel:has(>.week)>.week{margin:0;padding:13px 10px;break-inside:avoid-page;min-width:0}
 #chapter-11 .panel:has(>.week) .field{margin:9px 0}
 #chapter-11 .panel:has(>.week) .field-body p{font-size:10px;line-height:1.45}
 #chapter-11 .panel:has(>.week) .tagline{font-size:8px}
 @media print{.strategy-spread{break-before:page;min-height:0}.biz-flow,.scenario-visual,.roadmap,.chapter-insight,.breakeven,.strategy-two{break-inside:avoid-page}.executive-verdict{break-inside:avoid-page}.roadmap-week{break-inside:avoid-page}.roadmap{margin-top:7px;break-inside:auto!important}.roadmap-phase{break-inside:avoid-page}.chapter-insight{break-inside:auto!important}.cover{max-height:297mm;overflow:hidden}}
 @media(max-width:670px){.biz-flow{flex-wrap:wrap}.biz-node{flex:1 1 40%;min-height:100px}.strategy-two,.insight-grid,.breakeven{grid-template-columns:1fr}.roadmap-grid{grid-template-columns:1fr}.scenario-line{grid-template-columns:73px 1fr 89px;gap:5px}.scenario-line>strong{font-size:9px}.strategy-spread{min-height:0}}


 /* V5.2 — print pagination and accessibility: no orphaned single-point pages. */
 .toc-row .toc-page{margin-left:auto;min-width:32px;text-align:right;font-size:12px;font-weight:750;color:#987548;font-variant-numeric:tabular-nums}
 .chapter:nth-of-type(3n+1) .chapter-index{border-color:#9c8060;background:#f4efe4}
 .chapter:nth-of-type(3n+2) .chapter-index{border-color:#899693;background:#f0f3f1;color:#566b64}
 .chapter:nth-of-type(3n) .chapter-index{border-color:#c5b8a5;background:#f8f6f1}
 @media print {
  /* Let consecutive chapters flow: forcing page breaks was creating pages with just one item. */
  .paper>.chapter{break-before:auto!important;page-break-before:auto!important;margin-top:13mm}
  .paper>.chapter:first-of-type{margin-top:0}
  .chapter-heading{break-inside:avoid-page!important;break-after:avoid-page!important}
  .chapter-top{break-after:avoid-page}
  .panel{break-inside:auto!important}
  .panel h3,.text-subhead,h4{break-after:avoid-page!important}
  .content-card:not(.pdf-oversized),.week:not(.pdf-oversized),.field:not(.pdf-oversized),.overview-card,.quad>.panel:not(.pdf-oversized){break-inside:avoid-page!important}
  .content-card.pdf-oversized,.week.pdf-oversized,.field.pdf-oversized{break-inside:auto!important}
  .table-container,table{break-inside:auto!important}
  thead{display:table-header-group!important}
  tr{break-inside:avoid-page!important;page-break-inside:avoid!important}
  h2,h3,h4{break-after:avoid-page!important;page-break-after:avoid!important}
  .panel>h3+.field,.panel>h3+.content-card{break-before:avoid-page!important}
  .chapter-heading,.visual-heading,.tagline{break-after:avoid-page!important}
  .overview-card p{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}
  .quad.pdf-oversized-grid,.twocol.pdf-oversized-grid{display:block!important}
  .quad.pdf-oversized-grid>.panel,.twocol.pdf-oversized-grid>.panel{break-inside:auto!important}
  .paper>.chapter{margin-top:8mm!important}
  .paper>#chapter-A .panel{padding-bottom:7px;margin-bottom:7px}
  .paper>#chapter-A table td{padding:5px 7px}
  .table-container thead{display:table-header-group}
  p,li{orphans:3;widows:3}
  td,th{overflow-wrap:anywhere;word-break:normal}
  .chapter-insight,.scenario-visual,.roadmap,.biz-flow,.breakeven{break-inside:avoid-page!important}
  .chapter-insight.pdf-oversized,.scenario-visual.pdf-oversized,.breakeven.pdf-oversized{break-inside:auto!important}
  p,li{orphans:3;widows:3}
  .strategy-spread{break-before:page}
  .ending{break-inside:avoid-page}
  .paper>footer.ending{display:none!important} /* The @page footer already shows branding. Avoid a nearly empty last sheet. */
  .toc-row{break-inside:avoid-page}
  #chapter-6 .content-card{padding:10px 13px;margin:0 0 7px}
  #chapter-6 .content-card .field{margin:5px 0}
  #chapter-6 .content-card .field-body p{margin:2px 0;line-height:1.45}
  #chapter-6 .content-card .tagline{margin-bottom:4px}
  /* The three-column grid fragments long guide cards in Chromium print. Use
     normal-flow cards and allow oversized text to continue across pages. */
  #chapter-11 .panel:has(>.week){display:block!important;grid-template-columns:none!important}
  #chapter-11 .panel:has(>.week)>.week{display:block;max-height:none;overflow:visible;margin:0 0 9px;padding:12px 14px;break-inside:avoid-page!important}
  #chapter-11 .panel:has(>.week)>.week.pdf-oversized{break-inside:auto!important}
  #chapter-11 .field-body,#chapter-11 .field-body p,#chapter-11 li{max-height:none;overflow:visible;overflow-wrap:break-word;word-break:normal;font-size:11px;line-height:1.55}
  #chapter-8 .week{padding:10px 13px;margin-bottom:7px}
  #chapter-8 .week .field{margin:5px 0}
  #chapter-8 .week p,#chapter-8 .week li{line-height:1.44;margin-bottom:4px}
  #chapter-A{break-before:auto!important;margin-top:9mm!important}
  #chapter-A .panel{padding:6px 0 8px;margin-bottom:7px}
  #chapter-A .panel h3{margin-bottom:6px}
  #chapter-A td,#chapter-A th{padding:5px 7px}
  #chapter-A .chapter-heading{margin:10px 0 10px}
  #chapter-A{padding-bottom:0!important;margin-bottom:0!important}
  #chapter-A .panel:last-child{padding-bottom:0!important;margin-bottom:0!important;break-inside:avoid-page!important}
  #chapter-A .provenance-compact{table-layout:fixed;font-size:9px}
  #chapter-A .provenance-compact td,#chapter-A .provenance-compact th{padding:4px 5px}
  #chapter-A .provenance-compact th:nth-child(odd){width:12%}
  .paper{padding-bottom:0!important;margin-bottom:0!important}

 }
 </style></head><body>
 <div class="toolbar"><div><strong>DROP LAB / PREMIUM EDITION</strong><br>Podgląd raportu A4. Aby pobrać PDF, wybierz „Zapisz jako PDF” w oknie drukowania.</div><button type="button" onclick="window.print()">↧ Zapisz jako PDF</button></div>
 <main class="paper"><section class="cover"><div><svg class="cover-mark" width="46" height="52" viewBox="0 0 48 54" aria-label="DROP LAB" xmlns="http://www.w3.org/2000/svg"><path d="M24 3C19 14 7 27 7 37a17 17 0 0 0 34 0C41 27 29 14 24 3Z" stroke="#d2ae70" stroke-width="1.6" fill="none"/><path d="M16 33 24 21 34 30 26 42 16 33Z" fill="none" stroke="#a88a56" stroke-width="1"/><circle cx="16" cy="33" r="2.2" fill="#d2ae70"/><circle cx="24" cy="21" r="2.3" fill="#d2ae70"/><circle cx="34" cy="30" r="2.3" fill="#d2ae70"/><circle cx="26" cy="42" r="2.3" fill="#d2ae70"/></svg><div class="kicker">DROP LAB / BUSINESS INTELLIGENCE</div><h1>Complete<br>Business<br><em>Blueprint.</em></h1><p class="edition">PREMIUM EDITION · 11 ETAPÓW</p><div class="cover-brand">${coverLogo}<h2>${esc(name)}</h2>${region?`<p>${esc(region)}</p>`:''}</div></div><div class="cover-foot"><span>${esc(date)}</span><span>INDYWIDUALNY PLAN BIZNESOWY<br>DO WERYFIKACJI I WDROŻENIA</span></div></section>
 <section class="toc"><div class="chapter-top"><span>DROP LAB / COMPLETE BUSINESS BLUEPRINT</span><span>SPIS TREŚCI</span></div><h2>Mapa całego biznesu.</h2><p class="intro">Raport prowadzi od pomysłu i rynku, przez ofertę i finanse, do audytu wykonalności, optymalizacji i instrukcji wdrożenia. Wszystkie informacje i szacunki pozostają do weryfikacji.</p>${contents.map((v,i)=>`${[0,5,8,contents.length-1].includes(i)?`<div class="toc-group">${i===0?'FUNDAMENTY BIZNESU':i===5?'PLAN I FINANSE':i===contents.length-1?'DODATEK':'AUDYT I WDROŻENIE'}</div>`:''}<a href="#chapter-${i===contents.length-1?'A':i+1}" class="toc-row"><b>${i===contents.length-1?'A':String(i+1).padStart(2,'0')}</b><span>${esc(v)}</span><span class="toc-page">${String(tocPageNumbers[`chapter-${i===contents.length-1?'A':i+1}`]??'··').padStart(2,'0')}</span></a>`).join('')}<p class="ending">Data raportu: ${esc(date)}. Raport opracowany na podstawie zapisanych danych projektu.</p></section>
 ${makeExecutive(payload)}${makeStrategySpread(payload||{})}${sections.join('')}<footer class="ending">DROP LAB — Complete Business Blueprint · Premium Edition · ${esc(name)} · ${esc(date)}</footer></main></body></html>`;
 return translateReportChrome(html,reportLanguage);
}
