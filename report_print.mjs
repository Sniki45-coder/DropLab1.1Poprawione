/** DROP LAB / Complete Business Blueprint - offline A4 printable report.
 * No AI calls, paid dependencies or external assets. The source project stays local.
 * All user/AI text is escaped before entering HTML.
 */
const clean=v=>String(v??'').trim();
const esc=v=>clean(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notEmpty=v=>v!==null&&v!==undefined&&clean(v)!=='';
const fmt=(v)=>notEmpty(v)&&Number.isFinite(Number(v))?new Intl.NumberFormat('pl-PL',{maximumFractionDigits:0}).format(Number(v)):'—';
const money=v=>notEmpty(v)&&Number.isFinite(Number(v))?fmt(v)+' zł':'do ustalenia';
const text=(v,fallback='Do ustalenia')=>`<p>${esc(notEmpty(v)?v:fallback).replace(/\n/g,'<br>')}</p>`;
const bullets=(items,empty='Nie określono.')=>{const arr=(Array.isArray(items)?items:[]).filter(notEmpty);return arr.length?`<ul>${arr.map(x=>`<li>${esc(typeof x==='string'?x:JSON.stringify(x))}</li>`).join('')}</ul>`:`<p class="muted">${esc(empty)}</p>`;};
const field=(name,val)=>notEmpty(val)?`<div class="field"><small>${esc(name)}</small><div>${esc(val).replace(/\n/g,'<br>')}</div></div>`:'';
const block=(name,html,cls='')=>`<section class="panel ${cls}"><h3>${esc(name)}</h3>${html||'<p class="muted">Brak danych.</p>'}</section>`;
const chapter=(num,name,description,html)=>`<section class="chapter" id="chapter-${num}"><div class="chapter-top"><span>${num==='A'?'ANEKS':'ETAP '+String(num).padStart(2,'0')+' / 08'}</span><span>COMPLETE BUSINESS BLUEPRINT</span></div><h2>${esc(name)}</h2><p class="chapter-lead">${esc(description)}</p>${html}</section>`;
const table=(headers,rows,cls='')=>`<div class="table-container"><table class="${cls}"><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${typeof v==='object'&&v?.html?v.html:esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const itemLines=items=>(Array.isArray(items)?items:[]).map(a=>Array.isArray(a)?`${a[0]} — ${a[1]}`:typeof a==='object'?(a.name||'Pozycja')+': '+(a.description||a.detail||''):a);
const label=(k,dict)=>dict[k]||String(k||'Do ustalenia');
const modelMap={revenue:'Źródła przychodów',pricing:'Strategia cenowa',costs:'Struktura kosztów',channels:'Kanały sprzedaży',operations:'Realizacja zamówień i obsługa',resources:'Zasoby i współprace'};
const scenarioMap={pessimistic:'Ostrożny',realistic:'Bazowy',optimistic:'Optymistyczny'};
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
 return `<figure class="finance-graph"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" aria-label="Przychody i koszty operacyjne w 12 miesiącach">${grid}${bars}</svg><figcaption><span class="dot gold"></span> Przychody <span class="dot slate"></span> Koszty operacyjne · orientacyjne PLN, miesięcznie</figcaption></figure>`;
}
function makeSections(p){
 const d=p||{},idea=d.idea||{},market=d.market||{},model=d.model||{},product=d.product||{},brand=d.brand||{},ms=d.marketing||{},fin=d.finance||{},launch=d.launch||{};
 const marketReport=market.analysis?.report||{},prod=product.draft||{},strategy=ms.plan||{},fp=fin.plan||{},base=fp.base||{},scenarios=fp.scenarios||{},lp=launch.plan||{};
 const answerRows=(idea.questions||[]).filter(q=>idea.answers?.[q.id]&&notEmpty(idea.answers[q.id].value)&&q.status!=='archived').map((q,i)=>[String(i+1).padStart(2,'0'),q.prompt||q.id,idea.answers[q.id].value,idea.answers[q.id].informationStatus==='unknown'?'Do potwierdzenia':'Deklaracja klienta']);
 const c1=chapter(1,'IDEA DISCOVERY','Pomysł, cele i odpowiedzi właściciela projektu.',
  genericPair(block('Istota pomysłu',text(idea.answers?.idea_description?.value)),block('Zakres działalności',field('Branża',idea.answers?.idea_industry?.value)+field('Forma',idea.answers?.idea_business_type?.value)+field('Rynek',idea.answers?.target_market?.value)))+
  block('Odpowiedzi z wywiadu',answerRows.length?table(['Nr','Pytanie','Odpowiedź','Status'],answerRows):text('Brak zapisanych odpowiedzi.'),'longtable'));
 const r=marketReport;
 const sources=Array.isArray(market.analysis?.sources)?market.analysis.sources:[];
 const sourceRows=sources.slice(0,20).map((s,i)=>[i+1,s.title||s.name||'Źródło',(typeof s.url==='string'?s.url:s.url?.uri)||s.uri||'Brak adresu']);
 const c2=chapter(2,'MARKET INTELLIGENCE','Analiza rynku i odbiorców oraz jawne ograniczenia źródeł.',
  genericPair(block('Otoczenie rynkowe',text(r.research?.summary)+bullets(r.research?.signals)),block('Konkurencja i alternatywy',bullets(r.research?.competition)))+
  block('Odbiorcy',text(r.customer?.summary)+(r.customer?.segments||[]).map(s=>`<div class="keyline"><b>${esc(s.name)}</b> — ${esc(s.need)}</div>`).join(''))+
  block('Szanse i kierunki',text(r.opportunity?.summary)+bullets(r.opportunity?.directions))+
  block('Analiza SWOT',`<div class="quad">${['strengths','weaknesses','opportunities','threats'].map((k,i)=>block(['Mocne strony','Słabe strony','Szanse','Zagrożenia'][i],bullets(r.swot?.[k]))).join('')}</div>`)+
  block('Ograniczenia i źródła',bullets(r.limitations,'Źródła nie potwierdzają jeszcze wszystkich założeń.')+(sourceRows.length?table(['#','Źródło','Adres'],sourceRows):text('Brak zapisanych zewnętrznych źródeł. Analiza zawiera hipotezy do weryfikacji.'))));
 const c3=chapter(3,'BUSINESS MODEL','Wybrany sposób zarabiania, organizacji i dostarczenia wartości.',
  block('Wybrana koncepcja',field('Wariant',label(model.selected,{minimal:'Minimalny',standard:'Standardowy',ambitious:'Ambitny'}))+field('Dostępny budżet',model.budget)+field('Zasoby',model.assets)+field('Zespół',model.team))+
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
  `<section class="brand-banner">${brandLogo}<div><small>IDENTYFIKACJA MARKI</small><h3>${esc(brand.name||d.meta?.name)}</h3><p>${esc(brand.tagline)}</p></div></section>`+
  genericPair(block('Charakter',field('Pozycjonowanie',brand.aiPositioning)+field('Ton komunikacji',brand.tone)+field('Wartości',brand.values)+field('Kierunek',brand.concept)),block('Paleta kolorów',`<div class="swatches">${colors}</div>`+field('Typografia',brand.font)))+
  block('Ważne',text('Przed użyciem nazwy, hasła i logo sprawdź dostępność oraz prawa do znaków. Załączone logo pochodzi od użytkownika.')));
 const slots=Array.isArray(strategy.slots)?strategy.slots:[];
 const calendar=Array.isArray(strategy.calendar)?strategy.calendar:[];
 const c6=chapter(6,'MARKETING STRATEGY','30-dniowy kalendarz, kanały, scenariusze i kampanie.',
  block('Kierunek promocji',text(strategy.scheduleReason)+field('Pozyskiwanie klientów',strategy.acquisition)+field('Grupa docelowa',strategy.audience))+
  block('Kanały komunikacji',`<div class="twocol">${(strategy.channels||[]).map(c=>block(c.name,text(c.plan)+field('Cel',c.purpose))).join('')}</div>`)+
  block('Kalendarz na 30 dni',table(['Dzień','Typ','Godzina','Działanie / temat'],calendar.length?calendar.map(x=>[x.day,x.kind==='publication'?'Publikacja':'Przygotowanie',x.time||'—',x.title||'']):slots.map(x=>[x.day,'Publikacja',x.time,x.topic])),'longtable')+
  block('Scenariusze publikacji',slots.map((x,i)=>`<article class="content-card"><div class="tagline">${esc('DZIEŃ '+x.day+' · '+x.time+' · '+x.channel+' · '+x.contentType)}</div><h4>${esc(x.headline||x.topic||'Publikacja '+(i+1))}</h4>${field('Temat',x.topic)}${field('Scenariusz',x.script)}${field('Opis / caption',x.caption)}${field('CTA',x.cta)}${field('Wizualizacja',x.visual)}${field('Dlaczego ten termin',x.timingReason)}</article>`).join(''))+
  block('Kampanie i materiały reklamowe',(strategy.campaigns||[]).map(c=>`<article class="content-card"><h4>${esc(c.title)}</h4>${field('Cel',c.goal)}${field('Tekst reklamy',c.copy)}${field('Nagłówek',c.headline)}${field('Kreacja',c.creative)}${field('Miernik',c.measurement)}</article>`).join(''))+
  genericPair(block('Przygotowania',bullets(strategy.setup)),block('Założenia',bullets(strategy.assumptions))));
 const finRows=Object.entries(scenarioMap).map(([key,name])=>{const x=scenarios[key];return [name,money(x?.revenue),money(x?.operating),money(x?.minimumCapital),money(x?.cumulative)];});
 const metricCards=Object.entries(scenarioMap).map(([key,name])=>{const x=scenarios[key];return `<div class="stat"><small>${esc(name)}</small><strong>${esc(money(x?.operating))}</strong><span>Wynik operacyjny / 12 mies. · szacunek</span></div>`;}).join('');
 const monthly=Object.entries(scenarioMap).map(([key,name])=>{
  const x=scenarios[key];if(!Array.isArray(x?.monthly))return '';
  return block('12 miesięcy · '+name,table(['Mies.','Sprzedaż','Przychód','Koszt zmienny','Koszt stały','Wynik','Gotówka*'],x.monthly.map(m=>[m.month,fmt(m.units),money(m.revenue),money(m.variable),money(m.fixed),money(m.operating),money(m.cumulative)]),'numeric'));
 }).join('');
 const costRows=a=>(Array.isArray(a)?a:[]).map(([name,cost])=>[name,money(cost)]);
 const c7=chapter(7,'FINANCIAL PLANNING','Uproszczona symulacja 12 miesięcy, trzy scenariusze i jawne założenia.',
  `<div class="warning">Wszystkie kwoty to szacunki do weryfikacji, nie potwierdzone ceny ani prognoza gwarantowanych zysków. Wyniki nie obejmują pełnych podatków, VAT, amortyzacji, finansowania ani rzeczywistych terminów płatności.</div>`+
  `<div class="stats">${metricCards}</div>`+
  block('Parametry obliczeń',genericPair(field('Jednostka sprzedaży',base.unit)+field('Cena średnia / jednostka',money(base.price))+field('Koszt zmienny / jednostka',money(base.unitCost)),field('Sprzedaż w miesiącu 1',fmt(base.initialUnits))+field('Założony miesięczny wzrost',notEmpty(base.growth)?(Number(base.growth)*100).toFixed(1)+'%':'—')+field('Wyjaśnienie',fp.rationale)))+
  genericPair(block('Koszty uruchomienia',table(['Pozycja','Kwota'],costRows(base.startup))),block('Stałe koszty miesięczne',table(['Pozycja','Kwota'],costRows(base.fixed))))+
  block('Porównanie scenariuszy',table(['Scenariusz','Przychód / rok','Wynik operacyjny','Min. kapitał*','Gotówka na koniec*'],finRows,'numeric'))+
  (scenarios.realistic?.monthly?block('Wykres scenariusza bazowego',financeChart(scenarios.realistic.monthly)):'')+
  monthly+
  genericPair(block('Założenia i ograniczenia',bullets(fp.assumptions)+field('Zasoby',base.assetAdvice)),block('Do weryfikacji przed inwestycją',bullets(fp.checks)))+
  `<p class="fineprint">* Uproszczony przepływ gotówki, bez podatków, terminów płatności i źródeł finansowania. Min. kapitał to obliczony największy niedobór w tym modelu, a nie rekomendacja inwestycyjna.</p>`);
 const weeks=Array.isArray(lp.weeks)?lp.weeks:[];
 const c8=chapter(8,'BUSINESS LAUNCH','12 tygodni działań, zasoby i kontrola gotowości przed startem.',
  block('Trzy fazy',(lp.phases||[]).map((ph,i)=>`<article class="content-card"><div class="tagline">FAZA ${i+1} · TYGODNIE ${i*4+1}–${i*4+4}</div><h4>${esc(ph.title)}</h4>${text(ph.desc)}${field('Oczekiwany rezultat',ph.goal)}</article>`).join(''))+
  block('Harmonogram tygodniowy',weeks.map(w=>`<article class="week"><div class="tagline">TYDZIEŃ ${esc(w.week)}</div><h4>${esc(w.title)}</h4>${text(w.objective)}${bullets(w.tasks)}${field('Rezultat do sprawdzenia',w.deliverable)}${field('Zależność',w.dependency)}</article>`).join('')||text('Wersja demonstracyjna pokazuje tylko zarys faz.'))+
  genericPair(block('Lista przedstartowa',bullets(lp.prelaunch)),block('Formalności i ryzyka',text(lp.formal)+bullets(lp.risks)))+
  block('Lista kontrolna',table(['Obszar','Co należy sprawdzić'],(lp.checklist||[]).map(x=>Array.isArray(x)?x:[x.name,x.desc])))+
  block('Zasoby',table(['Rodzaj zasobu','Opis'],(lp.resources||[]).map(x=>Array.isArray(x)?x:[x.name,x.desc])))+
  block('Pierwszy krok',text(lp.startingAdvice)));
 const appendix=chapter('A','ŹRÓDŁA I ZASTRZEŻENIA','Jak należy korzystać z raportu.',
  block('Charakter dokumentu',text('Raport łączy odpowiedzi klienta oraz robocze propozycje DROP LAB. Jego treść nie jest gwarancją sukcesu, analizą księgową ani poradą prawną. Hipotezy rynkowe, ceny, wymagania formalne i założenia finansowe wymagają niezależnej weryfikacji przed podjęciem decyzji.'))+
  block('Pochodzenie treści',table(['Etap','Zapisany tryb'],[['01','Odpowiedzi klienta'],['02',market.analysis?.mode||'—'],['03',model.mode||'—'],['04',product.mode||'—'],['05',brand.aiResult?'Gemini + wybory klienta':'Projekt własny / demo'],['06',ms.mode||'—'],['07',fin.mode||'—'],['08',launch.mode||'—']]))+
  block('Data przygotowania',text(d.meta?.generatedAt||'Brak daty')));
 return [c1,c2,c3,c4,c5,c6,c7,c8,appendix];
}
export function createReportHTML(payload){
 const meta=payload?.meta||{},brand=payload?.brand||{},name=clean(meta.name||brand.name||'Projekt biznesowy').slice(0,160),region=clean(meta.region||'Nie określono').slice(0,160);
 const sections=makeSections(payload||{});
 const date=new Intl.DateTimeFormat('pl-PL',{dateStyle:'long'}).format(new Date(meta.generatedAt||Date.now()));
 const coverLogo=/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(brand.logoData||'')?`<img class="cover-logo" src="${brand.logoData}" alt="Logo klienta">`:'';
 const contents=['Idea Discovery','Market Intelligence','Business Model','Product Development','Brand Development','Marketing Strategy','Financial Planning','Business Launch','Źródła i zastrzeżenia'];
 return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(name)} — Complete Business Blueprint</title><style>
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
 @media print{body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.toolbar{display:none!important}.paper{width:auto;max-width:none;box-shadow:none;margin:0;padding:0;min-height:0}.cover{margin:-16mm -14mm 0;padding:25mm 19mm;height:265mm;min-height:265mm;break-after:page;page-break-after:always}.toc{margin-top:0;break-before:page}.chapter{break-before:page}.print-only{display:block}.panel{box-shadow:none}.brand-banner,.stats,.warning,.finance-graph{break-inside:avoid-page}}
 @media(max-width:670px){.paper{padding:20px;min-height:0}.cover{padding:40px 26px;margin:-20px}.cover h1{font-size:32px}.twocol,.quad,.stats{grid-template-columns:1fr}.toolbar{align-items:flex-start}.toc{margin-top:0}}
 </style></head><body>
 <div class="toolbar"><div><strong>DROP LAB / PREMIUM EDITION</strong><br>Podgląd raportu A4. Aby pobrać PDF, wybierz „Zapisz jako PDF” w oknie drukowania.</div><button type="button" onclick="window.print()">↧ Zapisz jako PDF</button></div>
 <main class="paper"><section class="cover"><div><div class="kicker">DROP LAB / BUSINESS INTELLIGENCE</div><h1>Complete<br>Business<br><em>Blueprint.</em></h1><p class="edition">PREMIUM EDITION · 08 ETAPÓW</p><div class="cover-brand">${coverLogo}<h2>${esc(name)}</h2><p>${esc(region)}</p></div></div><div class="cover-foot"><span>${esc(date)}</span><span>INDYWIDUALNY PLAN BIZNESOWY<br>DO WERYFIKACJI I WDROŻENIA</span></div></section>
 <section class="toc"><div class="chapter-top"><span>DROP LAB / COMPLETE BUSINESS BLUEPRINT</span><span>SPIS TREŚCI</span></div><h2>Mapa całego biznesu.</h2><p class="intro">Osiem etapów opisuje pomysł, rynek, model biznesowy, ofertę, markę, marketing, finanse i wdrożenie. Wszystkie informacje i szacunki pozostają do weryfikacji.</p>${contents.map((v,i)=>`<div class="toc-row"><b>${String(i+1).padStart(2,'0')}</b><span>${esc(v)}</span></div>`).join('')}<p class="ending">Data raportu: ${esc(date)}. Wersja opracowana lokalnie na podstawie danych zapisanych w przeglądarce użytkownika.</p></section>
 ${sections.join('')}<footer class="ending">DROP LAB — Complete Business Blueprint · Premium Edition · ${esc(name)} · ${esc(date)}</footer></main></body></html>`;
}
