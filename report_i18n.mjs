/** DROP LAB v5.24: non-destructive translation of report chrome only.
 * Business/user content is rendered by the existing engine; no online translation or currency conversion.
 */
const entries = [
 ['ANEKS','APPENDIX'],['ETAP','STAGE'],['SPIS TREŚCI','TABLE OF CONTENTS'],
 ['Mapa całego biznesu.','Your complete business roadmap.'],
 ['Raport prowadzi od pomysłu i rynku, przez ofertę i finanse, do audytu wykonalności, optymalizacji i instrukcji wdrożenia. Wszystkie informacje i szacunki pozostają do weryfikacji.','Your guide moves from the idea and market through the offer and finances to feasibility checks, optimization and a practical launch roadmap. All information and estimates require verification.'],
 ['FUNDAMENTY BIZNESU','BUSINESS FOUNDATIONS'],['PLAN I FINANSE','PLANNING AND FINANCES'],['AUDYT I WDROŻENIE','REVIEW AND EXECUTION'],['DODATEK','APPENDIX'],
 ['Źródła i zastrzeżenia','Sources and limitations'],
 ['ŹRÓDŁA I ZASTRZEŻENIA','SOURCES AND LIMITATIONS'],['Jak należy korzystać z raportu.','How to use this guide.'],
 ['NAJBLIŻSZE DZIAŁANIE LUB WERYFIKACJA','NEXT ACTION OR VERIFICATION'],
 ['Wniosek opiera się na zapisanym etapie. Sprawdź założenia przed podjęciem decyzji.','This conclusion comes from the saved stage. Check its assumptions before making decisions.'],
 ['PORÓWNANIE WYNIKÓW','COMPARISON OF OUTCOMES'],['Trzy możliwe scenariusze.','Three possible scenarios.'],
 ['PRÓG RENTOWNOŚCI OPERACYJNEJ · MODEL UPROSZCZONY','OPERATING BREAK-EVEN · SIMPLIFIED MODEL'],
 ['Szacunkowa sprzedaż potrzebna do pokrycia wpisanych kosztów stałych, przy niezmiennej cenie i koszcie jednostkowym.','Estimated sales required to cover the entered fixed costs, assuming unchanged unit price and cost.'],
 ['Stałe koszty / mies.','Fixed costs / month'],['Marża jednostkowa','Contribution per unit'],
 ['To nie jest próg rentowności netto: model nie obejmuje m.in. podatków, finansowania i zmian cen.','This is not net break-even: the model excludes taxes, financing and changing prices.'],
 ['* Uproszczony przepływ gotówki bez podatków, terminów płatności i finansowania. Zapas opłacony na starcie nie jest ponownie rozliczany jako wydatek.','* Simplified cash flow without taxes, payment terms or financing. Initial inventory is not paid twice.'],
 ['Oś czasu jest oparta na zapisanym planie. Zależności i szczegółowe zadania znajdują się w dalszej części rozdziału.','The timeline is based on the saved plan. Dependencies and detailed tasks are described below.'],
 ['TYDZIEŃ 1','WEEK 1'],['TYDZIEŃ 2','WEEK 2'],['TYDZIEŃ 3','WEEK 3'],['TYDZIEŃ 4','WEEK 4'],
 ['TYDZIEŃ 5','WEEK 5'],['TYDZIEŃ 6','WEEK 6'],['TYDZIEŃ 7','WEEK 7'],['TYDZIEŃ 8','WEEK 8'],
 ['TYDZIEŃ 9','WEEK 9'],['TYDZIEŃ 10','WEEK 10'],['TYDZIEŃ 11','WEEK 11'],['TYDZIEŃ 12','WEEK 12'],
 ['Jak sprawdzić','How to verify'],['Sposób testu','Test method'],
 ['Ważne informacje do sprawdzenia','Important items to verify'],

 ['INDYWIDUALNY PLAN BIZNESOWY','YOUR PERSONAL BUSINESS ROADMAP'],['DO WERYFIKACJI I WDROŻENIA','TO VALIDATE AND PUT INTO ACTION'],
 ['Podgląd raportu A4. Aby pobrać PDF, wybierz „Zapisz jako PDF” w oknie drukowania.','A4 report preview. To download a PDF, choose “Save as PDF” in the print dialog.'],
 ['↧ Zapisz jako PDF','↧ Save as PDF'],['11 ETAPÓW','11 STAGES'],
 ['Pomysł, cele i odpowiedzi właściciela projektu.','The founder’s idea, goals and answers.'],
 ['Analiza rynku i odbiorców oraz jawne ograniczenia źródeł.','Market and audience analysis, including source limitations.'],
 ['Wybrany sposób zarabiania, organizacji i dostarczenia wartości.','How the business earns revenue, operates and delivers value.'],
 ['Zakres oferty, korzyści, sposób dostarczenia i otwarte kwestie.','Offer scope, benefits, delivery model and unresolved questions.'],
 ['Nazwa, logo, hasło, wartości i paleta kolorów marki.','Brand name, logo, tagline, values and color palette.'],
 ['30-dniowy kalendarz, kanały, scenariusze i kampanie.','A 30-day calendar, channels, content scripts and campaigns.'],
 ['Uproszczona symulacja 12 miesięcy, trzy scenariusze i jawne założenia.','A simplified 12-month forecast with three scenarios and explicit assumptions.'],
 ['Istota pomysłu','Core idea'],['Zakres działalności','Business scope'],['Odpowiedzi z wywiadu','Discovery interview answers'],
 ['Nr','No.'],['Pytanie','Question'],['Odpowiedź','Answer'],['Status','Status'],['Deklaracja klienta','Customer statement'],['Do potwierdzenia','To confirm'],
 ['Otoczenie rynkowe','Market landscape'],['Konkurencja i alternatywy','Competitors and alternatives'],
 ['Odbiorcy','Target customers'],['Segment klientów','Customer segment'],['Potrzeba / problem','Need / problem'],
 ['Szanse i kierunki','Opportunities and directions'],['Analiza SWOT','SWOT analysis'],
 ['Mocne strony','Strengths'],['Słabe strony','Weaknesses'],['Szanse','Opportunities'],['Zagrożenia','Threats'],
 ['Wybrana koncepcja','Selected concept'],['Źródła przychodów','Revenue streams'],['Strategia cenowa','Pricing strategy'],
 ['Struktura kosztów','Cost structure'],['Kanały sprzedaży','Sales channels'],['Realizacja zamówień i obsługa','Fulfillment and customer service'],
 ['Zasoby i współprace','Resources and partners'],['Założenia modelu','Business model assumptions'],
 ['Nazwa oferty','Offer name'],['Opis','Description'],['Warianty i zakres','Variants and scope'],['Sposób ustalania cen','Pricing method'],
 ['Realizacja','Delivery'],['Zasoby i materiały','Resources and materials'],['Co otrzymuje klient','Customer benefits'],
 ['Zadania przed sprzedażą','Before-sales tasks'],['Do zweryfikowania','To verify'],['Ważne','Important'],
 ['Charakter','Brand character'],['Paleta kolorów','Color palette'],['Pozycjonowanie','Positioning'],
 ['Ton komunikacji','Communication tone'],['Wartości','Values'],['Kierunek','Direction'],['Typografia','Typography'],
 ['Akcent','Accent'],['Kolor tekstu','Text color'],['Tło','Background'],['IDENTYFIKACJA MARKI','BRAND IDENTITY'],
 ['Przed użyciem nazwy, hasła i logo sprawdź dostępność oraz prawa do znaków. Załączone logo pochodzi od użytkownika.','Before using a name, tagline or logo, check availability and trademark rights. The attached logo was provided by the user.'],
 ['Kierunek promocji','Marketing direction'],['Pozyskiwanie klientów','Customer acquisition'],['Grupa docelowa','Target audience'],
 ['Kanały komunikacji','Marketing channels'],['Kalendarz na 30 dni','30-day calendar'],['Dzień','Day'],['Typ','Type'],
 ['Godzina','Time'],['Działanie / temat','Activity / topic'],['Publikacja','Publication'],['Bez publikacji','No post'],
 ['Przygotowanie','Preparation'],['Scenariusze publikacji','Content scripts'],['Scenariusz','Script'],
 ['Temat','Topic'],['Opis / caption','Caption'],['Wizualizacja','Visual direction'],['Dlaczego ten termin','Why this timing'],
 ['Kampanie i materiały reklamowe','Campaigns and ad assets'],['Cel','Goal'],['Tekst reklamy','Ad copy'],
 ['Nagłówek','Headline'],['Kreacja','Creative'],['Miernik','Measurement'],['Przygotowania','Preparation tasks'],
 ['Założenia','Assumptions'],['Wykres scenariusza bazowego','Base-case chart'],
 ['Parametry obliczeń','Calculation inputs'],['Jednostka sprzedaży','Sales unit'],
 ['Cena średnia / jednostka','Average price / unit'],['Koszt zmienny / jednostka','Variable cost / unit'],
 ['Sprzedaż w miesiącu 1','Sales in month 1'],['Założony miesięczny wzrost','Assumed monthly growth'],
 ['Wyjaśnienie','Explanation'],['Koszty uruchomienia','Startup costs'],['Stałe koszty miesięczne','Monthly fixed costs'],
 ['Pozycja','Item'],['Kwota','Amount'],['Porównanie scenariuszy','Scenario comparison'],
 ['Scenariusz','Scenario'],['Przychód / rok','Annual revenue'],['Wynik operacyjny','Operating result'],
 ['Min. kapitał*','Minimum capital*'],['Gotówka na koniec*','Ending cash*'],
 ['Przychód','Revenue'],['Wynik','Result'],['Gotówka*','Cash*'],
 ['Sprzedaż','Sales'],['Koszt zmienny','Variable cost'],['Koszt stały','Fixed cost'],
 ['Mies.','Month'],['Założenia i ograniczenia','Assumptions and limitations'],
 ['Do weryfikacji przed inwestycją','Verify before investing'],['Ostrożny','Conservative'],['Bazowy','Base case'],['Optymistyczny','Optimistic'],
 ['Wynik operacyjny / 12 mies. · szacunek','Operating result / 12 months · estimate'],
 ['Wszystkie kwoty to szacunki do weryfikacji, nie potwierdzone ceny ani prognoza gwarantowanych zysków. Wyniki nie obejmują pełnych podatków, VAT, amortyzacji, finansowania ani rzeczywistych terminów płatności. Wynik operacyjny nie jest wynagrodzeniem właściciela; jeśli go nie uwzględniono w kosztach, należy oddzielnie odjąć wartość własnej pracy. Oferty leasingu, stawki ubezpieczeń i koszty serwisu wymagają potwierdzenia u dostawców. Podana wpłata leasingowa nie oznacza całkowitego kapitału potrzebnego do uruchomienia firmy.',
  'All amounts are unverified estimates, not confirmed prices or guaranteed profits. The results omit full taxation, VAT, depreciation, financing and real payment schedules. Operating result is not owner compensation; if the owner’s time has not been costed, its value must be deducted separately. Leasing quotes, insurance rates and servicing costs require supplier verification. A lease down payment is not the total startup capital requirement.'],
 ['Harmonogram tygodniowy','Weekly roadmap'],['Lista przedstartowa','Pre-launch list'],
 ['Lista kontrolna','Checklist'],['Formalności i ryzyka','Compliance and risks'],
 ['Zasoby','Resources'],['Najbliższe kroki','Next steps'],['Ryzyka i sprzeczności','Risks and contradictions'],
 ['Priorytety optymalizacji','Optimization priorities'],['Propozycje do przetestowania','Ideas to test'],
 ['Jak wykonać kolejne zadania','How to complete each task'],['Punkty kontrolne','Checkpoints'],
 ['Kontrola brakujących założeń','Review of missing assumptions'],['Powiązanie twierdzeń ze źródłami','Claims and supporting sources'],
 ['Ograniczenia analizy rynku i źródła','Market research and source limitations'],
 ['Pochodzenie treści','Content provenance'],['Granice analizy','Analysis limits'],
 ['Charakter dokumentu','Purpose of this guide'],['Data przygotowania','Prepared on'],
 ['Wariant','Variant'],['Dostępny budżet','Available budget'],['Zespół','Team'],
 ['Rynek','Market'],['Branża','Industry'],['Forma','Business format'],
 ['Brak danych.','No data available.'],['Brak danych do zestawienia.','No data available for this table.'],
 ['Nie określono.','Not specified.'],['Do ustalenia','To be determined'],['Brak potwierdzonych danych','No confirmed information'],
 ['Źródło','Source'],['Twierdzenie wymagające weryfikacji','Claim requiring verification'],
 ['Nieokreślono','Not specified'],['Brak adresu','No URL available'],
 ['Brak zapisanych odpowiedzi.','No saved answers.'],['DO ZWERYFIKOWANIA','REQUIRES VERIFICATION'],
 ['CO TO OZNACZA DLA TWOJEGO BIZNESU','WHAT THIS MEANS FOR YOUR BUSINESS'],
 ['CO TO OZNACZA DLA TWOJEGO BIZNESU?','WHAT THIS MEANS FOR YOUR BUSINESS?'],
 ['KLUCZOWY WNIOSEK Z ANALIZY','KEY FINDING FROM THE ANALYSIS'],
 ['Harmonogram graficzny będzie dostępny po przygotowaniu tygodniowych działań.','A visual timeline will appear once the weekly tasks are prepared.'],
 ['Wniosek','Conclusion'],['Pierwszy krok','First step'],['Kierunek działania','Action direction'],
 ['Jak to zrobić','How to do it'],['Dlaczego','Why'],['Co potrzebne wcześniej','Prerequisites'],
 ['Oczekiwany rezultat','Expected outcome'],['Zależność','Dependency'],['Sposób weryfikacji','How to verify'],
 ['Koszt / kompromis','Cost / trade-off'],['Rezultat do sprawdzenia','Outcome to verify'],
 ['Rentowność','Profitability'],['Podstawa oceny','Basis of assessment'],
 ['Jak przetestować','How to test'],['Co powinno powstać','Deliverable'],
 ['Wniosek i zalecenie','Conclusion and recommendation'],
 ['Niektóre kroki Execution Guide wymagają konkretniejszych instrukcji — sprawdź ich zadania, czynności i rezultaty.','Some steps in the Execution Guide require clearer actions and outcomes.'],
];
// Template-only translations added after EN PDF visual audit.
entries.push(...[
 [
  "PREMIUM EDITION · 11 ETAPÓW",
  "PREMIUM EDITION · 11 STAGES"
 ],
 [
  "DROP LAB / TWOJA DROGA",
  "DROP LAB / YOUR ROADMAP"
 ],
 [
  "RAPORT W SKRÓCIE",
  "AT A GLANCE"
 ],
 [
  "Najważniejsze informacje.",
  "The essentials."
 ],
 [
  "W jednym miejscu.",
  "All in one place."
 ],
 [
  "Krótka orientacja przed szczegółowymi analizami. Informacje poniżej pochodzą z zapisanych etapów projektu.",
  "A quick orientation before the detailed analyses. The information below comes from the saved project stages."
 ],
 [
  "GŁÓWNY WNIOSEK Z AUDYTU",
  "MAIN FEASIBILITY FINDING"
 ],
 [
  "POMYSŁ",
  "IDEA"
 ],
 [
  "MODEL",
  "MODEL"
 ],
 [
  "MARKA",
  "BRAND"
 ],
 [
  "SCENARIUSZ BAZOWY · SZACUNKI",
  "BASE CASE · ESTIMATES"
 ],
 [
  "Przychód / 12 mies.",
  "Revenue / 12 months"
 ],
 [
  "Wynik operacyjny",
  "Operating result"
 ],
 [
  "Min. kapitał*",
  "Minimum capital*"
 ],
 [
  "Wartość szacunkowa",
  "Estimated amount"
 ],
 [
  "Bez pełnych podatków",
  "Excluding full taxes"
 ],
 [
  "Model uproszczony",
  "Simplified model"
 ],
 [
  "PIERWSZE DZIAŁANIA",
  "FIRST ACTIONS"
 ],
 [
  "Kolejność",
  "Order"
 ],
 [
  "Zadanie",
  "Task"
 ],
 [
  "Rezultat",
  "Deliverable"
 ],
 [
  "CO WARTO SPRAWDZIĆ",
  "WHAT TO VERIFY"
 ],
 [
  "* Syntetyczna strona orientacyjna. Wszystkie szacunki i propozycje wymagają weryfikacji w odpowiednich rozdziałach.",
  "* Executive overview only. Verify each estimate and proposal in the corresponding chapters."
 ],
 [
  "ODBIORCA",
  "CUSTOMER"
 ],
 [
  "OFERTA",
  "OFFER"
 ],
 [
  "DOTARCIE",
  "REACH"
 ],
 [
  "REALIZACJA",
  "DELIVERY"
 ],
 [
  "PRZYCHÓD",
  "REVENUE"
 ],
 [
  "DROP LAB / ZAPISANY MODEL",
  "DROP LAB / SAVED BUSINESS MODEL"
 ],
 [
  "MAPA STRATEGII",
  "STRATEGY MAP"
 ],
 [
  "JAK DZIAŁA TEN BIZNES",
  "HOW THIS BUSINESS WORKS"
 ],
 [
  "Od klienta.",
  "From the customer."
 ],
 [
  "Do przychodu.",
  "To revenue."
 ],
 [
  "Schemat przedstawia pięć elementów biznesu opisanych w projekcie. Pola bez danych oznaczono wprost — nie są automatycznie uzupełniane.",
  "This map presents five business elements from the saved project. Missing information is explicitly marked and never filled in automatically."
 ],
 [
  "WNIOSEK Z AUDYTU WYKONALNOŚCI",
  "FEASIBILITY REVIEW FINDING"
 ],
 [
  "NAJBLIŻSZE DZIAŁANIA",
  "NEXT ACTIONS"
 ],
 [
  "DO ZWERYFIKOWANIA",
  "TO VERIFY"
 ],
 [
  "Brak ukończonego audytu.",
  "No completed feasibility review."
 ],
 [
  "Wniosek będzie dostępny po ukończeniu etapu Reality Check.",
  "This finding becomes available after completing Reality Check."
 ],
 [
  "Brak opracowanej instrukcji wykonania.",
  "No execution guide has been prepared."
 ],
 [
  "Dane pochodzą z zapisanych analiz DROP LAB. Schemat jest mapą założeń, nie potwierdzeniem popytu ani rentowności.",
  "All information comes from the saved DROP LAB analyses. This diagram maps assumptions; it does not confirm demand or profitability."
 ],
 [
  "FAZA",
  "PHASE"
 ],
 [
  "TYGODNIE",
  "WEEKS"
 ],
 [
  "Etap planu",
  "Planning phase"
 ],
 [
  "Nie zaplanowano",
  "Not planned"
 ],
 [
  "Rezultat do ustalenia",
  "Deliverable to be decided"
 ],
 [
  "Oś czasu jest oparta na zapisanym planie. Zależności i szczegółowe zadania znajdują się w dalszej części rozdziału.",
  "This timeline is based on the saved plan. Dependencies and detailed tasks are described later in this chapter."
 ],
 [
  "Przychody",
  "Revenue"
 ],
 [
  "Koszty operacyjne · orientacyjne PLN, miesięcznie",
  "Operating costs · indicative PLN, monthly"
 ],
 [
  "Zestawienie wyników",
  "Results overview"
 ],
 [
  "Wykres scenariusza bazowego",
  "Base-case chart"
 ],
 [
  "Ostrożny",
  "Conservative"
 ],
 [
  "Bazowy",
  "Base case"
 ],
 [
  "Optymistyczny",
  "Optimistic"
 ],
 [
  "Wynik operacyjny / 12 mies. · PLN",
  "Operating result / 12 months · PLN"
 ],
 [
  "Linia środkowa oznacza 0 zł. Wykres pokazuje wyłącznie scenariusze zapisane w projekcie — nie są gwarancją wyniku.",
  "The center line represents 0 PLN. Only saved scenarios are shown; they do not guarantee results."
 ],
 [
  "Orientacyjna liczba transakcji przy niezmienionym początkowym miksie sprzedaży. Wynik zmieni się, jeśli zmienią się udziały poszczególnych źródeł przychodu.",
  "An indicative transaction count assuming the original sales mix stays unchanged. Results change if revenue-stream proportions shift."
 ],
 [
  "jednostek / mies.",
  "units / month"
 ],
 [
  "Jednostek / mies.",
  "Units / month"
 ],
 [
  "Wersja demonstracyjna pokazuje tylko zarys faz.",
  "The demo version shows only the outline of each phase."
 ],
 [
  "Trzy fazy",
  "Three phases"
 ],
 [
  "Oczekiwany rezultat",
  "Expected deliverable"
 ],
 [
  "Obszar",
  "Area"
 ],
 [
  "Co należy sprawdzić",
  "What to verify"
 ],
 [
  "Rodzaj zasobu",
  "Resource type"
 ],
 [
  "Rejestr ryzyk",
  "Risk register"
 ],
 [
  "Priorytet",
  "Priority"
 ],
 [
  "Ryzyko",
  "Risk"
 ],
 [
  "Wysoki",
  "High"
 ],
 [
  "Średni",
  "Medium"
 ],
 [
  "Niższy",
  "Low"
 ],
 [
  "WYSOKI PRIORYTET",
  "HIGH PRIORITY"
 ],
 [
  "DO SPRAWDZENIA",
  "REQUIRES VERIFICATION"
 ],
 [
  "OBSZAR DO ROZWAŻENIA",
  "WORTH CONSIDERING"
 ],
 [
  "Jak ograniczyć straty, zwiększyć wykonalność i poprawić plan.",
  "How to reduce losses, improve feasibility and strengthen the plan."
 ],
 [
  "Audyt wykonalności: co może nie zadziałać i co sprawdzić.",
  "Feasibility review: what could fail and what to verify."
 ],
 [
  "Praktyczna instrukcja przejścia od planu do działania.",
  "Practical instructions for turning the plan into action."
 ],
 [
  "12 tygodni działań, zasoby i kontrola gotowości przed startem.",
  "A 12-week roadmap, resources and readiness checks before launch."
 ],
 [
  "Zmiana",
  "Change"
 ],
 [
  "Kompromis",
  "Trade-off"
 ],
 [
  "Sekcja",
  "Section"
 ],
 [
  "Twierdzenie",
  "Claim"
 ],
 [
  "Powiązany wynik wyszukiwarki",
  "Related search result"
 ],
 [
  "Adres",
  "URL"
 ],
 [
  "Zapisany tryb",
  "Saved mode"
 ],
 [
  "Odpowiedzi klienta",
  "Customer answers"
 ],
 [
  "Dane demonstracyjne",
  "Demo data"
 ],
 [
  "Projekt własny / demo",
  "User-provided / demo"
 ],
 [
  "Analiza wspomagana AI",
  "AI-assisted analysis"
 ],
 [
  "Informacje klienta",
  "Customer information"
 ],
 [
  "Brak danych",
  "No data"
 ],
 [
  "Gemini + wybory klienta",
  "Gemini + customer choices"
 ],
 [
  "Raport łączy odpowiedzi klienta oraz robocze propozycje DROP LAB. AI może popełniać błędy. Raport ma charakter informacyjny i edukacyjny, nie gwarantuje sukcesu i nie stanowi porady inwestycyjnej, finansowej, prawnej, podatkowej ani księgowej. Informacje, źródła i prognozy wymagają niezależnej weryfikacji przed podjęciem decyzji.",
  "This guide combines the founder’s answers with draft proposals from DROP LAB. AI can make mistakes. This guide is informational and educational, does not guarantee success, and is not investment, financial, legal, tax or accounting advice. Information, sources and forecasts must be independently verified before making decisions."
 ],
 [
  "Źródła nie potwierdzają jeszcze wszystkich założeń.",
  "The available sources do not yet confirm every assumption."
 ],
 [
  "Brak zapisanych zewnętrznych źródeł. Analiza zawiera hipotezy do weryfikacji.",
  "No external sources were saved. The analysis contains hypotheses that need verification."
 ],
 [
  "Dopasowanie oparte na fragmencie wyniku wyszukiwania. Nie zastępuje otwarcia i sprawdzenia źródła.",
  "The match is based on a search-result excerpt. It does not replace opening and verifying the source."
 ],
 [
  "Brak wiarygodnych powiązań poszczególnych twierdzeń ze źródłami. Powyższa bibliografia nie jest dowodem dla każdego zdania.",
  "There are no reliable claim-to-source links. A list of sources does not substantiate every claim."
 ],
 [
  "* Uproszczony przepływ gotówki bez podatków, terminów płatności i finansowania. Zapas opłacony na starcie nie jest ponownie opłacany w miesiącu sprzedaży, jeśli model ma potwierdzony podział magazynu; późniejsze zakupy pokrywa symulacja. Prognozowana sezonowość i rezerwy gwarancyjne są szacunkowe. Min. kapitał jest wynikiem symulacji, nie rekomendacją inwestycyjną.",
  "* Simplified cash flow excludes taxes, actual payment terms and financing. Initial inventory is not paid twice when stock accounting is confirmed; later purchases are included in the simulation. Seasonality and warranty reserves are estimates. Minimum capital is a simulated result, not an investment recommendation."
 ],
 [
  "FAZA 1",
  "PHASE 1"
 ],
 [
  "FAZA 2",
  "PHASE 2"
 ],
 [
  "FAZA 3",
  "PHASE 3"
 ]
]);
const EXTRA_CHROME_TRANSLATIONS=[
 ['Etap','Stage'],['Krok','Step'],['Brak','None'],['Bez nowej publikacji','No new post'],['Koszt jednostkowy nie został rozbity na zakup, wysyłkę, prowizje, pakowanie i pozostałe wydatki.','The unit cost has not been itemised into purchase, shipping, fees, packaging and other direct costs.'],['Rozbicie kosztu zmiennego','Variable cost breakdown'],['Składnik kosztu','Cost component'],['Na sztukę','Per unit'],['Kraj działalności (jeśli wskazano)','Country of operation (if specified)'],['Wydatki przed pierwszą sprzedażą','Expenses before the first sale'],
 ['Sygnały rynku','Market signals'],['Konkurencja','Competition'],
 ['Brak ukończonego audytu.','No completed feasibility review.'],
 ['Wniosek będzie dostępny po ukończeniu etapu Reality Check.','A conclusion will appear after the Reality Check stage.'],
 ['Brak opracowanej instrukcji wykonania.','No execution guide has been prepared.'],
 ['Brak potwierdzonych danych','No confirmed information'],
 ['Nazwa marki do ustalenia','Brand name to be decided'],
 ['Brak danych','No information'],
 ['Dane demonstracyjne','Demonstration data'],
 ['Informacje klienta','Founder input'],
 ['Analiza wspomagana AI','AI-assisted analysis'],
 ['Projekt własny / demo','Founder input / demonstration'],
 ['Gemini + wybory klienta','Gemini + founder choices'],
 ['Początkujący','Beginners'],['Średni','Medium'],['Niższy','Lower'],['Wysoki','High'],
 ['Minimalny','Minimal'],['Standardowy','Standard'],['Ambitny','Ambitious'],
 ['Brak zapisanych źródeł','No saved sources'],
 ['Wersja demonstracyjna pokazuje tylko zarys faz.','The demonstration only provides an outline of the phases.'],
 ['Od klienta.','From the customer.'],['Do przychodu.','To revenue.'],
 ['Czas realizacji według źródeł przychodu','Fulfilment time by revenue stream'],
 ['Źródło przychodu','Revenue stream'],['Czas jednej realizacji','Time per transaction'],
 ['Do pomiaru','To be measured'],['PROGNOZA OGRANICZONA PRZEPUSTOWOŚCIĄ','CAPACITY-ADJUSTED FORECAST'],
 ['Data nieustalona','Date unavailable'],['Niezweryfikowane','Unverified'],['Do sprawdzenia','To verify']
];
const dict=new Map([...entries,...EXTRA_CHROME_TRANSLATIONS]);
function translateText(raw){
 const core=raw.trim(); if(!core)return raw;
 const leading=raw.slice(0,raw.indexOf(core)),trailing=raw.slice(raw.indexOf(core)+core.length);
 let result=dict.get(core);
 if(!result){
  if(/^ETAP\s+\d{2}\s*\/\s*11$/.test(core))result=core.replace('ETAP','STAGE');
  else if(/^\d{2}\s*\/\s*(?:POMYSŁ|MODEL|MARKA|ODBIORCA|OFERTA|DOTARCIE|REALIZACJA|PRZYCHÓD)$/.test(core))result=core.replace(/POMYSŁ$/,'IDEA').replace(/MARKA$/,'BRAND').replace(/ODBIORCA$/,'CUSTOMER').replace(/OFERTA$/,'OFFER').replace(/DOTARCIE$/,'REACH').replace(/REALIZACJA$/,'DELIVERY').replace(/PRZYCHÓD$/,'REVENUE');
  else if(/^DZIEŃ\s+\d+/i.test(core))result=core.replace(/^DZIEŃ/i,'DAY');
  else if(/^KROK\s+\d{2}$/i.test(core))result=core.replace(/^KROK/i,'STEP');
  else if(/^FAZA\s+\d+\s*·\s*TYGODNIE\s+\d+–\d+$/i.test(core))result=core.replace(/^FAZA/i,'PHASE').replace('TYGODNIE','WEEKS');
  else if(/^\d+ tygodni działań, zasoby i kontrola gotowości przed startem\.$/.test(core))result=core.replace(/^(\d+) tygodni działań, zasoby i kontrola gotowości przed startem\.$/,'$1-week implementation roadmap, resources and readiness checks.');
  else if(/^12 miesięcy · /.test(core))result=core.replace(/^12 miesięcy/,'12 months').replace(/Ostrożny$/,'Conservative').replace(/Bazowy$/,'Base case').replace(/Optymistyczny$/,'Optimistic');
  else if(/^Wynik operacyjny \/ 12 mies\. · /.test(core))result=core.replace(/^Wynik operacyjny \/ 12 mies\. · /,'Operating result / 12 months · ');
  else if(/^Linia środkowa oznacza 0 (?:zł|(?:PLN|USD|GBP|EUR))\./.test(core))result=core.replace(/^Linia środkowa oznacza 0 (zł|PLN|USD|GBP|EUR)\./,(_full,cur)=>'The centre line marks zero '+(cur==='zł'?'PLN':cur)+'.').replace('Wykres pokazuje wyłącznie scenariusze zapisane w projekcie — nie są gwarancją wyniku.','The chart only shows saved scenarios and does not guarantee outcomes.');
  else if(/^Data raportu: /.test(core))result=core.replace(/^Data raportu: /,'Report date: ').replace(/Raport opracowany na podstawie zapisanych danych projektu\./,'Prepared from the saved project data.');
 }
 return result?leading+result+trailing:raw;
}
export function translateReportChrome(html,language){
 if(language!=='en')return html;
 const delimiter='</style></head><body>';
 const pos=html.indexOf(delimiter);
 if(pos<0)return html;
 let body=html.slice(pos+delimiter.length);
 // Translate only whole, known UI text nodes. Leave arbitrary user and AI paragraphs untouched.
 body=body.replace(/>([^<>]+)</g,(full,part)=>'>'+translateText(part)+'<');
 body=body.replace(/(<html\s+lang=")pl(")/,'$1en$2');
 return html.slice(0,pos+delimiter.length).replace('<html lang="pl">','<html lang="en">')+body;
}
