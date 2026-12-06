/** DROP LAB v5.26.7: reject plainly unrelated *retrieved* search snippets.
 * This is a conservative topic gate, not evidence that a surviving source is
 * accurate, current, local or directly proves a particular assertion. */
const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const stop=new Set('start starting business businesses company services service product products sell customers client market local general offers offer minneapolis minnesota united states town industry idea a an the this that those how when with from into without for and are your about plan work shop store online physical city help needs customer revenue cost prices public business model analysis marketing guide research strategy market trends warsztat sklep klient uslugi usluga lokalny rynek analiza badanie firma pomysl rozpoczecie prowadzenie firmy'.split(' '));
const terms=s=>new Set(normal(s).split(/[^a-z0-9]+/).filter(w=>w.length>=5&&!stop.has(w)).map(w=>w.slice(0,7)));
export function filterRelevantResearchSources(rows,context={}){
 if(!Array.isArray(rows))return [];
 const answers=Array.isArray(context.answers)?context.answers:[];
 const anchor=answers.filter(x=>/^(?:idea_industry|idea_description|idea_business_type|idea_maturity|idea_business_name|idea_product|idea_service)$/i.test(x.id||'')).map(x=>x.value).join(' ')
   ||answers.slice(0,8).map(x=>x.value).join(' ');
 const key=terms(anchor);
 return rows.filter(x=>{
  if(!x||!/^https?:\/\//i.test(String(x.url||'')))return false;
  const subject=normal((x.title||'')+' '+(x.snippet||''));
  // Generic agencies teaching SEO/market analysis are not industry competitors.
  const generic=/(?:how to (?:start|write|market|analyse|analyze)|seo (?:agency|strategy|services)|market research (?:agency|guide|tool)|business plan (?:template|generator))/i.test(subject);
  const found=[...terms(subject)].filter(t=>key.has(t));
  if(generic&&found.length===0)return false;
  if(key.size>=3&&found.length===0)return false;
  return true;
 }).slice(0,12);
}
