import './capacity_engine.js';
/** DROP LAB — confirmed offer contract shared by stages and finance.
 * Never invent a service, sale price or fulfilment duration. Preserve client
 * assertions separately from model assumptions. The examples live in tests.
 */
const clean=x=>String(x??'').replace(/[\x00-\x1f]+/g,' ').replace(/\s+/g,' ').trim();
const provisional=/^(?:preliminary|to_be_determined|unknown|needs_review|unconfirmed|hypothesis|inferred|ai_assumption|proposed|draft)$/i;
const norm=x=>clean(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim();
const money=x=>{const n=Number(String(x).replace(',','.'));return Number.isFinite(n)&&n>0&&n<=20_000_000?n:null;};
const minutes=x=>{const n=Number(x);return Number.isFinite(n)&&n>0&&n<=10080?n:null;};
const currencyCode=x=>String(x||'').trim().toUpperCase();
const wordNumbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,half:0.5,jeden:1,jedna:1,dwie:2,dwa:2,trzy:3,cztery:4,piec:5,'pięć':5,'pół':0.5};
const isoCurrency=x=>({'$':'USD','£':'GBP','€':'EUR','ZŁ':'PLN'})[currencyCode(x)]||currencyCode(x);
const countNumber=x=>wordNumbers[String(x).toLowerCase()]??Number(String(x).replace(',','.'));
const serviceTimePattern=/\b(\d+(?:[.,]\d{1,2})?|one|two|three|four|five|six|seven|eight|nine|ten|half|jeden|jedna|dwie|dwa|trzy|cztery|pięć|piec|pół)\s*(minutes?|mins?|min|minut(?:y|a|ę)?|hours?|hrs?|godzin(?:y|a|ę)?)\b/giu;
const forbiddenServiceIdentity=value=>/^(?:no (?:repair|shipping|rush|priority) included|(?:without|excluding|does not include) (?:repairs?|parts?|shipping)|(?:brak|bez) (?:naprawy?|wysyłki)|\d+(?:[.,]\d+)?\s*(?:minutes?|mins?|hours?)\s*(?:each)?|(?:not|no|without)\s+(?:included|provided))\.?$/i.test(clean(value));
// Previously a free-text fallback could turn "45 minutes each" into a service
// name. Reject duration/price fragments as identities; they may only describe
// a specific, named customer offer.
export function brokenServiceLabel(value){
 const name=clean(value);
 if(forbiddenServiceIdentity(name))return true;
 if(/^(?:\(?\s*)?(?:one|two|three|four|five|six|seven|eight|nine|ten|half|jeden|jedna|dwie|dwa|trzy|cztery|pięć|pół)\s+(?:hours?|hrs?|minutes?|mins?|minut(?:y|a|ę)?|godzin(?:y|a|ę)?)\b/i.test(name))return true;
 if(/^[\s(]*(?:(?:USD|GBP|PLN|EUR|\$|£|€|zł)\s*\d|\d+(?:[.,]\d+)?\s*(?:USD|GBP|PLN|EUR|zł|\$|£|€)\b)/i.test(name))return true;
 if(/\d+(?:[.,]\d+)?\s*(?:USD|GBP|PLN|EUR|zł|minutes?|mins?|hours?|minut[ayę]?|godzin[ay]?)\b/i.test(name)||/(?:\$|£|€)\s*\d/.test(name))return true;
 // A duration with a descriptive suffix is still not an offer identity.
 if(/^\(?\s*\d+(?:[.,]\d+)?\s*(?:minutes?|mins?|min|hours?|hrs?|godzin(?:y|a)?|minut(?:y|a|ę)?)\b/i.test(name))return true;
 return /^(?:\d+(?:[.,]\d+)?\s*(?:minutes?|mins?|min|hours?|hrs?|godzin(?:y|a)?)\b(?:\s+(?:each|per\s+(?:service|job|unit|item)))?\s*\)?)$/i.test(name)
  || /\(\s*(?:USD\s*|\$\s*|£\s*|€\s*)?\d+(?:[.,]\d+)?\s*(?:USD|PLN|GBP|EUR)?\s*$/i.test(name)
  || /(?:\$|£|€)\s*\d+(?:[.,]\d+)?\s*$/i.test(name);
}
function normaliseItem(value,source,currency){
 const entry=typeof value==='string'?{name:value}:value;
 if(!entry||typeof entry!=='object')return null;
 const name=clean(entry.name||entry.service||entry.title).slice(0,95);
 if(name.length<3||brokenServiceLabel(name)||forbiddenServiceIdentity(name))return null;
 const statedCurrency=currencyCode(entry.currency||currency);
 if(entry.currency&&statedCurrency!==currency)throw Error(`Service contract currency conflict: ${name} is ${statedCurrency}, project is ${currency}.`);
 const price=entry.price===null||entry.price===undefined?null:money(entry.price);
 const time=entry.serviceMinutes??entry.minutes??entry.durationMinutes;
 const serviceMinutes=time===undefined||time===null?null:minutes(time);
 if(entry.price!==undefined&&entry.price!==null&&price===null)throw Error(`Invalid confirmed service price: ${name}`);
 if(time!==undefined&&time!==null&&serviceMinutes===null)throw Error(`Invalid confirmed service duration: ${name}`);
 return {name,price,serviceMinutes,source};
}
// Parse a complete, explicitly bounded service clause; the price/time may be
// reversed, parenthesised, or introduced with a field label. Do not bind a
// global budget, weekly hours, or an adjacent service's numbers to this row.
function parseBoundedClause(value,source,currency){
 let clause=String(value||'').trim().replace(/^(?:(?:service|type|usługa|typ)\s+)?[A-D1-4]\s*[:.)]\s*/i,'').replace(/^(?:services?|offer|usługi|oferta|zakres usług)\s*[:—-]\s*/i,'');
 const amounts=[...clause.matchAll(/(?:(USD|GBP|PLN|EUR|\$|£|€|zł)\s*(\d+(?:[.,]\d{1,2})?)(?:\s*(USD|GBP|PLN|EUR|zł|\$|£|€))?|(\d+(?:[.,]\d{1,2})?)\s*(USD|GBP|PLN|EUR|zł|\$|£|€))/giu)];
 const times=[...clause.matchAll(serviceTimePattern)];
 if(amounts.length!==1||times.length!==1)return null;
 const a=amounts[0],t=times[0],end=Math.max(a.index+a[0].length,t.index+t[0].length);
 const suffix=clause.slice(end).trim();
 if(!/^(?:\s*[,.)\]]*\s*(?:hands?[- ]on(?:\s+(?:work|time|bench time))?|bench(?:\s+time)?|each|per\s+(?:service|job|unit|item|rod|repair)|roboczych|pracy|na\s+(?:usługę|sztukę))?\s*[,.)\]]*\s*)$/i.test(suffix))return null;
 let name=clause.slice(0,Math.min(a.index,t.index)).replace(/\s*(?:\b(?:at|for|takes|costs|price|time|duration|cena|czas|za)\s*[:=]?\s*)?[,:(\[\s–—-]*$/i,'').trim();
 name=name.replace(/^(?:(?:service|type|usługa|typ)\s+)?[A-D]\s*[:.)]\s*/i,'').trim();
 if(name.length<3||name.length>95||brokenServiceLabel(name)||/\b(?:budget|reserve|weekly|per week|i want|i have|i offer|starting capital|budżet|rezerwa|tygodniowo)\b/i.test(name))return null;
 const codes=[a[1],a[3],a[5]].filter(Boolean).map(isoCurrency);
 if(codes.some(iso=>iso!==currency))throw Error(`Service input currency ${codes.find(iso=>iso!==currency)} conflicts with project ${currency}; confirm before financial modelling.`);
 const duration=countNumber(t[1])*(/^(?:hours?|hrs?|godzin)/i.test(t[2])?60:1);
 return normaliseItem({name,price:a[2]||a[4],serviceMinutes:duration,currency},source,currency);
}
function boundedRows(text,source,currency){
 const rows=[];
 // A natural-language list is a single sentence of complete offers. In
 // particular, comma + duration belongs to the SAME service, whereas comma
 // + or/and starts the next offer. Parenthesised separators are not split.
 const intro=text.match(/\b(?:(?:(?:only|just|exactly|initially)\s+)*(one|two|three|four|[1-4]|dwie|dwa|trzy|cztery)\s+)?(?:services?|service types|usługi|zakres usług)\s*[:—-]\s*/iu);
 if(intro){
  const body=text.slice(intro.index+intro[0].length).split(/\.(?=\s|$)|[!?]/)[0];
  let depth=0,start=0;const parts=[];
  for(let i=0;i<body.length;i++){
   if(body[i]==='('||body[i]==='['){depth++;continue;}
   if(body[i]===')'||body[i]===']'){depth=Math.max(0,depth-1);continue;}
   if(depth)continue;
   const sep=body.slice(i).match(/^(?:[;\n]\s*|,\s*(?:or|and|lub|albo|oraz)\s+|\s+(?:or|and|lub|albo|oraz)\s+)/i);
   if(!sep)continue;
   // Only a separator after a complete service can introduce the next one.
   const part=body.slice(start,i).trim();
   if(!parseBoundedClause(part,source,currency))continue;
   parts.push(part);start=i+sep[0].length;i=start-1;
  }
  parts.push(body.slice(start).trim());
  const parsed=parts.map(part=>parseBoundedClause(part,source,currency));
  const declared=intro[1]?countNumber(intro[1]):null;
  if(parsed.length>=2&&parsed.length<=4&&parsed.every(Boolean)&&(!declared||parsed.length===declared))return parsed;
 }

 const labels=[...text.matchAll(/(?:^|[;,.\n]\s*|\b(?:services|usługi)\s*:\s*|\band\s+|\boraz\s+)(?:(?:service|type|usługa|typ)\s+)?([A-D])\s*[:.)]\s*/giu)];
 if(labels.length>=2){
  for(let i=0;i<labels.length;i++){
   const start=labels[i].index+labels[i][0].length;
   const part=text.slice(start,labels[i+1]?.index??text.length).split(/[;\n]|\.(?=\s+[A-Z])/)[0];
   const item=parseBoundedClause(part,source,currency);if(item)rows.push(item);
  }
  if(rows.length===labels.length)return rows;
  rows.length=0;
 }
 // Explicit parenthesised terms, including reversed order and semicolon inside parentheses.
 for(const m of text.matchAll(/([^;\n()]{3,110}?)\s*\(([^()\n]{3,130})\)/gu)){
  const name=m[1].split(/[,;]|\s+(?:and|oraz)\s+/i).at(-1).trim();
  const row=parseBoundedClause(name+' ('+m[2]+')',source,currency);if(row)rows.push(row);
 }
 return rows;
}
function fromCustomerAnswer(value,source,currency){
 const text=String(value||'').slice(0,20000);const entries=boundedRows(text,source,currency);
 if(entries.length>=2)return entries;
 // Explicit A/B service clauses (including "and 30 minutes hands-on").
 const labelled=/(?:^|[.;\n]\s*|\bservices\s*:\s*)\s*(?:service\s+|type\s+)?([A-D])\s*[:)]\s*/giu;
 for(const m of text.matchAll(labelled)){
  const part=text.slice(m.index+m[0].length,m.index+m[0].length+180).split(/[;\n!?]/)[0];
  const pair=part.match(/^(.{3,95}?)\s*[,:(–—-]?\s*(?:(USD|GBP|PLN|EUR|\$|£|€)\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(USD|GBP|PLN|EUR))\s*(?:,|\band\b|\bwith\b|[-–—/])\s*(\d{1,5})\s*(?:minutes?|mins?|min|minut(?:y|a|ę)?)\b/i);
  if(!pair)continue;
  const c=currencyCode(pair[2]||pair[5]);const iso=({'$':'USD','£':'GBP','€':'EUR'})[c]||c;
  if(iso!==currency)throw Error('Service input currency '+iso+' conflicts with project '+currency);
  const item=normaliseItem({name:pair[1].trim().replace(/[,:(–—-]+$/,'').trim(),price:pair[3]||pair[4],serviceMinutes:Number(pair[6]),currency:iso},source,currency);
  if(item)entries.push(item);
 }
 // A common confirmed customer form is "service at 65 USD with 45 minutes hands-on".
 // Earlier versions recognised only bracketed prices and could promote a trailing
 // limitation such as "no repair included" into a revenue-stream name.
 const natural=/(?:^|[:;,]\s*|\band\s+)([^:;,\n]{5,115}?)\s+at\s+(\d+(?:[.,]\d{1,2})?)\s*(USD|PLN|GBP|EUR)\s+with\s+(\d{1,5})\s*(?:minutes?|mins?|min)(?:\s+(?:hands?[- ]on|per\s+(?:service|job|unit)))?/giu;
 for(const match of text.matchAll(natural)){
  const name=clean(match[1].replace(/^(?:only\s+\w+\s+services?|services?|offer|usługi|oferta|zakres usług)\s*:?\s*/i,'').replace(/^(?:and|oraz)\s+/i,''));
  if(!name||name.length>95||brokenServiceLabel(name))continue;
  if(String(match[3]).toUpperCase()!==currency)throw Error('Service input currency '+match[3]+' conflicts with project '+currency);
  const item=normaliseItem({name,price:match[2],serviceMinutes:Number(match[4]),currency:match[3]},source,currency);
  if(item)entries.push(item);
 }

 // A labelled customer list: Service name (55 USD, 45 min), followed by others.
 // No prices or times are inferred from unrelated prose or from AI-generated plans.
 const bracket=/([^;\n()]{3,110}?)\s*\(\s*(?:USD\s*|\$\s*)?(\d+(?:[.,]\d{1,2})?)\s*(USD|PLN|GBP|EUR|\$|£|€)?\s*[,/\-–—]\s*(\d{1,5})\s*(?:minutes?|mins?|min|minute|minut(?:y|a|ę)?)(?:\s+(?:each|hands?[- ]on|per\s+(?:service|job|unit|item)))?\s*\)/giu;
 for(const match of text.matchAll(bracket)){
  let name=clean(match[1].replace(/^(?:services?|offer|usługi|oferta|zakres usług)\s*:\s*/i,'').replace(/^[\s,;\-–—]+/,''));
  // Avoid accepting whole paragraphs as a service label.
  const split=name.split(/(?:\s*[,;]\s*|\s+and\s+|\s+oraz\s+)/i);name=clean(split.at(-1)).replace(/^(?:and|oraz)\s+/i,'');
  const moneyType=match[3]==='$'?'USD':match[3]==='£'?'GBP':match[3]==='€'?'EUR':match[3]?match[3].toUpperCase():match[0].includes('$')?'USD':null;
  if(!moneyType)continue;
  if(moneyType!==currency)throw Error(`Service input currency ${moneyType} conflicts with project ${currency}; confirm before financial modelling.`);
  if(!name||name.length>90||brokenServiceLabel(name))continue;
  const item=normaliseItem({name,price:match[2],serviceMinutes:Number(match[4]),currency:moneyType},source,currency);
  if(item)entries.push(item);
 }
 for(const line of text.split(/[\n;]+/)){
  const match=line.match(/^\s*(?:[-*]\s*)?(.{3,90}?)\s*(?:[:–—-]\s*|\s+)(?:USD\s*|\$\s*)?(\d+(?:[.,]\d{1,2})?)\s*(USD|GBP|PLN|EUR|\$|£|€)?\s*(?:[,/–—-])\s*(\d{1,5})\s*(?:minutes?|mins?|min|minute|minut(?:y|a|ę)?)\b(?:\s+(?:each|per\s+(?:service|job|unit|item)))?/i);
  if(!match)continue;
  const currencyInLine=match[3]==='$'?'USD':match[3]==='£'?'GBP':match[3]==='€'?'EUR':match[3]?match[3].toUpperCase():match[0].includes('$')?'USD':null;
  if(!currencyInLine)continue;
  if(currencyInLine!==currency)throw Error(`Service input currency ${currencyInLine} conflicts with project ${currency}; confirm before financial modelling.`);
  const name=clean(match[1].replace(/^(?:services?|offer|usługi|oferta|zakres usług)\s*:\s*/i,''));
  if(brokenServiceLabel(name))continue;
  const item=normaliseItem({name,price:match[2],serviceMinutes:Number(match[4]),currency:currencyInLine},source,currency);
  if(item)entries.push(item);
 }
 return entries.map(item=>({...item,name:item.name.replace(/^(?:(?:service|type)\s+)?[A-D]\s*[:)]\s*/i,'').replace(/[,;]+$/,'').trim()}));
}
function confirmedSingleServiceFacts(answers,currency){
 const found=[];
 for(const [id,entry] of Object.entries(answers||{})){
  if(provisional.test(entry?.informationStatus||entry?.status||''))continue;
  const text=String(entry?.value??entry?.answer??entry??'').slice(0,2500);
  if(!/(?:one service only|only one service|single (?:service|offer)|one kind of service|jedna uslug|jedna usług)/i.test(text))continue;
  const prices=[...text.matchAll(/(\d{1,6}(?:[.,]\d{1,2})?)\s*(USD|GBP|PLN|EUR)\s*(?:per|\/)\s*(book|repair|job|service|unit|item|order|visit|binding)\b/gi)];
  const times=[...text.matchAll(/\b(\d{1,5})\s*(?:minutes?|mins?|min)\b/gi)];
  if(prices.length!==1||times.length!==1||currencyCode(prices[0][2])!==currency)continue;
  const price=money(prices[0][1]),serviceMinutes=minutes(times[0][1]);
  if(price&&serviceMinutes)found.push({price,serviceMinutes,source:'customer.answers.'+id});
 }
 if(!found.length||found.some(x=>x.price!==found[0].price||x.serviceMinutes!==found[0].serviceMinutes))return null;
 return found[0];
}
function approvedNames(answers){
 for(const [id,entry] of Object.entries(answers||{})){
  if(!/(?:idea_description|first_offer|services|offer|product)/i.test(id))continue;
  if(provisional.test(entry?.informationStatus||''))continue;
  const text=String(entry?.value??entry??'');
  const match=text.match(/(?:\bservices\b(?:\s+(?:include|are))?|\bservice types\b|\busługi\s*(?:to|obejmują)?\b|\bzakres usług\b)\s*[:—-]\s*([^\n.!?]+)/i);
  if(!match)continue;
  const parts=match[1].split(/\s*[,;]\s*|\s+(?:and|oraz)\s+/i).map(clean);
  if(parts.some(x=>brokenServiceLabel(x)||/[()]/.test(x)))continue;
  const names=parts.filter(x=>x.length>=4&&x.length<=75&&!/^(?:and more|etc|other|optionally|optional|eventually|może|ewentualnie|opcjonalnie)/i.test(x));
  if(names.length>=2&&names.length<=4)return names;
 }
 return [];
}
function combine(rows,source){
 const result=[];
 for(const r of rows){
  const key=norm(r.name);const prior=result.find(x=>norm(x.name)===key);
  if(!prior){result.push(r);continue;}
  for(const field of ['price','serviceMinutes']){
   if(prior[field]!==null&&r[field]!==null&&prior[field]!==r[field])throw Error(`Conflicting confirmed service ${field}: ${r.name} (${source}).`);
   if(prior[field]===null&&r[field]!==null)prior[field]=r[field];
  }
 }
 return result;
}
/** Build a canonical list exclusively from explicit customer/approved fields.
 * Existing projects may lack structured service catalogs, so parse confirmed
 * price + time statements as a backward-compatible migration at request time.
 */
export function buildServiceContract(input){
 const currency=currencyCode(input?.currency||input?.project?.currency||'PLN');
 const draft=input?.product?.draft||{};
 const structured=[input?.product?.approvedServiceCatalog,draft.approvedServiceCatalog,draft.approvedRevenueServices,input?.approvedServiceCatalog];
 const customer=input?.project?.answers||{};let items=[];let corruptedCatalog=false;
 for(const [index,list] of structured.entries())if(Array.isArray(list)&&list.length){
  corruptedCatalog=list.some(x=>brokenServiceLabel(typeof x==='string'?x:(x?.name||x?.service||x?.title))||forbiddenServiceIdentity(typeof x==='string'?x:(x?.name||x?.service||x?.title)));
  items=list.map(x=>normaliseItem(x,`approved:catalog:${index}`,currency)).filter(Boolean);break;
 }
 const explicitRows=[];
 for(const [id,entry] of Object.entries(customer)){
  const question=String(input?.project?.questionTexts?.[id]||'');
  if(/(?:competitor|konkurenc|rival|research|market_sources|source_)/i.test(id+' '+question))continue;
  if(!entry||provisional.test(entry.informationStatus||entry.status||''))continue;
  explicitRows.push(...fromCustomerAnswer(entry.value??entry.answer??entry,`client:${id}`,currency));
 }
 // Structured approved catalog fixes which identities are in scope. Client
 // answers may add an exact price/duration ONLY for one of those identities.
 const fromAnswers=combine(explicitRows,'answers');
 // Older projects saved an incorrectly parsed catalogue during Product stage.
 // Rebuild it from *confirmed customer price + duration statements*, never
 // from an AI guess. This happens at stage 7 without editing saved stages 1-6.
 if(corruptedCatalog||items.length&&items.some(row=>brokenServiceLabel(row.name)||forbiddenServiceIdentity(row.name))){
  const alternative=structured.find(list=>Array.isArray(list)&&list.length>=2&&list.length<=4&&list.every(x=>{const n=typeof x==='string'?x:(x?.name||x?.service||x?.title);return clean(n).length>=3&&!brokenServiceLabel(n); }));
  if(fromAnswers.length>=2&&fromAnswers.length<=4&&fromAnswers.every(row=>row.price!==null&&row.serviceMinutes!==null)&&items.every(row=>fromAnswers.some(x=>norm(x.name)===norm(row.name))))items=fromAnswers;
  else if(alternative)items=alternative.map(x=>normaliseItem(x,'approved:recovered_catalog',currency)).filter(Boolean);
  else throw Error('FINANCE_SERVICE_CATALOG_CORRUPT: A duration or price was saved as a service name, and verified customer inputs are insufficient to repair it.');
  console.info('[DROP LAB service contract] rebuilding malformed legacy service catalogue from confirmed customer answers');
 }
 if(!items.length){
  if(fromAnswers.length>=2)items=fromAnswers;
  else{
   const named=(Array.isArray(draft.approvedRevenueTypes)?draft.approvedRevenueTypes:Array.isArray(draft.revenueStreams)?draft.revenueStreams:approvedNames(customer));
   if(Array.isArray(named)&&named.length>=1){
    if(named.some(x=>brokenServiceLabel(typeof x==='string'?x:(x?.name||x?.service||x?.title))))throw Error('FINANCE_SERVICE_CATALOG_CORRUPT: Invalid legacy service fragment without sufficient confirmed customer evidence.');
    items=named.map(x=>normaliseItem(x,'approved:offer',currency)).filter(Boolean);
   }
  }
  if(!items.length&&fromAnswers.length===1&&/^client:.*(?:first_offer|services|offer|product)/i.test(fromAnswers[0].source))items=fromAnswers;
 }
 // A clearly declared single service with a price and a measured duration
 // must not lose its time merely because streams[] is omitted by design.
 const single=globalThis.DLCapacity.singleServiceFromAnswers(customer,currency)||confirmedSingleServiceFacts(customer,currency);
 if(single&&items.length<=1){
  if(!items.length){const title=clean(draft.name||'').slice(0,95);if(title)items=[{name:title,price:single.price,serviceMinutes:single.serviceMinutes,source:single.source}];}
  else for(const field of ['price','serviceMinutes']){
   if(items[0][field]!==null&&items[0][field]!==single[field])throw Error('Confirmed single-service '+field+' differs from approved offer.');
   items[0][field]=single[field];
  }
 }
 items=combine(items,'approved catalog');
 for(const match of fromAnswers){
  const item=items.find(x=>norm(x.name)===norm(match.name));
  if(!item)continue; // do not secretly add unapproved sales lines
  for(const field of ['price','serviceMinutes']){
   if(item[field]!==null&&match[field]!==null&&item[field]!==match[field])throw Error(`Customer-approved ${field} conflict for ${item.name}`);
   if(item[field]===null)item[field]=match[field];
  }
 }
 // Only enumerate explicit separate offers; never manufacture a second service.
 if(items.length>4)items=[];
 return {currency,services:items.map((row,i)=>({...row,id:`SVC-${String(i+1).padStart(3,'0')}`,currency})),source:items.length?'customer_or_approved_offer':'not_confirmed'};
}

/** Repair only the corrupted service metadata in an unfinished saved project.
 * The original answer text, approved offer prose and completed PDF are untouched. */
export function recoverSnapshotServiceCatalog(snapshot,currency){
 const p=snapshot?.productDevelopment;
 if(!currency||!p?.approved||snapshot?.financialPlanning?.completed)return snapshot;
 const old=p.approvedServiceCatalog;
 if(!Array.isArray(old)||!old.length||!old.some(x=>brokenServiceLabel(typeof x==='string'?x:x?.name)))return snapshot;
 const answers=Array.isArray(snapshot.answers)?Object.fromEntries(snapshot.answers.filter(x=>x?.id).map(x=>[x.id,x])):snapshot.answers;
 const questionTexts=Object.fromEntries((Array.isArray(snapshot.questions)?snapshot.questions:[]).map(q=>[q.id,q.prompt]));
 try{
  const contract=buildServiceContract({project:{currency,answers,questionTexts},product:p});
  if(contract.services.length<2||contract.services.some(x=>x.price===null||x.serviceMinutes===null))return snapshot;
  console.info('[DROP LAB service catalog recovery]',JSON.stringify({stage:4,count:contract.services.length,method:'validated-contract'}));
  return {...snapshot,productDevelopment:{...p,approvedServiceCatalog:contract.services}};
 }catch(error){console.info('[DROP LAB service catalog recovery]',JSON.stringify({stage:4,status:'unresolved',code:String(error?.message||'').split(':')[0].slice(0,100)}));return snapshot;}
}
