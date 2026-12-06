/* DROP LAB deterministic throughput guard — customer-confirmed time and unit limits only.
 * Distributes the real requested stream mix; AI suggestions never become capacity.
 */
(function(root){
 'use strict';
 const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:null;
 const money=n=>Math.round((n+Number.EPSILON)*100)/100;
 const confirmed=x=>x?.confirmed===true||['customer_confirmed','confirmed_by_user'].includes(x?.status||x?.source);
 function confirmedCapacity(x){
  if(!x||typeof x!=='object'||!confirmed(x))return null;
  const unitsPerMonth=positive(x.unitsPerMonth),staffHoursPerMonth=positive(x.staffHoursPerMonth),minutesPerMonth=positive(x.minutesPerMonth);
  return {unitsPerMonth,minutesPerMonth:minutesPerMonth||(staffHoursPerMonth?staffHoursPerMonth*60:null),streamLimits:x.streamLimits&&typeof x.streamLimits==='object'?x.streamLimits:{}};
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
   const eligible=out.map((n,i)=>({i,score:exact[i]-n,shortage:counts[i]-n,weight:weights[i]}))
    .filter(x=>x.shortage>0&&x.weight<=remaining+1e-8)
    .sort((a,b)=>b.score-a.score||b.shortage-a.shortage||a.i-b.i);
   if(!eligible.length)break;
   const k=eligible[0].i;out[k]++;remaining-=weights[k];
  }
  return out;
 }
 function capacityFromAnswers(answers){
  const rows=Array.isArray(answers)?answers.filter(v=>!v?.status||/^(?:confirmed|confirmed_by_user)$/i.test(v.status)).map(v=>v?.value||v?.answer):Object.values(answers||{}).filter(v=>!v||typeof v!=='object'||!/^(?:preliminary|to_be_determined|unknown)$/i.test(v.informationStatus||v.status||'')).map(v=>typeof v==='object'?v?.value:v);
  for(const entry of rows){
   const txt=String(entry||'').trim();
   const direct=txt.match(/(?:maksymalnie|najwyzej|najwyżej|limit(?:em)?|nie więcej niż|can (?:handle|complete|process)|at most|no more than|capacity (?:of|is))\s*[:–-]?\s*(\d{1,5})\s*(?:[\p{L}\s]{0,40}?)\s*(?:miesiecznie|miesięcznie|na miesiąc|per month|monthly)\b/iu);
   if(direct){const n=Number(direct[1]);if(n>0&&n<=100000)return {confirmed:true,status:'customer_confirmed',unitsPerMonth:n,evidence:txt.slice(0,200)};}
  }
  return null;
 }
 function capFinanceLines(lines,source,serviceTimes=[]){
  const cap=confirmedCapacity(source);
  const requested=lines.map(l=>Math.max(0,Math.floor(Number(l.units)||0)));
  const times=lines.map((l,i)=>positive(Number(serviceTimes[i]))||positive(Number(l.serviceMinutes)));
  if(!cap)return {lines,limited:false,confirmed:false,requestedUnits:requested.reduce((a,b)=>a+b,0),deliveredUnits:requested.reduce((a,b)=>a+b,0),timeValidated:false,unknownServiceTimes:times.some(t=>t===null)};
  let counts=requested.map((n,i)=>{const lim=positive(cap.streamLimits[lines[i].name]);return lim===null?n:Math.min(n,Math.floor(lim));});
  if(cap.unitsPerMonth!==null)counts=apportion(counts,Math.floor(cap.unitsPerMonth),counts.map(()=>1));
  const unknownServiceTimes=cap.minutesPerMonth!==null&&times.some(x=>x===null);
  if(cap.minutesPerMonth!==null&&!unknownServiceTimes)counts=apportion(counts,cap.minutesPerMonth,times);
  // Important: an unknown duration does NOT authorise optimistic working-hour throughput.
  // We retain any separate confirmed unit limit, and expose an explicit audit gap.
  const recalculated=lines.map((line,i)=>{
   const units=counts[i],factor=requested[i]>0?units/requested[i]:0;
   return {...line,units,revenue:money((Number(line.revenue)||0)*factor),variable:money((Number(line.variable)||0)*factor),direct:money((Number(line.direct)||0)*factor),warranty:money((Number(line.warranty)||0)*factor)};
  });
  const usedMinutes=times.every(t=>t!==null)?counts.reduce((sum,n,i)=>sum+n*times[i],0):null;
  return {lines:recalculated,limited:counts.some((n,i)=>n<requested[i]),confirmed:true,requestedUnits:requested.reduce((a,b)=>a+b,0),deliveredUnits:counts.reduce((a,b)=>a+b,0),timeValidated:cap.minutesPerMonth!==null&&!unknownServiceTimes,unknownServiceTimes,usedMinutes,availableMinutes:cap.minutesPerMonth,streamMix:recalculated.map((r,i)=>({name:r.name,units:r.units,serviceMinutes:times[i]}))};
 }
 root.DLCapacity={confirmedCapacity,capacityFromAnswers,capFinanceLines};
})(globalThis);
