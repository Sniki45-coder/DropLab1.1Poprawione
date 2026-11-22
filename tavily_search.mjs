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
export function buildMarketQueries(context){
  const industry=pick(context.answers,['idea_industry','idea_niche','industry']) || 'biznes lokalny';
  const offer=pick(context.answers,['first_offer','idea_description','idea_offer']);
  const region=clip(context.region,80);
  const place=(region==='nieustalony'||!region)?'Polska':region;
  const label=clip(industry,85);
  const topic=clip(offer,90)||label;
  return [
    `${label} ${place} konkurenci oferta cennik`,
    `${topic} ${place} rynek trendy raport dane`
  ].map(q=>clip(q,360));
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
  const queries=buildMarketQueries(context).slice(0,Math.max(1,Math.min(Number(maxSearches)||2,2)));
  const unique=new Map();
  let searchesPerformed=0;
  for(const query of queries){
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
        if(!unique.has(item.url))unique.set(item.url,item);
      }
    } finally {clearTimeout(timer);}
  }
  const results=[...unique.values()].slice(0,10);
  if(!results.length)throw Error('Wyszukiwarka nie zwróciła użytecznych źródeł. Nie można przedstawić tego jako badania rynku.');
  return {results,queries,searchesPerformed};
}
