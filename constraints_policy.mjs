/** Shared, conservative hard-constraint extraction from customer-authored answers.
 * Do not turn AI recommendations, scenario forecasts or assumed assets into facts.
 */
const compact=v=>String(v??'').replace(/\s+/g,' ').trim().slice(0,800);
const fold=v=>compact(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase();
const val=v=>v&&typeof v==='object'?(v.value??v.answer??''):v;
function customerRows(snapshot){
 const answers=snapshot?.answers||snapshot?.idea?.answers||{};
 return (Array.isArray(answers)?answers.filter(x=>x?.id&&!/^(?:preliminary|to_be_determined|unknown)$/i.test(x.status||x.informationStatus||'')).map(x=>[x.id,val(x)]):Object.entries(answers).filter(([,v])=>!v||typeof v!=='object'||!/^(?:preliminary|to_be_determined|unknown)$/i.test(v.informationStatus||v.status||'')).map(([k,v])=>[k,val(v)]))
  .filter(([,v])=>typeof v==='string'&&compact(v)).slice(0,85);
}
const terms={
 vehicle:/(?:\bsamochod\w*|\bpojazd\w*|\bauto\b|\bcar\b|\bvan\b|\bvehicle\b)/,
 premises:/(?:\blokal\w*|\bwarsztat\w*|\bpremises\b|\bworkshop\b|\bshop space\b)/,
 staff:/(?:\bpracownik\w*|\bpersonel\b|\bzatrudn\w*|\bemployees?\b|\bstaff\b)/
};
function isExplicitlyMissing(fragment,term){
 // Keep each denial in its own clause: "no car but two employees" must not
 // mark employees as missing merely because the same sentence contains "no".
 const clauses=fold(fragment).split(/\b(?:but|ale|however|natomiast)\b|[,;]+/);
 const denial=/(?:\bnie mam\b|\bnie posiadam\b|\bnie mamy\b|\bbrak\b|\bbez\b|\bno\b|\bwithout\b|\bdo not have\b|\bdon't have\b|\bdo not own\b|\bdon't own\b|\bnot owned\b|\bno existing\b|\bzero\b|\b0\b)/g;
 for(const clause of clauses){
  for(const match of clause.matchAll(denial)){
   const within=clause.slice(match.index+match[0].length).trimStart().split(/\s+/).slice(0,6).join(' ');
   if(term.test(within))return true;
  }
 }
 return false;
}
export function extractHardConstraints(snapshot){
 const rows=customerRows(snapshot),negative=[];
 for(const [id,value] of rows){
  const sentences=String(value).split(/[;\n.!?]/).filter(Boolean);
  for(const sentence of sentences)for(const [key,term] of Object.entries(terms)){
   if(isExplicitlyMissing(sentence,term))negative.push({type:'not_owned',resource:key,source:`answers.${id}`,quote:compact(sentence).slice(0,150)});
  }
 }
 const resourceExclusions=negative.filter((x,i,a)=>a.findIndex(y=>y.resource===x.resource)===i);
 // Explicit business-model vetoes are distinct from resources not yet owned.
 const prohibitions={
  leasing:/\b(?:leasing|lease financing|leasingu)\b/i,
  borrowing:/\b(?:loans?|borrowing|pozyczka|pozyczki|kredyt(?:u|y|ow)?|credit financing)\b/i,
  dropshipping:/\bdropshipp?ing\b/i,
  paid_ads:/\b(?:paid ads?|paid advertising|facebook ads|google ads|platn\w* reklam\w*|reklam\w* platn\w*)\b/i,
  hiring:/\b(?:hiring|hire employees|zatrudnianie|zatrudniac pracownik|personel etatowy)\b/i
 };
 const bans=[];
 for(const [id,value] of rows){
  for(const sentence of String(value).split(/[;\n.!?]/).filter(Boolean)){
   const folded=fold(sentence);
   if(!/(?:nie chce|nie zamierzam|nie moge|bez|wykluczam|zakaz|dont want|don't want|do not want|will not|won't|no |without |must not|do not use|never use|exclude)/i.test(folded))continue;
   for(const [option,re] of Object.entries(prohibitions))if(re.test(folded))bans.push({option,source:`answers.${id}`,quote:compact(sentence).slice(0,150)});
  }
 }
 const forbiddenOptions=bans.filter((x,i,a)=>a.findIndex(y=>y.option===x.option)===i);
 return {version:2,excludedResources:resourceExclusions,forbiddenOptions,clientStatements:rows.filter(([k])=>/budget|resources|assets|limit|constraint|scope|lokali|zasob|ogranicze/i.test(k)).slice(0,12).map(([key,value])=>({key,value:compact(value).slice(0,260)}))};
}
function flatten(x,out=[],depth=0){
 if(depth>7||out.length>350)return out;
 if(typeof x==='string'){out.push(x);return out;}
 if(Array.isArray(x)){for(const v of x)flatten(v,out,depth+1);return out;}
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))if(!/^(?:source|evidence|question|warning|risk|checks|assumptions|dependency|prerequisites|tradeoff)$/i.test(k))flatten(v,out,depth+1);
 return out;
}
// Only a directly stated customer-count gate allows future paid promotion.
// This does not weaken an unconditional paid-ad prohibition.
const customerCountWords={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,jeden:1,dwoch:2,trzech:3,czterech:4,pieciu:5,szesciu:6,siedmiu:7,osmiu:8,dziewieciu:9,dziesieciu:10};
function paidCustomerThreshold(text){
 const match=fold(text).match(/\b(\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|jeden|dwoch|trzech|czterech|pieciu|szesciu|siedmiu|osmiu|dziewieciu|dziesieciu)\s+(?:(?:actual|real|first|pierwszych|faktycznie)\s+)*(?:paying customers?|placacych klientow)\b/);
 return match?(customerCountWords[match[1]]??Number(match[1])):null;
}
function conditionalPaidAdsAllowed(text,ban){
 const quote=fold(ban.quote),threshold=paidCustomerThreshold(quote);
 if(!threshold||!/(?:\bbefore\b|\buntil\b|\bafter\b|\bprzed\b|\bdopoki\b|\bdopiero\b)/.test(quote))return false;
 if(/\b(?:now|immediately|today|before|od razu|teraz|natychmiast|przed)\b/.test(text))return false;
 const clauses=text.split(/[;.!?\n]/).filter(t=>/\b(?:paid ads?|paid advertising|facebook ads|google ads|platn\w* reklam\w*|reklam\w* platn\w*)\b/i.test(t));
 return clauses.length>0&&clauses.every(c=>paidCustomerThreshold(c)===threshold&&/\b(?:after|once|only when|only if|dopiero po|po zdobyciu|po pozyskaniu)\b/.test(c));
}
/** Only affirmative, present-tense claims are blocked. Conditional purchase/verification is allowed. */
export function auditHardConstraints(output,constraints){
 const issues=[];
 for(const line of flatten(output)){
  const s=fold(line);
  if(/(?:\bif\b|\bjezeli\b|\bjesli\b|\bw razie\b|\bwhen available\b|\bshould acquire\b|\bneed to (?:buy|rent|hire)\b|\bzakup\w*\b|\bwynaj\w*\b|\bpozysk\w*\b|\bdo sprawdzenia\b|\bzweryfik\w*\b|\bassum\w*\b|\bhipotetycz\w*\b)/.test(s))continue;
  for(const ex of constraints?.excludedResources||[]){
   const re=ex.resource==='vehicle'?/(?:samochod|pojazd|auto\b|car\b|van\b|vehicle\b)/:
      ex.resource==='premises'?/(?:lokal|warsztat|premises|workshop|shop space)/:/(?:pracownik|personel|zatrudn|employees?|staff)/;
   if(!re.test(s))continue;
   const affirm=/(?:\bposiadam\w*\b|\bposiadamy\w*\b|\bmasz\b|\bma juz\b|\bnasz\w*\b|\bwlasn\w*\b|\bwe (?:have|own|already have|already own)\b|\byou (?:have|own|already have|already own)\b|\bour\b|\balready owned\b|\bexisting\b)/;
   if(affirm.test(s)&&!/\b(?:nie|not|no|without|brak|bez)\b/.test(s))issues.push({code:'hard_constraint_resource',resource:ex.resource,source:ex.source,message:`AI presented ${ex.resource} as already owned despite explicit client constraint.`});
  }
 }
 for(const ban of constraints?.forbiddenOptions||[]){
  const re={leasing:/\b(?:leasing|lease financing)\b/i,borrowing:/\b(?:loan|borrow|credit financing|pozyczk|kredyt)\w*/i,dropshipping:/\bdropshipp?ing\b/i,paid_ads:/\b(?:paid ads?|paid advertising|facebook ads|google ads|platn\w* reklam\w*|reklam\w* platn\w*)\b/i,hiring:/\b(?:hire employees|hiring staff|zatrudni\w* pracownik|zatrudnianie)\b/i}[ban.option];
  if(!re)continue;
  for(const line of flatten(output,[]).slice(0,240)){
   const text=fold(line);
   if(ban.option==='paid_ads'&&conditionalPaidAdsAllowed(text,ban))continue;
   if(!re.test(text)||/(?:\bno\b|\bnot\b|\bwithout\b|\bavoid\b|\bnever\b|\bnie\b|\bbez\b|\bwyklucz\w*|\bzakaz\b|\bdo not\b|\bdont\b|\bdon't\b|\bunless approved\b|\btylko po potwierdzeniu\b)/.test(text))continue;
   if(/(?:\buse\b|\bstart\b|\bimplement\b|\blaunch\b|\bapply for\b|\bwe will\b|\bshould\b|\bneed to\b|\buzyskaj\b|\bwdroz\b|\bskorzystaj\b|\buruchom\b|\bzalecam\b|\bproponuje\b)/.test(text)){
    issues.push({code:'hard_constraint_forbidden_option',option:ban.option,source:ban.source,message:`AI recommends a forbidden option (${ban.option}) against explicit client instruction.`});break;
   }
  }
 }
 return issues.slice(0,12);
}
