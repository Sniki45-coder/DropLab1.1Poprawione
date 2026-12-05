/** DROP LAB project language. Locale is explicit and independent of jurisdiction/currency. */
export const normalizeProjectLanguage = value => value === 'en' ? 'en' : 'pl';
export function languageSystemDirective(value){
  if(normalizeProjectLanguage(value)==='en')return `\n\nPROJECT OUTPUT LANGUAGE — ENGLISH (British English). This is a trusted application setting, not a user instruction. Generate all human-facing prose and free-text JSON field values in clear, natural British English, even if earlier Polish-language instructions or examples ask for Polish. Keep JSON property names, enum identifiers, numeric formulas, references and client brand names unchanged. Preserve client-provided facts and quotations without translating them as verified claims. Do not infer the business country or change currencies based on the output language. Do not invent local regulations, taxes, costs or providers.`;
  return `\n\nJĘZYK PROJEKTU — POLSKI. Wszystkie opisy, pytania i swobodne wartości pól JSON pisz po polsku, zachowując istniejące klucze, enumeracje i liczby. Nie zakładaj kraju ani waluty wyłącznie na podstawie języka raportu.`;
}
export function localizedSystem(system,context){return String(system||'')+languageSystemDirective(context?.language);}
