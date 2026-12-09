/* DROP LAB deterministic throughput guard — customer-confirmed time and unit limits only.
 * Distributes the real requested stream mix; AI suggestions never become capacity.
 */
(function(root){
 'use strict';
 const positive=v=>{const n=typeof v==='number'?v:Number(v);return Number.isFinite(n)&&n>0?n:null;};
 const money=n=>Math.round((n+Number.EPSILON)*100)/100;
 const confirmed=x=>x?.confirmed===true||['customer_confirmed','confirmed_by_user'].includes(x?.status||x?.source);
 function confirmedCapacity(x){
  if(!x||typeof x!=='object'||!confirmed(x))return null;
  const unitsPerWeek=positive(x.unitsPerWeek),monthlyUnits=positive(x.unitsPerMonth),unitsPerMonth=unitsPerWeek===null?monthlyUnits:Math.min(monthlyUnits??Infinity,4*unitsPerWeek),staffHoursPerMonth=positive(x.staffHoursPerMonth),
   weeklyMinutes=positive(x.minutesPerWeek)||(positive(x.staffHoursPerWeek)?positive(x.staffHoursPerWeek)*60:null);
  // Four real weeks are always present in a calendar month. Do not silently
  // assume 4.33 weeks for a hard limit: shorter months must also be feasible.
  const monthlyMinutes=positive(x.minutesPerMonth)||(staffHoursPerMonth?staffHoursPerMonth*60:null);
  const minutesPerMonth=weeklyMinutes===null?monthlyMinutes:Math.min(monthlyMinutes??Infinity,4*weeklyMinutes);
  const weeklyServiceLimits=x.weeklyServiceLimits&&typeof x.weeklyServiceLimits==='object'?x.weeklyServiceLimits:{};
  return {unitsPerMonth,...(unitsPerWeek!==null?{unitsPerWeek}:{}),minutesPerMonth:minutesPerMonth??null,minutesPerWeek:weeklyMinutes,adminMinutesPerWeek:positive(x.adminMinutesPerWeek),weeksPerMonth:weeklyMinutes?4:null,
   streamLimits:x.streamLimits&&typeof x.streamLimits==='object'?x.streamLimits:{},weeklyServiceLimits};
 }
 function apportion(requested,max,weights){
  let counts=requested.map(n=>Math.max(0,Math.floor(n)));
  const required=counts.reduce((sum,n,i)=>sum+n*weights[i],0);
  if(!Number.isFinite(max)||max<0||required<=max)return counts;
  const ratio=max/required;
  const exact=counts.map(n=>n*ratio),out=exact.map((v,i)=>Math.min(counts[i],Math.floor(v)));
  let remaining=max-out.reduce((s,n,i)=>s+n*weights[i],0);
  // Largest fractional remainder, then largest unserved demand, all measured
  // in the actual per-stream time budget (not in arbitrary transaction totals).
  while(true){
   const requestedTotal=counts.reduce((sum,n)=>sum+n,0),currentTotal=out.reduce((sum,n)=>sum+n,0);
   // Keep the demand mix: do not fill spare minutes exclusively with the
   // shortest service and silently change the business model. Rounding can
   // shift shares by up to 3 percentage points.
   const mixDrift=i=>counts.length<2||requestedTotal===0||currentTotal===0?0:Math.max(...counts.map((n,k)=>Math.abs((out[k]+(i===k?1:0))/(currentTotal+1)-n/requestedTotal)));
   const eligible=out.map((n,i)=>({i,score:exact[i]-n,shortage:counts[i]-n,weight:weights[i],drift:mixDrift(i)}))
    .filter(x=>x.shortage>0&&x.weight<=remaining+1e-8&&x.drift<=0.03+1e-9)
    .sort((a,b)=>b.score-a.score||b.shortage-a.shortage||a.i-b.i);
   if(!eligible.length)break;
   const k=eligible[0].i;out[k]++;remaining-=weights[k];
  }
  return out;
 }

 // A single, explicitly priced service can be recorded in a free-text answer.
 // Do not turn marketing goals, prices from competitors, or AI guesses into confirmed facts.
 function singleServiceFromAnswers(answers,currency='USD'){
  const entries=Array.isArray(answers)?answers.map((r,i)=>[r?.id||String(i),r]):Object.entries(answers||{});
  const found=[];
  for(const [id,entry] of entries){
   if(entry?.informationStatus&&/^(?:unconfirmed|unknown|preliminary|to_be_determined|needs_review|ai_assumption)$/i.test(String(entry.informationStatus)))continue;
   const txt=String(entry?.value??entry?.answer??entry??'').slice(0,2500);
   const explicitSingle=/(?:one service only|one service\s*:|only one service|single (?:service|offer)|one kind of service|jedna uslug|jedna usług|one small hole|one hole per item|jedną (?:małą )?dziurę|jedna (?:mała )?dziura)/i.test(txt);
   if(!explicitSingle)continue;
   const rx=/(\d{1,6}(?:[.,]\d{1,2})?)\s*(USD|PLN|GBP|EUR)\s*(?:per|\/)\s*(batch|parti[aeęi]|book|repair|job|service|unit|item|order|visit|volume|binding|sztuk[aeę]?|zleceni[aeę])\b/gi;
   const priced=[...txt.matchAll(rx)];
   if(!priced.length){const match=txt.match(/(?:\bfor\s+|\bza\s+)(\d{1,6}(?:[.,]\d{1,2})?)\s*(USD|PLN|GBP|EUR)\b/i);if(match)priced.push([match[0],match[1],match[2],/(?:\bper batch\b|\bone batch\b|\ba batch\b)/i.test(txt)?'batch':/\bparti[aeęi]\b/i.test(txt)?'partia':currency==='PLN'?'naprawa':'repair']);}
   const time=[...txt.matchAll(/\b(\d{1,5})\s*(?:minutes?|mins?|minut(?:es?|y|a|ę)?|min)\b/gi)];
   if(priced.length!==1||time.length!==1)continue;
   if(priced[0][2].toUpperCase()!==String(currency).toUpperCase())continue;
   const price=Number(priced[0][1].replace(',','.')),serviceMinutes=Number(time[0][1]);
   if(price>0&&price<=20000000&&serviceMinutes>0&&serviceMinutes<=10080)
    {const batch=txt.match(/(?:\b(?:one|a|each)\s+batch\s+of\s+(?:up to\s+)?|\b(?:partia|partię)\s+(?:do\s+)?)(\d{1,5})\s+(?:mounted\s+)?(?:\d{1,3}\s*mm\s+)?([\p{L}]+)/iu);
    found.push({price,serviceMinutes,unit:priced[0][3],...(batch?{batchSize:Number(batch[1]),batchItem:batch[2]}:{}),currency:String(currency).toUpperCase(),source:'customer.answers.'+id,confirmed:true});}
  }
  if(!found.length)return null;
  if(found.some(x=>x.price!==found[0].price||x.serviceMinutes!==found[0].serviceMinutes||x.unit!==found[0].unit||(x.batchSize&&found[0].batchSize&&x.batchSize!==found[0].batchSize)))return null;
  return found[0];
 }
 function capacityFromAnswers(answers,questionTexts={}){
  // Accept only customer-confirmed answers. A model-authored recommendation
  // about someone else's schedule is not evidence of founder availability.
  const rows=Array.isArray(answers)?answers.map(v=>({id:v?.id,value:v?.value??v?.answer,status:v?.informationStatus??v?.status}))
   :Object.entries(answers||{}).map(([id,v])=>({id,value:typeof v==='object'&&v!==null?v.value:v,status:typeof v==='object'&&v!==null?v.informationStatus??v.status:null}));
  let monthlyUnits=null,weeklyUnits=null,unitsEvidence=null;
  for(const entry of rows){
   if(entry.status && !/^(?:confirmed|confirmed_by_user|customer_confirmed)$/i.test(String(entry.status)))continue;
   const txt=String(entry.value||'').trim();
   const direct=txt.match(/(?:maksymalnie|najwyzej|najwyżej|limit(?:em)?|nie więcej niż|can (?:handle|complete|process)|at most|no more than|capacity (?:of|is))\s*[:–-]?\s*(\d{1,5})\s*(?:[\p{L}\s]{0,40}?)\s*(?:miesiecznie|miesięcznie|na miesiąc|per month|monthly)\b/iu);
   if(direct){const n=Number(direct[1]);if(n>0&&n<=100000){monthlyUnits=Math.min(monthlyUnits??Infinity,n);unitsEvidence=txt.slice(0,200);}}
   const weeks=txt.matchAll(/(?:hard\s+cap\s+of|(?:maximum|max|cap|limit)\s*(?:of|is|:)?|at most|no more than|maksymalnie|najwyżej|nie więcej niż|limit)\s*(\d{1,5})\s+([\p{L}]+(?:\s+[\p{L}]+){0,3})\s+(?:per\s+week|weekly|a\s+week|na\s+tydzień|tygodniowo|w\s+tygodniu)\b/giu);
   for(const week of weeks)if(week&&!/(?:\bhours?\b|\bhrs?\b|\bminutes?\b|\bmins?\b|godzin|minut)/i.test(week[2])){const n=Number(week[1]);if(n>0&&n<=100000){weeklyUnits=Math.min(weeklyUnits??Infinity,n);unitsEvidence=txt.slice(0,200);}}
  }
  for(const entry of rows){
   if(entry.status && !/^(?:confirmed|confirmed_by_user|customer_confirmed)$/i.test(String(entry.status)))continue;
   const txt=String(entry.value||'').trim();
   const question=String(questionTexts?.[entry.id]||'');
   // A definite availability statement or an answer to a capacity question;
   // never reinterpret a marketing target or AI estimate as working hours.
   const availability=/\b(?:i can|i have|i will work|can spend|i'm available|available|dedicate|devote|work on|only have|maximum|at most|no more than|weekly limit|hours available|mogę|moge|mam|dostępn|dostepn|poświęc|poswiec|pracować|pracowac|limit|maksymalnie|tylko)\b/i.test(txt);
   const capacityQuestion=/(?:\b(?:availability|available|dedicate|devote|commit|working\s+(?:hours|time)|time\s+for\s+(?:the\s+)?business|time\s+(?:can|will|could|do)\s+you|can\s+you\s+spend|weekly\s+time|hours\s+(?:can|will|could|do)\s+you|hours\s+available)\b|ile\s+godzin\s+(?:masz|możesz|mozesz|poświęcisz|poswiecisz)|czas\s+(?:na\s+(?:biznes|firmę|firme)|pracy)|dostępność|dostepnosc)/i.test(question);
   if(!availability&&!capacityQuestion)continue;
   // When a sentence says "6 hours of repairs and 2 hours of admin per week",
   // the 2 hours are NOT the available repair capacity.
   const leadingRole=txt.match(/\b(\d{1,3}(?:[.,]\d{1,2})?)\s+(?:production|repair|bench|hands[- ]on|service|fulfilment|fulfillment|produkcyjnych|produkcyjne)\s+(hours?|hrs?|h|minutes?|mins?|godzin(?:y|a|ę)?|minut(?:y|a)?)\b[^.!?\n]{0,125}\b(?:per\s+week|each\s+week|every\s+week|weekly|a\s+week|tygodniowo|na\s+tydzień|w\s+tygodniu)\b/i);
   const tagged=leadingRole||txt.match(/\b(\d{1,3}(?:[.,]\d{1,2})?)\s*(hours?|hrs?|h|godzin(?:y|a|ę)?)\s+(?:(?:of|on|for|na)\s+)?(?:hands?[- ]on\s+)?(?:repair(?:s| work)?|bench\s+work|production|fulfilment|fulfillment|service\s+work|napraw(?:y|ę|y ręczne)?|produkcj[\p{L}]*)(?![\p{L}])[^.!?\n]{0,125}\b(?:per\s+week|each\s+week|every\s+week|weekly|a\s+week|tygodniowo|na\s+tydzień|w\s+tygodniu)\b/iu);
   const weekly=tagged||txt.match(/(?:^|\b)(\d{1,3}(?:[.,]\d{1,2})?)\s*(hours?|hrs?|h|godzin(?:y|a|ę)?|minut(?:y|a)?|minutes?|mins?)\s*(?:(?:per|a|each|every|\/)\s*)?(?:week|weekly|tydzień|tydzien|tygodniowo|tyg\.?)(?![a-z])/iu)
    ||txt.match(/(?:per\s+week|weekly|tygodniowo|tydzień|tydzien|tyg\.?)[^0-9]{0,15}(\d{1,3}(?:[.,]\d{1,2})?)\s*(hours?|hrs?|h|godzin(?:y|a|ę)?|minut(?:y|a)?|minutes?|mins?)/iu);
   if(!weekly)continue;
   // A standalone administrative allowance does not constrain repair hours.
   if(!tagged&&/\b(?:admin|administration|marketing|paperwork|korespondencj|administracj)\b/i.test(txt.slice(Math.max(0,weekly.index-24),weekly.index+weekly[0].length+18)))continue;
   const amount=Number(weekly[1].replace(',','.'));
   const inMinutes=/^(?:min|minute|minut)/i.test(weekly[2]);
   const minutes=amount*(inMinutes?1:60);
   const admin=txt.match(/\b(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:(?:separate|additional|extra)\s+)?(hours?|hrs?|h|minutes?|mins?|godzin(?:y|a|ę)?|minut(?:y|a)?)\s+(?:(?:of|on|for|na)\s+)?(?:admin|administration|paperwork|administracj[\p{L}]*)(?![\p{L}])/iu);
   const adminLeading=txt.match(/\b(\d{1,3}(?:[.,]\d{1,2})?)\s+(?:separate\s+)?(?:admin|administrative|administration|administracyjnych|administracyjne)\s+(hours?|hrs?|h|minutes?|mins?|godzin(?:y|a|ę)?|minut(?:y|a)?)/i);
   const adminMatch=admin||adminLeading;
   const adminMinutes=adminMatch?Number(adminMatch[1].replace(',','.'))*(/^(?:min)/i.test(adminMatch[2])?1:60):null;
   if(minutes>0&&minutes<=7*24*60)return {confirmed:true,status:'customer_confirmed',unitsPerMonth:monthlyUnits,...(weeklyUnits!==null?{unitsPerWeek:weeklyUnits}:{}),minutesPerWeek:minutes,adminMinutesPerWeek:adminMinutes,evidence:txt.slice(0,200),sourceQuestion:entry.id};
  }
  return monthlyUnits||weeklyUnits?{confirmed:true,status:'customer_confirmed',unitsPerMonth:monthlyUnits,...(weeklyUnits!==null?{unitsPerWeek:weeklyUnits}:{}),evidence:unitsEvidence}:null;
 }
 function resolveConfirmedCapacity(sources,answers,questionTexts={}){
  const all=[...(Array.isArray(sources)?sources:[sources]),capacityFromAnswers(answers,questionTexts)].map(confirmedCapacity).filter(Boolean);
  if(!all.length)return null;
  const minKey=key=>{const values=all.map(x=>positive(x[key])).filter(Boolean);return values.length?Math.min(...values):null;};
  const streamLimits={},weeklyServiceLimits={};
  for(const cap of all){for(const [k,v] of Object.entries(cap.streamLimits)){const n=positive(v);if(n!==null)streamLimits[k]=Math.min(streamLimits[k]??Infinity,n);}
   for(const [k,v] of Object.entries(cap.weeklyServiceLimits)){const n=positive(v);if(n!==null)weeklyServiceLimits[k]=Math.min(weeklyServiceLimits[k]??Infinity,n);}}
  const minutesPerWeek=minKey('minutesPerWeek'),minutesPerMonth=minKey('minutesPerMonth');
  return {confirmed:true,status:'customer_confirmed',unitsPerMonth:minKey('unitsPerMonth'),...(minKey('unitsPerWeek')!==null?{unitsPerWeek:minKey('unitsPerWeek')}:{}),minutesPerWeek,...(minKey('adminMinutesPerWeek')!==null?{adminMinutesPerWeek:minKey('adminMinutesPerWeek')}:{ }),minutesPerMonth:minutesPerMonth===null?null:minutesPerMonth,streamLimits,weeklyServiceLimits};
 }
 function scheduleWeeks(counts,weights,minutesPerWeek,activeWeeks=4,unitsPerWeek=null,weeklyLimits=[]){
  if(minutesPerWeek===null)return {counts,weekly:null};
  const bins=[0,0,0,0],weekly=Array.from({length:4},()=>counts.map(()=>0));
  // Scheduling is explicit: a month's available time does not guarantee that
  // long individual jobs fit into a weekly limit. Highest-duration jobs first.
  const order=counts.flatMap((n,i)=>Array.from({length:n},()=>i)).sort((a,b)=>weights[b]-weights[a]||a-b);
  for(const i of order){
   const eligible=bins.map((used,k)=>({k,used})).filter(x=>x.k>=4-activeWeeks&&x.used+weights[i]<=minutesPerWeek+1e-8&&(unitsPerWeek===null||weekly[x.k].reduce((a,b)=>a+b,0)<unitsPerWeek)&&(weeklyLimits[i]==null||weekly[x.k][i]<weeklyLimits[i])).sort((a,b)=>a.used-b.used||a.k-b.k);
   if(!eligible.length)continue;
   const k=eligible[0].k;bins[k]+=weights[i];weekly[k][i]++;
  }
  return {counts:counts.map((_,i)=>weekly.reduce((sum,w)=>sum+w[i],0)),weekly:weekly.map((w,k)=>({week:k+1,usedMinutes:bins[k],streamUnits:w}))};
 }
 function capFinanceLines(lines,source,serviceTimes=[],options={}){
  const cap=confirmedCapacity(source);
  const requested=lines.map(l=>Math.max(0,Math.floor(Number(l.units)||0)));
  const activeWeeks=Math.max(0,Math.min(4,Number.isInteger(options.activeWeeks)?options.activeWeeks:4));
  const times=lines.map((l,i)=>positive(Number(serviceTimes[i]))||positive(Number(l.serviceMinutes)));
  if(!cap)return {lines,limited:false,confirmed:false,requestedUnits:requested.reduce((a,b)=>a+b,0),deliveredUnits:requested.reduce((a,b)=>a+b,0),timeValidated:false,unknownServiceTimes:times.some(t=>t===null)};
  let counts=requested.map((n,i)=>{const lim=positive(cap.streamLimits[lines[i].name]);const weeklyLim=positive(cap.weeklyServiceLimits[lines[i].name]);return Math.min(n,lim===null?Infinity:Math.floor(lim),weeklyLim===null?Infinity:activeWeeks*Math.floor(weeklyLim));});
  if(cap.unitsPerMonth!==null)counts=apportion(counts,Math.floor(cap.unitsPerMonth*activeWeeks/4),counts.map(()=>1));
  if(cap.unitsPerWeek!=null)counts=apportion(counts,activeWeeks*Math.floor(cap.unitsPerWeek),counts.map(()=>1));
  const unknownServiceTimes=cap.minutesPerMonth!==null&&times.some(x=>x===null);
  if(cap.minutesPerMonth!==null&&!unknownServiceTimes)counts=apportion(counts,cap.minutesPerMonth*activeWeeks/4,times);
  const scheduled=!unknownServiceTimes&&cap.minutesPerWeek!==null?scheduleWeeks(counts,times,cap.minutesPerWeek,activeWeeks,cap.unitsPerWeek??null,lines.map(l=>positive(cap.weeklyServiceLimits[l.name]))):{counts,weekly:null};
  counts=scheduled.counts;
  // Important: an unknown duration does NOT authorise optimistic working-hour throughput.
  // We retain any separate confirmed unit limit, and expose an explicit audit gap.
  const recalculated=lines.map((line,i)=>{
   const units=counts[i],factor=requested[i]>0?units/requested[i]:0;
   return {...line,units,revenue:money((Number(line.revenue)||0)*factor),variable:money((Number(line.variable)||0)*factor),direct:money((Number(line.direct)||0)*factor),warranty:money((Number(line.warranty)||0)*factor)};
  });
  const usedMinutes=times.every(t=>t!==null)?counts.reduce((sum,n,i)=>sum+n*times[i],0):null;
  return {lines:recalculated,limited:counts.some((n,i)=>n<requested[i]),confirmed:true,requestedUnits:requested.reduce((a,b)=>a+b,0),deliveredUnits:counts.reduce((a,b)=>a+b,0),timeValidated:cap.minutesPerMonth!==null&&!unknownServiceTimes,unknownServiceTimes,usedMinutes,availableMinutes:cap.minutesPerMonth===null?null:cap.minutesPerMonth*activeWeeks/4,activeWeeks,availableMinutesPerWeek:cap.minutesPerWeek,weeklySchedule:scheduled.weekly,streamMix:recalculated.map((r,i)=>({name:r.name,units:r.units,serviceMinutes:times[i]}))};
 }
 root.DLCapacity={confirmedCapacity,capacityFromAnswers,resolveConfirmedCapacity,capFinanceLines,singleServiceFromAnswers};
})(globalThis);
