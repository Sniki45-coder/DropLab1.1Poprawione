/** Read Chrome's own PDF named page destinations. No dependency or font parsing.
 * PDF pages are indexed by traversing the actual /Pages tree, so page numbers
 * remain correct when print layout adds/removes pages due to longer content.
 * Supported output: unencrypted non-object-stream PDFs from Chromium 144+.
 */
export function chapterPageNumbers(pdf) {
 const source=pdf.toString('latin1');
 const objects=new Map();
 const re=/(?:^|\r?\n)(\d+)\s+0\s+obj\b([\s\S]*?)\bendobj/g;
 for(const match of source.matchAll(re))objects.set(Number(match[1]),match[2]);
 const catalog=[...objects.values()].find(x=>/\/Type\s*\/Catalog\b/.test(x));
 if(!catalog)throw Error('Nie udało się odczytać struktury stron PDF.');
 const pagesRoot=Number(catalog.match(/\/Pages\s+(\d+)\s+0\s+R/)?.[1]);
 const destinationsId=Number(catalog.match(/\/Dests\s+(\d+)\s+0\s+R/)?.[1]);
 if(!pagesRoot||!destinationsId)throw Error('PDF nie udostępnia numerów stron rozdziałów.');
 const ids=[];const visited=new Set();
 function visit(id){
  if(visited.has(id))throw Error('Nieprawidłowa struktura stron PDF.');visited.add(id);
  const obj=objects.get(id)||'';
  if(/\/Type\s*\/Pages\b/.test(obj)){
   const kids=obj.match(/\/Kids\s*\[([^\]]+)\]/)?.[1];
   if(!kids)throw Error('Nie odnaleziono stron dokumentu PDF.');
   for(const m of kids.matchAll(/(\d+)\s+0\s+R/g))visit(Number(m[1]));
  }else if(/\/Type\s*\/Page\b/.test(obj))ids.push(id);
  else throw Error('Nieprawidłowy obiekt strony PDF.');
 }
 visit(pagesRoot);
 const byId=new Map(ids.map((id,i)=>[id,i+1]));
 const dest=objects.get(destinationsId)||'';
 const result={};
 for(const [,name,pageId] of dest.matchAll(/\/(chapter-(?:\d+|A))\s*\[\s*(\d+)\s+0\s+R\b/g)){
  const page=byId.get(Number(pageId));if(page)result[name]=page;
 }
 return {chapters:result,totalPages:ids.length};
}
