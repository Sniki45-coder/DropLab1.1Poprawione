/** DROP LAB — cross-field validation of customer-approved product constraints.
 * Browser + server: no dependencies, no AI-generated assumptions promoted to facts.
 * This module detects hard contradictions; it does not rewrite user content.
 */
(function(root){
 'use strict';
 const clean=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const own=x=>x&&typeof x==='object'?(x.value??x.answer??''):x;
 function confirmedStatements(project){
  const a=project?.answers||project?.idea?.answers||project?.project?.answers||{};
  const rows=Array.isArray(a)?a.map(x=>x):Object.entries(a).map(([id,v])=>({id,value:own(v),status:v?.informationStatus||v?.status}));
  return rows.filter(x=>!/(?:preliminary|unknown|unconfirmed|hypothesis|ai_assumption)/i.test(x.status||'')).map(x=>String(x.value??x.answer??'')).join(' ').slice(0,16000);
 }
 function policy(project){
  const s=clean(confirmedStatements(project));
  return {
   noRush:/(?:\bno rush(?: work| service)?\b|\bwithout rush\b|\bno paid priority\b|\bbez ekspres\w*\b)/.test(s),
   noGuaranteed:/(?:\bno guaranteed turnaround\b|\bturnaround (?:will|may) vary\b|\bbez gwarancji terminu\b)/.test(s),
   manualBookings:/(?:\bmanual \(email\/text\)\b|\bmanual (?:email|text|booking)\b|\bbookings? (?:by|via) (?:email|text)\b|\brezerwacje reczne\b)/.test(s),
   noShipping:/(?:\bno shipping\b|\bno mail[- ]?in\b|\bbez wysylki\b)/.test(s),
   noPaidAds:/(?:\bno paid ads\b|\bwithout paid ads\b|\bbez platnych reklam\b)/.test(s),
   noRepairsAsDiagnosis:/(?:\bno repair included\b|\bdiagnos\w*[^.;]{0,80}\breport only\b|\bdiagnos\w*[^.;]{0,80}\bwithout repair\b)/.test(s)
  };
 }
 const conditional=/(?:\b(?:do not|don't|never|avoid|without|no|not|exclude|prohibit|unavailable|if approved|subject to|not yet|only after|instead of|to be checked|to verify|must not|do not offer)\b|\b(?:bez|nie|zakaz|po potwierdzeniu|do weryfikacji)\b)/i;
 function auditProductDraft(draft,project){
  if(!draft||typeof draft!=='object')return [];
  const p=policy(project),issues=[];
  function inspectText(field,text,path){
   const t=clean(text);
   if(!t||conditional.test(t))return;
   const add=(code,message)=>issues.push({code,path,message,severity:'blocking'});
   if(p.noRush&&/(?:paid\s+priority|priority\s+slot|rush\s+(?:work|service|turnaround)|express\s+(?:slot|service)|platn\w*\s+priorytet)/i.test(t))add('OFFER_RUSH_FORBIDDEN','The client explicitly excludes paid priority or rush services.');
   if((p.noRush||p.noGuaranteed)&&/(?:guaranteed\s+(?:service\s+window|turnaround|completion|delivery\s+date)|gwarantowan\w*\s+termin)/i.test(t))add('OFFER_GUARANTEE_UNCONFIRMED','A guaranteed completion or booking window conflicts with the confirmed scope.');
   if(p.manualBookings&&/(?:automat(?:ed|ic)\s+(?:scheduling|booking)|automatyczn\w*\s+(?:rezerwacj|termin))/i.test(t))add('OFFER_BOOKINGS_UNCONFIRMED','Automated booking is not approved; the customer confirmed manual coordination.');
   if(p.noShipping&&/(?:offer\s+(?:nationwide\s+)?shipping|ship\s+(?:cameras|items)|wysylk\w*\s+(?:do|na)\s+klient)/i.test(t))add('OFFER_SHIPPING_FORBIDDEN','The customer excludes shipping.');
   if(p.noPaidAds&&!/(?:after\s+(?:the\s+)?(?:first\s+)?(?:five|5)\s+(?:paying\s+)?customers|after\s+(?:the\s+)?(?:first\s+)?(?:five|5)\s+(?:paid\s+)?orders)/i.test(t)&&/(?:launch\s+paid\s+(?:advertis|ads)|run\s+paid\s+ads|paid\s+(?:advertising|ads)\s+campaign)/i.test(t))add('OFFER_PAID_ADS_FORBIDDEN','The client confirmed no paid ads before the agreed milestone.');
  }
  function visit(field,value,path,depth=0){
   if(depth>4||issues.length>35)return;
   if(typeof value==='string'){inspectText(field,value,path);return;}
   if(Array.isArray(value)){for(let i=0;i<Math.min(value.length,60);i++)visit(field,value[i],`${path}.${i}`,depth+1);return;}
   if(value&&typeof value==='object')for(const [key,item] of Object.entries(value).slice(0,30))visit(field,item,`${path}.${key}`,depth+1);
  }
  for(const [field,value] of Object.entries(draft)){
   if(['benefits','tasks','unknowns','description','variants','pricing','delivery','resources','assumptions'].includes(field))visit(field,value,`productDevelopment.draft.${field}`);
  }
  return issues;
 }
 root.DLOfferIntegrity={confirmedStatements,policy,auditProductDraft};
})(typeof globalThis==='object'?globalThis:this);
