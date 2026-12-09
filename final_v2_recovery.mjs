/** Evidence transport and bounded, revision-local final audit recovery. */
import {fundingAmounts,costLedger} from './final_funding_facts.mjs';
// Normalize typography and PDF discretionary hyphenation, not meaning or digits.
export function finalEvidence(value){return String(value??'').replace(/\u00ad/g,'').replace(/([\p{L}])\u2010\s+([\p{L}])/gu,'$1$2').normalize('NFKC').replace(/[“”‘’]/g,"'").replace(/\s+/gu,' ').trim().toLowerCase();}
const jsonShape=s=>finalEvidence(s).replace(/['"]/g,'').replace(/\s*([:{}\[\],=])\s*/g,'$1');
export function finalReference(reference,context){
 const ref=finalEvidence(reference);if(ref.length<5)return false;
 const raw=JSON.stringify(context);const shape=jsonShape(reference);if(finalEvidence(raw).includes(ref)||(shape.length>=5&&jsonShape(raw).includes(shape)))return true;
 // A literal value may contain JSON escapes; compare the decoded string.
 const visit=v=>typeof v==='string'?finalEvidence(v).includes(ref):v&&typeof v==='object'?Object.values(v).some(visit):false;
 return !!visit(context);
}
// A reviewer may quote a PDF heading plus a field, or join real fragments
// with ellipses/semicolons. Match literal text, never fuzzy numbers or synonyms.
export function literalEvidence(value){return finalEvidence(value).replace(/[‐‑‒–—−]/gu,'-').replace(/"/g,"'").replace(/\s*\u2022\s*/gu,' ').replace(/\s+/gu,' ').trim();}
export function literalContains(body,quote){
 const b=literalEvidence(body),q=literalEvidence(quote);if(!q)return false;
 let from=0;while(from<=b.length){const i=b.indexOf(q,from);if(i<0)return false;const end=i+q.length;
  if(!(/[\p{L}\p{N}]/u.test(q[0])&&i>0&&/[\p{L}\p{N}]/u.test(b[i-1]))&&!(/[\p{L}\p{N}]/u.test(q.at(-1))&&end<b.length&&/[\p{L}\p{N}]/u.test(b[end])))return true;
  from=i+1;
 }return false;
}
const substantial=q=>literalEvidence(q).length>=24&&(literalEvidence(q).match(/[\p{L}\p{N}]+/gu)||[]).length>=4;
export const evidenceParts=q=>String(q??'').split(/\.{3,}|…/u).map(x=>x.trim()).filter(Boolean);
export function evidenceFieldMatch(field,quote){
 // The complete field can be embedded in a rendered table/heading quotation;
 // alternatively a literal substantive excerpt from the field is sufficient.
 if(!substantial(field))return false;
 const emailShape=s=>String(s).replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[email]').replace(/\[email\]\s*\)/gi,'[email])');
 return evidenceParts(quote).some(q=>substantial(q)&&(literalContains(field,q)||literalContains(q,String(field).trim().replace(/[.!?;]$/u,''))||(/\[email\]|@[a-z0-9.-]+\.[a-z]{2,}/i.test(q)&&literalContains(emailShape(q),emailShape(String(field).trim().replace(/[.!?;]$/u,''))))));
}
export function referenceMatches(reference,context,body=''){
 const raw=String(reference??'').trim();
 const matches=q=>literalEvidence(q).length>=5&&(literalContains(body,q)||finalReference(q,context));
 if(matches(raw))return {verified:true,parts:[raw]};
 const pieces=raw.split(/;|\.{3,}|…/u).map(x=>x.trim()).filter(Boolean);
 if(pieces.length<2)return {verified:false,parts:[]};
 const parts=pieces.filter(q=>literalEvidence(q).length>=12&&matches(q));
 return {verified:parts.length===pieces.length,parts};
}
export function makeFinancialAnchors(s){
 const p=s.financialPlanning?.plan,g=p?.financialGuard,b=p?.base;if(!p||!g||!b)return [];
 const money=v=>Number.isFinite(v)?`${v} ${p.currency}`:'not confirmed';
 const rows=[`Total starting budget = ${money(g.budget)}`,`Protected cash reserve = ${money(g.protectedReserve)}`,`Spendable budget before startup (excluding reserve) = ${money(g.availableAfterReserve)}`];
 const ledger=costLedger(p);rows.push(`One-time startup expenses = ${money(ledger.oneTimeStartup?.total)}`,`Monthly fixed expenses = ${money(ledger.monthlyFixed?.total)}`);
 rows.push(`Confirmed production minutes per week = ${b.confirmedCapacity?.minutesPerWeek??'not confirmed'}`,`Planned first-sale week = ${s.businessLaunch?.plan?.firstSaleWeek??'not confirmed'}`);
 for(const [k,v] of Object.entries(p.scenarios||{})){const guard=g.scenarios?.[k];rows.push(`${k}: minimum capital excluding reserve = ${money(v.minimumCapital)}; required total capital including reserve = ${money(guard?.requiredCapital)}; total funding gap = ${money(guard?.fundingGap)}; peak transactions/month = ${Math.max(0,...(v.monthly||[]).map(m=>m.units||0))}`);}
 return rows;
}
export function selectCriticalPages(all,issues){
 const stages=new Set(['S01']);
 for(const i of issues){if(Number.isInteger(i.stage))stages.add('S'+String(i.stage).padStart(2,'0'));if(i.stage>=6)stages.add('S07');}
 const excerpts=issues.flatMap(i=>[finalEvidence(i.evidence),finalEvidence(i.reference)]).filter(x=>x.length>=12);
 const pages=all.filter(p=>p.stages.includes('FRONT')||p.stages.some(t=>stages.has(t))||excerpts.some(q=>finalEvidence(p.text).includes(q)));
 // No arbitrary page truncation. For an unknown locator retain the full input.
 return pages.length?pages:all;
}
const redact=s=>String(s??'').replace(/(?:sk-[a-z0-9_-]{12,}|aiza[a-z0-9_-]{15,}|bearer\s+\S+)/gi,'[redacted]').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[email]').replace(/\b(?:https?:\/\/)[^\s]+/gi,'[url]').replace(/\s+/g,' ').slice(0,320);
export function diagnosticFinding(i,id){return {issueId:id,stage:i.stage,code:i.code||'AI_CRITICAL',reason:redact(i.reason),evidence:redact(i.evidence),reference:redact(i.reference)};}
/** Extremely narrow disproof: the entire allegation must be a disclosed real
 * funding shortage, not a discrepancy, omitted cost or recommendation. A
 * quoted number alone is never sufficient. */
export function verifyDisclosedFundingRisk(s,i,pages){
 if(![7,9,10,11].includes(i.stage))return false;
 const p=s.financialPlanning?.plan,g=p?.financialGuard;if(!g||g.budgetMode!=='known'||!Number.isFinite(g.budget)||!Number.isFinite(g.protectedReserve))return false;
 const reason=finalEvidence(i.reason),ev=finalEvidence(i.evidence);
 if(ev.length<12||!pages.some(pg=>pg.stages?.includes('S'+String(i.stage).padStart(2,'0'))&&finalEvidence(pg.text).includes(ev)))return false;
 // Only explicitly reported funding shortages, with no second allegation.
 // Remove the monetary token for syntax checking; never match a generic
 // substring of a more complex critical reason.
 const nums=fundingAmounts(i.evidence,p.currency),reasonNums=fundingAmounts(i.reason,p.currency);
 if(nums.length!==1||nums[0].value<=0||reasonNums.some(n=>Math.abs(n.value-nums[0].value)>=.005))return false;
 const mask=(value,amounts)=>{let v=String(value);for(const a of [...amounts].reverse())v=v.slice(0,a.index)+' AMOUNT '+v.slice(a.end);return finalEvidence(v).replace(/[.!]$/,'');};
 const reGap='(?:funding gap|funding shortfall|financing gap)';
 const pureEvidence=new RegExp(`^(?:(?:the )?(?:business|project|venture) (?:has|faces) (?:a )?)?(?:(?:estimated|total|projected) )?${reGap}(?: of| is|:)? amount$`);
 const pureReason=new RegExp(`^(?:(?:the )?(?:business|project|venture) (?:has|faces) (?:a )?${reGap}(?: of amount)? (?:and|so) (?:it )?(?:cannot launch|is not feasible|requires additional funding)(?: until (?:additional funding is secured|the gap is closed)| before launch)?|(?:the )?${reGap}(?: of amount)? means (?:the )?(?:business|project|venture) (?:cannot launch|requires additional funding)(?: until (?:additional funding is secured|the gap is closed)| before launch)?)$`);
 const polishEvidence=/^(?:(?:szacowana|łączna|całkowita) )?(?:luka finansowania|niedobór finansowania)(?: wynosi|:)? amount$/;
 const polishReason=/^(?:projekt|firma) (?:ma lukę finansowania|ma niedobór finansowania)(?: amount)? (?:i|więc) (?:nie może rozpocząć działalności|wymaga dodatkowego finansowania)$/;
 const evidenceText=mask(i.evidence,nums),reasonText=mask(i.reason,reasonNums);
 if(!(pureEvidence.test(evidenceText)&&pureReason.test(reasonText))&&!(polishEvidence.test(evidenceText)&&polishReason.test(reasonText)))return false;
 const scenarios=Object.entries(p.scenarios||{});if(scenarios.length!==3)return false;
 // All scenarios must have the same verified gap; do not infer a scenario
 // from a free-text allegation. Check the actual arithmetic independently.
 const same=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<.005;
 if(!same(g.availableAfterReserve,Math.max(0,g.budget-g.protectedReserve)))return false;
 return scenarios.every(([k,v])=>Number.isFinite(v.minimumCapital)&&same(g.scenarios?.[k]?.requiredCapital,v.minimumCapital+g.protectedReserve)&&same(g.scenarios?.[k]?.fundingGap,Math.max(0,v.minimumCapital+g.protectedReserve-g.budget))&&same(nums[0].value,g.scenarios[k].fundingGap));
}
/** Private process-local checkpoint, keyed by owner/project/revision/algorithm.
 * It is never a PDF approval or client-supplied state. A restart loses it. */
export class FinalAuditCheckpointCache{
 constructor({maxEntries=8,ttlMs=30*60_000,clock=()=>Date.now()}={}){this.entries=new Map();this.maxEntries=maxEntries;this.ttlMs=ttlMs;this.clock=clock;}
 get(key){const item=this.entries.get(key);if(!item)return null;if(this.clock()-item.at>this.ttlMs){this.entries.delete(key);return null;}return structuredClone(item.value);}
 put(key,value){if(Buffer.byteLength(JSON.stringify(value),'utf8')>4_000_000)return;this.entries.delete(key);this.entries.set(key,{at:this.clock(),value:structuredClone(value)});while(this.entries.size>this.maxEntries)this.entries.delete(this.entries.keys().next().value);}
 delete(key){this.entries.delete(key);}
}
