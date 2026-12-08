/** DROP LAB v5.26.7: reject plainly unrelated *retrieved* search snippets.
 * This is a conservative topic gate, not evidence that a surviving source is
 * accurate, current, local or directly proves a particular assertion. */
const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const stop=new Set('start starting business businesses company services service product products sell customers client market local general offers offer minneapolis minnesota united states town industry idea a an the this that those how when with from into without for and are your about plan work shop store online physical city help needs customer revenue cost prices public business model analysis marketing guide research strategy market trends owner founder budget reserve cash payment pricing price hours weekly month monthly year capacity production clients marketing insurance costs equipment tools work first confirmed planned starting available service services business businesses customer customers local online digital website hosting advertising research analysis market launch plan warsztat sklep klient uslugi usluga lokalny rynek analiza badanie firma pomysl rozpoczecie prowadzenie firmy'.split(' '));
const terms=s=>new Set(normal(s).split(/[^a-z0-9]+/).filter(w=>w.length>=5&&!stop.has(w)).map(w=>w.slice(0,7)));
export function filterRelevantResearchSources(rows,context={}){
 if(!Array.isArray(rows))return [];
 const answers=Array.isArray(context.answers)?context.answers:[];
 const anchor=answers.filter(x=>/^(?:idea_industry|idea_description|idea_business_type|idea_maturity|idea_business_name|idea_product|idea_service)$/i.test(x.id||'')).map(x=>x.value).join(' ')
   ||answers.slice(0,8).map(x=>x.value).join(' ');
 const key=terms(anchor);
 const seen=new Set();
 return rows.filter(x=>{
  if(!x||!/^https?:\/\//i.test(String(x.url||'')))return false;
  const url=String(x.url).replace(/#.*$/,'').replace(/\/$/,'');if(seen.has(url))return false;
  const subject=normal((x.title||'')+' '+(x.snippet||''));
  // Generic agencies teaching SEO/market analysis are not industry competitors.
  const generic=/(?:how to (?:start|write|market|analyse|analyze)|seo (?:agency|strategy|services)|market research (?:agency|guide|tool)|business plan (?:template|generator))/i.test(subject);
  const found=[...terms(subject)].filter(t=>key.has(t));
  if(generic&&found.length<2)return false;
  if(key.size>=3&&found.length<2&&!([...terms(x.title)].some(t=>key.has(t))&&found.length===1))return false;
  seen.add(url);
  return true;
 }).slice(0,12);
}

/** Conservative identity check for competitor claims. Shared service words or
 * matching prices alone cannot establish that a different company is the source. */
export function competitorIdentityMatches(claim,source){
 const raw=String(claim||'').trim();
 const named=raw.match(/^(?:competitor\s+|konkurent\s+)?([^:—–]{2,75})\s*[:—–]/iu)?.[1]||raw.match(/^(?:competitor|konkurent)\s+(.+?)(?=\s+(?:offers?|provides?|charges?|oferuje|sprzedaje|kosztuje)\b)/iu)?.[1];
 if(!named)return false; // no defensible identity: no competitor-specific attribution
 const identity=normal(named).replace(/[^a-z0-9]+/g,' ').trim();
 const title=normal(source?.title).replace(/[^a-z0-9]+/g,' ');
 let host='';try{host=new URL(source.url).hostname.replace(/^www\./,'').split('.')[0];}catch{}
 const compact=x=>x.replace(/[^a-z0-9]/g,'');
 return identity.length>=3&&((' '+title+' ').includes(' '+identity+' ')||compact(identity)===compact(host));
}

/** A surviving URL is not sufficient evidence for a specific claim. */
export function filterMarketClaimReferences(refs,sources){
 const normUrl=x=>String(x||'').trim().replace(/#.*$/,'').replace(/\/$/,'');
 const byUrl=new Map((sources||[]).map(x=>[normUrl(x.url),x]));
 const numeric=x=>[...String(x||'').replace(/([£€$])\s*(\d+(?:[.,]\d+)?)/g,(_,u,v)=>`${v} ${u}`).matchAll(/\b(\d+(?:[.,]\d+)?)\s*(%|GBP|PLN|USD|EUR|£|€|\$|zł)(?=$|[\s,.;:!?])/gi)].map(m=>`${m[1].replace(',','.')}|${({zł:'PLN','$':'USD','£':'GBP','€':'EUR'})[m[2].toLowerCase()]||m[2].toUpperCase()}`);
 return (Array.isArray(refs)?refs:[]).filter(ref=>{
  const source=byUrl.get(normUrl(ref?.sourceUrl));if(!source||!ref.claim)return false;
  if(ref.sourceTitle&&normal(ref.sourceTitle)!==normal(source.title))return false;
  if(/competition|konkurencja/i.test(ref.section||'')&&!competitorIdentityMatches(ref.claim,source))return false;
  const subject=String(source.title||'')+' '+String(source.snippet||'');
  const hits=[...terms(ref.claim)].filter(w=>terms(subject).has(w));
  return hits.length>=2&&numeric(ref.claim).every(n=>numeric(subject).includes(n));
 });
}
