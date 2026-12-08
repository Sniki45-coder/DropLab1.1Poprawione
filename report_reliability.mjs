import {declaredResourceStatements} from './resource_readiness.mjs';
import {isValidStartupBudget,parseBudgetEstimate} from './budget_policy.mjs';
/** DROP LAB v5.22: conservative, read-only coverage audit of a completed guide.
 * Missing inputs produce warnings, never invented business facts or silent changes.
 */
const clean=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const unknown=x=>!String(x??'').trim()||/^(?:nie wiem|brak|brak danych|do ustalenia|unknown|n\/a|nie podano|niepodany|niepodane|0|—)$/i.test(String(x).trim());
const warning=(code,path,message)=>({code,severity:'warning',stage:'reliability',path,message});
const rowNames=rows=>(Array.isArray(rows)?rows:[]).map(row=>Array.isArray(row)?String(row[0]):String(row?.name||'')).join(' ');
const answerText=p=>Object.entries(p?.idea?.answers||p?.answers||{}).map(([k,v])=>`${k} ${typeof v==='object'?(v.value||''):v}`).join(' ');
export function auditReliability(project){
 const p=project||{},f=p.finance?.plan||p.financialPlanning?.plan||{},base=f.base||{},m=p.model||p.businessModel||{},market=p.market||p.marketIntelligence||{},marketing=p.marketing?.plan||p.marketingStrategy?.plan||{},guide=p.deepStages?.guide?.report||{},opt=p.deepStages?.optimization?.report||{};
 const answers=answerText(p),modelText=clean(JSON.stringify(m.sections||{})),productText=clean(JSON.stringify(p.product?.draft||p.productDevelopment?.draft||{})),all=clean(answers+' '+modelText+' '+productText),costs=clean(rowNames(base.fixed)+' '+rowNames(base.startup));
 const issues=[];
 const budget=[m.budget,p.idea?.budget,...Object.entries(p.idea?.answers||{}).filter(([id])=>/starting_budget|budzet|budżet|kapital|finansowanie/i.test(id)).map(([,v])=>typeof v==='object'?v.value:v)].find(isValidStartupBudget);
 if(!budget&&!parseBudgetEstimate(p.idea?.answers?.starting_budget?.value??p.answers?.starting_budget?.value))issues.push(warning('B004_budget_missing','model.budget','Nie podano dostępnego budżetu startowego. Porównanie kosztów z możliwościami klienta nie jest możliwe.'));
 const founderAssetAnswers=Object.entries(p.idea?.answers||p.answers||{}).filter(([id,row])=>
  /(?:resources|assets|equipment|maszyn|sprzęt|zasoby|existing_resources)/i.test(id)&&
  !/^(?:preliminary|unknown|unconfirmed|to_be_determined|needs_review)$/i.test(String(row?.informationStatus||''))).map(([,row])=>String(row?.value??row??''));
 // A confirmed resource in stage 01 must not turn into 'unknown' in the annex
 // merely because the optional free-text model.assets field was left blank.
 const ownership=declaredResourceStatements(p);
 const confirmedEquipment=ownership.length>0||founderAssetAnswers.some(v=>{
  const t=clean(v);
  if(/^(?:none|no|brak|nie mam|nie posiadam|unknown|do ustalenia)/.test(t))return false;
  return /(?:(?:i|we) (?:already )?(?:have|own)|mam|posiadam|dysponuje|na stanie|nasze wyposażenie)/.test(t)
   &&/(?:machine|equipment|tools?|printer|laser|vehicle|van|maszyn|sprzet|narzedzi|urzadzen|samochod|auto)/.test(t);
 });
 if(unknown(m.assets)&&!confirmedEquipment)issues.push(warning('B001_assets_not_confirmed','model.assets','Nie potwierdzono posiadanych zasobów. Nie wolno odejmować hipotetycznego wyposażenia od kosztów uruchomienia.'));
 const confirmedAssets=clean([...founderAssetAnswers,...ownership.map(x=>x.text)].join(' '));
 const claimedAssets=clean(JSON.stringify({model:m.sections,product:p.product?.draft||p.productDevelopment?.draft,guide:p.deepStages?.guide?.report}));
 if(/(?:posiadasz|posiadamy|masz juz|wlasn\w*|dostepn\w*)\s+(?:samochod|auto|bus|furgonetk)/.test(claimedAssets) &&
    !/(?:mam|posiadam|wlasn\w*|dysponuj\w*)\s+(?:samochod|auto|bus|furgonetk)/.test(confirmedAssets))
  issues.push(warning('B001_unverified_vehicle','model.assets','Raport może traktować samochód jako już posiadany, mimo braku jednoznacznego potwierdzenia klienta.'));

 if(/sprzeda[zż].*(?:i|oraz|\+).*\b(?:us[lł]ug|serwis|napraw|wynaj|szkolen)|(?:us[lł]ug|serwis|napraw).*(?:i|oraz|\+).*sprzeda[zż]/.test(modelText) && (!Array.isArray(base.streams)||base.streams.length<2))
  issues.push(warning('B002_revenue_streams','finance.plan.base.streams','Opis wskazuje odrębne źródła sprzedaży i usług, ale symulacja nie rozdziela ich jednostek, cen i marż.'));
 const approvedModel=clean(m.sections?.revenue||'');
 const offerScope=clean(JSON.stringify(p.product?.draft||p.productDevelopment?.draft||{}));
 if((/wylacznie|tylko|jedynie/.test(approvedModel)) &&
   ((/napraw|serwis|uslug/.test(approvedModel)&&/sprzedaz.*(?:towar|produkt|akcesori)/.test(offerScope)) ||
    (/sprzedaz|handel/.test(approvedModel)&&/napraw|serwis|uslug/.test(offerScope))))
  issues.push(warning('B005_scope_unapproved','product.draft','Oferta może wykraczać poza wyraźnie ograniczony zakres zatwierdzonego modelu. Zweryfikuj, czy dodatkowa usługa lub sprzedaż została zaakceptowana.'));
 const deepInterpretation=clean(JSON.stringify({reality:p.deepStages?.reality?.report,guide:p.deepStages?.guide?.report}));
 if(f.scenarios && /zysk netto|do kieszeni|czysty zysk|zarobek na reke/.test(deepInterpretation))
  issues.push(warning('B003_profit_interpretation','deepStages','Opis może mylić wynik operacyjny z dochodem netto lub gotówką właściciela. Wynik należy wyjaśnić bez tej interpretacji.'));
 if(f.scenarios && !/praca wlasna|wlasciciel|wynagrodzen|pobrania prywatne/.test(costs))issues.push(warning('B015_owner_work_unpriced','finance.plan.base.fixed','Wynik operacyjny nie uwzględnia jawnej wyceny pracy właściciela. Ustal godziny pracy i koszt alternatywny przed oceną opłacalności.'));
 if(/pracownik|personel|zatrudni|zespo[lł]/.test(all) && !/bez pracownik|nie zatrudni|samodzielnie|solo/.test(all) && !/pracownik|personel|wynagrodzen|etat|koszt zespo[lł]/.test(costs))issues.push(warning('B006_employees_unpriced','finance.plan.base.fixed','W opisie występuje personel, ale nie ma jednoznacznej pozycji pełnego kosztu zatrudnienia.'));
 if(/maszyn|automat|kwiatomat|urzadzen/.test(all)&&!/serwis|awari|napraw|ubezpieczen/.test(costs))issues.push(warning('B008_machine_opex','finance.plan.base.fixed','Sprawdź ubezpieczenie, serwis i rezerwę na awarie urządzeń; mogą być nieuwzględnione.'));
 if(/technicz|wydajnos|moc\s*\d|watt|kw\b|certyfikat|gwarancj\w*\s*\d/.test(productText) && !(market.analysis?.sources||market.sources||[]).length)issues.push(warning('B014_technical_parameters','product.draft','Parametry techniczne produktu wymagają potwierdzenia dokumentacją producenta lub testem, nie wynikają z samej propozycji AI.'));
 const sources=market.analysis?.sources||market.sources||[];
 const refs=market.analysis?.claimReferences||market.claimReferences||[];
 if(market.analysis?.report||market.report){
  if(!sources.length)issues.push(warning('B012_research_without_sources','market.analysis.sources','Analiza rynku nie ma zapisanych zewnętrznych źródeł; ustalenia należy traktować jako hipotezy.'));
  else if(!refs.length)issues.push(warning('B011_source_attribution','market.analysis.claimReferences','Źródła są wymienione, ale nie udało się przypisać ich do konkretnych twierdzeń. Nie należy traktować samej bibliografii jako weryfikacji.'));
  else{
   const byUrl=new Map(sources.filter(x=>x).map(x=>[String(x.url?.uri||x.url||x.uri||'').trim().replace(/\/$/,''),x]));
   const words=s=>new Set(clean(s).split(/[^a-z0-9]+/).filter(w=>w.length>=5&&!/^(?:these|those|which|about|their|there|would|could|after|before|business|company|market|customers)$/.test(w)));
   for(const [i,ref] of refs.entries()){
    const url=String(ref.sourceUrl?.uri||ref.sourceUrl||'').trim().replace(/\/$/,'');const src=byUrl.get(url),path=`market.analysis.claimReferences[${i}]`;
    if(!ref.claim||!src||!url){issues.push(warning('B022_source_mismatch',path,'Brak powiązania twierdzenia z zapisanym źródłem.'));continue;}
    if(ref.sourceTitle&&src.title&&clean(ref.sourceTitle)!==clean(src.title))issues.push(warning('B022_source_title_mismatch',path,'Tytuł wskazanego źródła różni się od zapisanego wyniku.'));
    const claimWords=words(ref.claim),sourceWords=words(String(src.title||'')+' '+String(src.snippet||''));
    const shared=[...claimWords].filter(w=>sourceWords.has(w));
    if(claimWords.size>=3&&shared.length<2)issues.push(warning('B022_low_evidence_match',path,'Fragment wyszukiwarki nie odpowiada dostatecznie konkretnemu twierdzeniu.'));
    const numbers=x=>{
     const text=String(x??'').replace(/([£€$])\s*(\d+(?:[.,]\d+)?)/g,(_full,unit,value)=>`${value} ${unit}`);
     return [...text.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(%|GBP|PLN|USD|EUR|£|€|\$|zł)(?=$|[\s,.;:!?])/gi)].map(m=>{
      const currency={zł:'PLN',pln:'PLN',usd:'USD','$':'USD',eur:'EUR','€':'EUR',gbp:'GBP','£':'GBP','%':'%'}[m[2].toLowerCase()]||m[2].toUpperCase();
      const raw=m[1].replace(/,(?=\d{3}$)/,'').replace(',','.');
      return `${raw}|${currency}`;
     });
    };
    if(numbers(ref.claim).some(v=>!numbers(String(src.title||'')+' '+String(src.snippet||'')).includes(v)))issues.push(warning('B022_numeric_claim_unverified',path,'Źródło nie potwierdza liczby użytej w twierdzeniu.'));
   }
  }
 }
 const badClaims=JSON.stringify(marketing.campaigns||[])+' '+JSON.stringify(marketing.slots||[]);
 if(/100\s*%\s*(?:skuteczno|gwarancj)|gwarantowan[yae]\s+(?:efekt|zysk|wynik)|(?:najlepsz[ay]|numer\s*1)\s+(?:na rynku|w polsce)/i.test(badClaims))issues.push(warning('B007_ad_claims','marketing.plan','W materiałach reklamowych występuje mocne twierdzenie wymagające dowodu. Przed publikacją zweryfikuj je lub usuń.'));
 if(/\b(?:in stock|available (?:now|today)|appointments? available|slots? available|we have (?:served|completed)|over \d+ (?:orders|customers)|zrealizowali[sś]my \d+|dost[eę]pn[ae] od r[eę]ki)\b/i.test(badClaims) && !/\b(?:in stock|available (?:now|today)|appointments? available|slots? available|we have (?:served|completed)|over \d+ (?:orders|customers)|zrealizowali[sś]my \d+|dost[eę]pn[ae] od r[eę]ki)\b/i.test(answers))issues.push(warning('B007_unverified_marketing_availability','marketing.plan','Komunikaty o dostępności lub wcześniejszych realizacjach nie są potwierdzone odpowiedziami klienta. Oznacz je jako warunkowe przed publikacją.'));
 if(Array.isArray(guide.steps))for(const [i,s] of guide.steps.entries()){
  const task=String(s?.title||'').trim(),how=String(s?.how||'').trim();
  if((task.length<20||how.length<55)||/^(?:buduj mark[eę]|odnie[sś] sukces|rozwijaj biznes|zwi[eę]ksz sprzeda[zż])\.?$/i.test(task))issues.push(warning('B009_task_too_generic',`deepStages.guide.report.steps[${i}]`,'Działanie w instrukcji jest zbyt ogólne; potrzebne są czynności, warunek i weryfikowalny rezultat.'));
 }
 if(Array.isArray(opt.levers)&&opt.levers.some(x=>/\b\d+(?:[,.]\d+)?\s*(?:%|z[lł]|pln)(?=$|[\s,.;:!?])/i.test(x?.change+' '+x?.why)) && !/scenariusz|symulacj|test|hipotez|oszacow|warunkow|przelicz/.test(clean(JSON.stringify(opt))))
  issues.push(warning('B013_optimization_unrecalculated','deepStages.optimization.report','Propozycje zawierają nowe liczby bez jasnej informacji o ponownym przeliczeniu scenariuszy. Obowiązują wyłącznie wyniki finansowe z etapu 07.'));
 return issues.slice(0,20);
}
