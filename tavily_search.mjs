/**
 * DROP LAB - opcjonalne wyszukiwanie Tavily dla MARKET INTELLIGENCE.
 * Tylko backend. 1 zapytanie basic = zwykle 1 kredyt Tavily.
 * API key nigdy nie trafia do przegladarki. Uzywamy tylko krotkich,
 * niesekretnych hasel o branzy i regionie zamiast pełnych odpowiedzi klienta.
 */
const clip=(v,n=250)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const pick=(answers,ids)=>{
  for(const id of ids){const found=(answers||[]).find(a=>a.id===id&&a.value);if(found)return clip(found.value,95);}
  return '';
};
// Two searches stay within the existing Tavily budget. Queries describe actual
// goods/services and the place of sale, NOT 'how to do market analysis'.
const fold=v=>String(v||'').toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
const bakeryContext=context=>/piekar|pieczyw|chleb|bochen|zakwas|wypiek|bakery|bread/.test(fold([
  pick(context.answers,['idea_industry','idea_niche','industry']),
  pick(context.answers,['first_offer','idea_description','idea_offer'])].join(' ')));
const isKnownPlace=region=>!!region && !/^(?:nieustalony|do ustalenia|jeszcze nie wiem|nie wiem|polska|kraj|lokalnie)$/i.test(region.trim());
export function buildMarketQueries(context){
  const industry=pick(context.answers,['idea_industry','idea_niche','industry'])||'produkt lub usługa';
  const offer=pick(context.answers,['first_offer','idea_description','idea_offer']);
  const region=clip(context.region,90);
  const place=isKnownPlace(region)?region:'';
  const business=clip(industry,65);
  const product=clip(offer,90)||business;
  const international=context.scope==='international';
  if(bakeryContext(context)){
    return [
      `${business} piekarnie rzemieślnicze ${place} chleb pieczywo oferta menu cennik`,
      `${business} chleb rzemieślniczy ${place} cena bochenka sklep piekarnia cennik`
    ].map(q=>clip(q,360).replace(/\s+/g,' '));
  }
  if(international)return [
    `${business} ${product} ${place} competitors alternatives pricing official plans features`,
    `${business} ${product} ${place} competitors product pricing features comparisons`
  ].map(q=>clip(q,360));
  // Use English-language local competitor searches for an English/US market.
  // Do not mix Polish keywords into Milwaukee/US direct-price research.
  const englishLocal=context?.language==='en'||/(?:\busa\b|\bu\.?s\.?a?\.?\b|united states|stany zjednoczone|\buk\b|united kingdom)/i.test(String(context?.businessCountry||''));
  if(englishLocal)return [
    `${business} ${product} ${place} local direct competitors service menu posted prices official website`,
    `${business} ${product} ${place} local workshop repair services price list rates official booking site`
  ].map(q=>clip(q,360).replace(/\s+/g,' '));
  return [
    `${business} ${product} ${place} firmy oferty usługi produkty cennik`,
    `${business} ${product} ${place} sklep oficjalne ceny porównanie oferty`
  ].map(q=>clip(q,360));
}

// Search snippets are not verified facts. Here we only eliminate obviously
// off-topic sources, e.g. SEO tutorials returned for a physical bakery.
const howToMarket=/(?:jak (?:przeprowadzic|zrobic|wykonac|opracowac) analize|analiza konkurencji|konkurencja bezposrednia|co to jest konkurencja|rodzaje konkurencji|pozycjonowani[ae] stron|agencj[ae] (?:seo|social media)|cennik (?:seo|social media|pozycjonowania)|jak badac rynek)/;
export function relevantMarketResult(item,context){
  const title=fold(item?.title),body=fold(item?.snippet),all=title+' '+body;
  if(howToMarket.test(title))return false;
  if(bakeryContext(context)){
    // Bread suppliers, bakeries and food-coloring vendors can be relevant, but
    // generic advertising/SEO articles cannot substitute for market evidence.
    if(/pozycjonowani[ae] stron|reklam[ay] google|social media|analiza konkurencji/.test(title) && !/piekar|chleb|pieczyw/.test(title))return false;
    return /piekar|chleb|pieczyw|bochen|zakwas|wypiek|maka|barwnik|piekarnicz/.test(all);
  }
  const words=fold([
    pick(context.answers,['idea_industry','idea_niche','industry']),
    pick(context.answers,['first_offer','idea_description','idea_offer'])].join(' '))
    .split(/[^a-z0-9]+/).filter(w=>w.length>=5 && !/^(?:chcialbym|chcialabym|chce|zalozyc|firma|firmy|biznes|lokalny|internetowy|produkcja|sprzedaz|klientow|klientami|uslugi|usluga)$/.test(w));
  // If the project did not include enough industry information, do not pretend
  // we can measure relevance; leave it for the model to treat as tentative.
  return !words.length || words.some(w=>all.includes(w) || (w.length>7&&all.includes(w.slice(0,-2))));
}

export function normalizeTavilyResults(payload){
  const results=Array.isArray(payload?.results)?payload.results:[];
  const out=[];const seen=new Set();
  for(const item of results){
    try{
      const u=new URL(item?.url||'');
      if(u.protocol!=='https:'||!u.hostname||seen.has(u.href))continue;
      seen.add(u.href);
      const title=clip(item.title||u.hostname,150);
      const snippet=clip(item.content||'',750);
      if(!snippet)continue;
      out.push({title,url:u.href,snippet,score:Number.isFinite(item.score)?item.score:null});
    }catch{}
  }
  return out;
}

export async function searchMarketTavily(context,{
  apiKey,fetchFn=fetch,maxSearches=2,onSearch=()=>{}
}={}){
  if(!apiKey)throw Error('Brak TAVILY_API_KEY. Uzupełnij plik .env.');
  // Two searches by default. Allow up to four only when the owner explicitly
  // raises DROP_LAB_TAVILY_SEARCHES_PER_ANALYSIS in .env (and accepts extra cost).
  const budget=Math.max(1,Math.min(Number(maxSearches)||2,4));
  const queries=buildMarketQueries(context).slice(0,budget);
  const place=isKnownPlace(clip(context.region,90))?clip(context.region,90):'';
  const product=pick(context.answers,['first_offer','idea_description','idea_offer'])||pick(context.answers,['idea_industry','industry']);
  if(budget>=3){
    queries.push(clip(bakeryContext(context)
      ? `${place} pieczywo zakup konsumpcja popyt dane statystyczne oficjalne raport badanie`
      : `${product} ${place} liczba klientów popyt statystyki oficjalny raport dane`,360));
  }
  if(budget>=4){
    queries.push(clip(bakeryContext(context)
      ? `${place} mąka piekarnicza piec do piekarni barwniki spożywcze dostawca oferta ceny`
      : `${product} ${place} koszty dostawcy narzędzia usługi cennik oficjalny`,360));
  }
  const unique=new Map();
  let searchesPerformed=0;
  for(let searchIndex=0;searchIndex<queries.length;searchIndex++){
    // When the first search already found priced bakery offers, spend the second
    // search on supplier costs rather than on a second price listing.
    if(searchIndex===1 && bakeryContext(context) && [...unique.values()].some(r=>/\b\d+(?:[,.]\d+)?\s*(?:zł|pln)(?![a-z])/i.test(r.snippet))){
      queries[1]='barwniki spożywcze do pieczywa proszki ekstrakty cena sklep dostawca';
    }
    const query=queries[searchIndex];
    const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),22000);
    try{
      onSearch({query});
      searchesPerformed++;
      const response=await fetchFn('https://api.tavily.com/search',{
        method:'POST',headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json'},
        body:JSON.stringify({query,search_depth:'basic',max_results:5,include_answer:false,include_images:false,include_raw_content:false,auto_parameters:false}),
        signal:ac.signal
      });
      const body=await response.json().catch(()=>({}));
      if(!response.ok)throw Error('Wyszukiwarka Tavily: '+clip(body?.detail?.error||body?.detail||body?.error||`HTTP ${response.status}`,180));
      for(const item of normalizeTavilyResults(body)){
        if(!relevantMarketResult(item,context))continue;
        if(!unique.has(item.url))unique.set(item.url,{...item,searchIntent:['competitors_and_prices','comparison_and_supplier_costs','demand_data','supplier_costs'][searchIndex]||'other'});
      }
    } finally {clearTimeout(timer);}
  }
  const results=[...unique.values()].slice(0,10);
  if(!results.length)throw Error('Wyszukiwarka nie zwróciła użytecznych źródeł związanych z ofertą. Nie można przedstawić tego jako badania rynku.');
  return {results,queries,searchesPerformed};
}
