/** v5.26.7 safety gates; narrow deterministic detectors, no guessed facts. */
const n=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
function strings(report){const found=[];function go(v,path='',depth=0){if(depth>8||found.length>500)return;if(typeof v==='string'){found.push({path,text:v});return;}if(Array.isArray(v))v.forEach((s,i)=>go(s,path?`${path}.${i}`:String(i),depth+1));else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))if(!/^(?:sources|urls|metadata|claims|sourceUrl|references)$/.test(k))go(x,path?`${path}.${k}`:k,depth+1);}go(report);return found;}
export function auditOutputLanguage(report,language='pl'){
 if(language!=='en')return [];
 // A single quoted Polish name can be a valid customer fact. Require a clear
 // Polish sentence fragment rather than treating accents or proper names as proof.
 const re=/\b(?:przygotuj|zrealizuj|wykorzystaj|sprawdź|wprowadź|uruchomienie|sprzedaży|przychodów|klientów|wymagane|niezbędne|szczegółowe|do ustalenia|krótkie wideo|brak danych|koszty stałe|wynik operacyjny|przepływy gotówkowe)\b/i;
 return strings(report).filter(x=>re.test(x.text)).slice(0,7).map(x=>({code:'EN_OUTPUT_POLISH_FRAGMENT',path:x.path,message:'Generated English stage contains a Polish-language phrase.'}));
}
export function auditLegalAssurances(report){
 const bad=[/(?:\b(?:contract|agreement|waiver|disclaimer|terms (?:and conditions)?|insurance|privacy policy)\b.{0,110}\b(?:eliminates? (?:all )?liability|guarantees? (?:no|zero) liability|fully protects? (?:from|against) (?:all )?(?:lawsuits|claims)|makes? you legally immune|cannot be held liable))/i,
 /(?:\b(?:umowa|regulamin|oswiadczenie|zrzeczenie|ubezpieczenie|polisa)\b.{0,110}\b(?:gwarantuj\w* brak odpowiedzialnosci|calkowit\w* ochron\w* przed odpowiedzialnoscia|zwalnia\w* z (?:wszelkiej|calej) odpowiedzialnosci))/i];
 return strings(report).filter(x=>!/\b(?:does not|do not|never|cannot|can't|not|nie|nie moze|nie gwarantuje|nie zwalnia|nie eliminuje)\b.{0,30}\b(?:eliminates?|guarantees?|protects?|zwalnia|eliminuje|gwarantuje)\b/i.test(n(x.text))&&bad.some(re=>re.test(n(x.text)))).slice(0,5).map(x=>({code:'LEGAL_FALSE_IMMUNITY',path:x.path,message:'Document or policy is misrepresented as automatic immunity from liability.'}));
}
export function auditOptimizationProjections(report,finance){
 if(!report)return [];
 const metrics=new Set();for(const sc of Object.values(finance?.scenarios||finance?.plan?.scenarios||{}))for(const field of ['operating','revenue','cashFlow','cumulative']){const value=Number(sc?.[field]);if(Number.isFinite(value))metrics.add(Math.round(value));}
 const target=[{path:'profitability',text:report.profitability},...(report.levers||[]).flatMap((x,i)=>[{path:`levers.${i}.why`,text:x.why},{path:`levers.${i}.change`,text:x.change},{path:`levers.${i}.test`,text:x.test}])];
 const money=/(?:\b(?:USD|GBP|PLN|EUR|zł)\s*|[$£€]\s*)(-?\d[\d ,.]*)|(-?\d[\d ,.]*)\s*(?:USD|GBP|PLN|EUR|zł)\b/gi;
 const future=/(?:after optimi[sz]|(?:increase|rise|improve|grow|boost|profit|earnings|result)\b.{0,45}\b(?:to|by|would|could|will)|po optymalizac|po wdrozen|zwieksz|wzrosn|poprawi.*wynik|nowy zysk|annual profit after)/i;
 const issues=[];
 for(const row of target){const txt=String(row.text||'');if(!future.test(txt))continue;
  for(const match of txt.matchAll(money)){const raw=(match[1]||match[2]||'').replace(/\s/g,'').replace(/,(?=\d{3}(?:\D|$))/g,'').replace(',','.');const amount=Number(raw);if(!Number.isFinite(amount))continue;
   if(!metrics.has(Math.round(amount))){issues.push({code:'OPTIMIZATION_UNCALCULATED_RETURN',path:row.path,message:'A new numeric financial outcome after optimisation must be recalculated deterministically; use a qualitative conditional scenario instead.'});break;}
  }
 }
 return issues.slice(0,6);
}
export function auditLaunchSalesReadiness(report){
 const weeks=report?.weeks||[],first=Number(report?.firstSaleWeek);
 if(!Number.isInteger(first)||first<1)return [];
 // Only explicit early revenue-generation promises; lead capture and no-cost
 // pre-launch marketing can legitimately happen before opening.
 const sale=/(?:\b(?:first sales?|start (?:taking|accepting) (?:paid )?orders|take payment|begin sales?|sell to customers|revenue starts?)\b|\b(?:pierwsz\w* sprzedaz|rozpocznij sprzedaz|przyjmuj platnosc|zacznij sprzedawac)\b)/i;
 const issues=[];
 for(const item of weeks)if(Number(item.week)<first){const text=[...(item.tasks||[]),item.deliverable,item.title].join(' ');if(sale.test(n(text)))issues.push({code:'LAUNCH_SALE_BEFORE_READY',path:`weeks.${item.week}`,message:`Plan reports first sale in week ${first} but schedules paid sales in earlier week ${item.week}.`});}
 return issues.slice(0,5);
}
export function auditStageSemantics(stage,report,context){
 return [...auditOutputLanguage(report,context?.language),...auditLegalAssurances(report),...(stage==='optimization'?auditOptimizationProjections(report,context?.finance):[]),...(stage==='launch'?auditLaunchSalesReadiness(report):[])];
}
