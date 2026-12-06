/* DROP LAB deterministic capacity restriction: pure math, no guessed limits. */
(function(root){
 'use strict';
 const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:null;
 const money=n=>Math.round(n*100)/100;
 function confirmedCapacity(x){
  if(!x||typeof x!=='object')return null;
  if(x.confirmed!==true&&!['customer_confirmed','confirmed_by_user'].includes(x.status||x.source))return null;
  const unitsPerMonth=positive(x.unitsPerMonth),staffHoursPerMonth=positive(x.staffHoursPerMonth),minutesPerMonth=positive(x.minutesPerMonth);
  return {unitsPerMonth,minutesPerMonth:minutesPerMonth||(staffHoursPerMonth?staffHoursPerMonth*60:null),streamLimits:x.streamLimits||{}};
 }
 function apportion(lines,maxTotal,weights){
  const asked=lines.map(l=>Math.max(0,Math.floor(l.units))),total=asked.reduce((a,b)=>a+b,0);
  if(!Number.isFinite(maxTotal)||maxTotal<0)return asked;
  const weightSum=asked.reduce((sum,n,i)=>sum+n*weights[i],0);
  if(!weightSum||weightSum<=maxTotal)return asked;
  const factor=Math.max(0,Math.min(1,maxTotal/weightSum));
  const actual=asked.map((n,i)=>Math.min(n,Math.floor(n*factor)));
  let left=maxTotal-actual.reduce((sum,n,i)=>sum+n*weights[i],0);
  // Fill the remaining capacity without disproportionately favouring expensive streams.
  for(let guard=0;guard<lines.length*3;guard++){
   const eligible=actual.map((n,i)=>({i,score:asked[i]-(n),unit:weights[i]}))
    .filter(x=>x.score>0&&x.unit<=left+1e-8).sort((a,b)=>b.score-a.score||a.i-b.i);
   if(!eligible.length)break;
   actual[eligible[0].i]++;left-=eligible[0].unit;
  }
  return actual;
 }
 function capacityFromAnswers(answers){
  const rows=Array.isArray(answers)?answers.filter(v=>!v?.status||/^(?:confirmed|confirmed_by_user)$/i.test(v.status)).map(v=>v?.value||v?.answer):Object.values(answers||{}).filter(v=>!v||typeof v!=='object'||!/^(?:preliminary|to_be_determined|unknown)$/i.test(v.informationStatus||v.status||'')).map(v=>typeof v==='object'?v?.value:v);
  for(const entry of rows){
   const txt=String(entry||'').trim();
   // Explicit hard limits only. Aspirational forecasts are never considered capacity.
   const direct=txt.match(/(?:maksymalnie|najwyzej|najwyżej|limit(?:em)?|nie więcej niż|can (?:handle|complete|process)|at most|no more than|capacity (?:of|is))\s*[:–-]?\s*(\d{1,5})\s*(?:[\p{L}\s]{0,40}?)\s*(?:miesiecznie|miesięcznie|na miesiąc|per month|monthly)\b/iu);
   if(direct){const n=Number(direct[1]);if(n>0&&n<=100000)return {confirmed:true,status:'customer_confirmed',unitsPerMonth:n,evidence:txt.slice(0,200)};}
  }
  return null;
 }
 function capFinanceLines(lines,source,serviceTimes=[]){
  const cap=confirmedCapacity(source);
  const requested=lines.map(l=>Math.max(0,Math.floor(Number(l.units)||0)));
  if(!cap)return {lines,limited:false,confirmed:false,requestedUnits:requested.reduce((a,b)=>a+b,0),deliveredUnits:requested.reduce((a,b)=>a+b,0)};
  let counts=requested.slice();
  counts=counts.map((n,i)=>{const limit=positive(cap.streamLimits[lines[i].name]);return limit===null?n:Math.min(n,Math.floor(limit));});
  if(cap.unitsPerMonth!==null){
   const capped=apportion(counts.map((n,i)=>({...lines[i],units:n})),Math.floor(cap.unitsPerMonth),counts.map(()=>1));
   counts=capped;
  }
  if(cap.minutesPerMonth!==null){
   const times=lines.map((l,i)=>positive(serviceTimes[i])||positive(l.serviceMinutes));
   // Unknown delivery time means there is no defensible way to impose a shared time cap.
   if(times.every(x=>x!==null))counts=apportion(counts.map((n,i)=>({...lines[i],units:n})),cap.minutesPerMonth,times);
   else { /* Apply confirmed unit caps even when service durations are unknown. */ }
  }
  const recalculated=lines.map((line,i)=>{
   const units=counts[i],factor=requested[i]>0?units/requested[i]:0;
   return {...line,units,revenue:money(line.revenue*factor),variable:money(line.variable*factor),direct:money(line.direct*factor),warranty:money(line.warranty*factor)};
  });
  return {lines:recalculated,limited:counts.some((n,i)=>n<requested[i]),confirmed:true,requestedUnits:requested.reduce((a,b)=>a+b,0),deliveredUnits:counts.reduce((a,b)=>a+b,0)};
 }
 root.DLCapacity={confirmedCapacity,capacityFromAnswers,capFinanceLines};
})(globalThis);
