# DROP LAB v5.25.1 — Brighton EN hotfix (lokalna gałąź testowa)

**Baza:** pełna dostępna paczka GitHub v5.25. **Nie jest to v5.26**. Nie dotyczy automatycznie kodu obecnie wdrożonego w Renderze. Nie uruchomiono produkcyjnych wywołań Gemini, OpenRouter ani Supabase.

## Naprawione lub zabezpieczone w tej paczce

- **B016 / P0 — waluta:** obowiązkowe pytanie o budżet ma oddzielne pole numeryczne i listę walut **PLN / USD / GBP / EUR**. Zapis nadal zgodny ze starymi wartościami `12000 GBP` (identyfikator pytania bez zmian). `currency_policy.mjs` wymusza walutę budżetu w kontekście finansowym, AI, Project Memory, obliczeniach, etapie 8 i renderze PDF. Modele z niezgodną walutą nie są akceptowane. Wygenerowanie PDF z niezgodną walutą jest blokowane. Nie ma konwersji walut; kwoty to nadal szacunki wymagające lokalnej weryfikacji. Starszy projekt z budżetem PLN bez pola `currency` jest odczytywany jako dziedziczony PLN, nie jako obca waluta.
- **B017 / P0 — Business Launch w PL:** osobny, pełny angielski system prompt do etapu 8 (British English), angielska instrukcja użytkownika, kontrola polskiego tekstu w wyniku. Na tydzień 1 walidator akceptuje `No prerequisites`, dla kolejnych tygodni nadal wymaga zależności.
- **B019 / P0 — naprawy u klienta:** po odrzuceniu obu kandydatów etapu 8 (np. nieprawidłowe `dependency` + OpenRouter HTTP 402) system wykonuje jedną ograniczoną próbę ratunkową bez klikania po stronie klienta; zachowuje dotychczasowe etapy. Jeśli nie uzyska wyniku, raport pozostaje niegotowy. Wynik bez niezależnej oceny nadal jest oznaczony jako **bez niezależnej oceny**.
- **B020 / P1 — rezerwa:** rozpoznawane pozycje rezerwy gotówkowej są wyłączane z wydatków startowych i zapisane oddzielnie. Rezerwa nie jest kosztem. Nie należy traktować tego jako kompletnej obsługi rachunkowości płynnościowej.
- **B021 / P1 — przekroczenie budżetu:** ostrzeżenie w audycie i w PDF, jeżeli `minimumCapital` scenariusza ostrożnego **plus zachowywana rezerwa** przekraczają potwierdzony budżet.
- **Znikająca lokalizacja:** market region jest zapisywany po `input` (również wklejenie); przed analizą synchronizowany jest aktualny stan pola.
- **UI:** mapa budżetu ma własną etykietę (bez `undefined`), liczniki etapu 2/3 mają `/ 11`, ukryte opisy SELECTED/WYBRANO mają poprawne `aria-hidden`, lista projektów pokazuje stan ładowania zamiast zera, podsumowanie pomysłu nie jest ucinane w połowie słowa.
- **B018 — częściowo:** angielskie odpowiedniki standardowych pytań etapu IDEA w PDF, w tym obowiązkowego pytania o budżet; poprawki do istniejącej warstwy EN z v5.24. Odpowiedzi klienta są zachowywane w oryginalnym języku.
- **B022 — częściowo:** kontrola obecności powiązania źródła z twierdzeniem (tytuł/URL) generuje ostrzeżenie o wątpliwym odwołaniu. **Nie jest to weryfikacja semantyczna**, czy strona faktycznie potwierdza twierdzenie.
- **B023 — częściowo:** instrukcje finansowe wymagają uwzględnienia jurysdykcji wynikającej z lokalizacji (UK nie może mieć domyślnych polskich ZUS/PIT/KRS); nie dodano ani nie zweryfikowano aktualnej bazy stawek/prawa UK.
- **B024:** instrukcje AI EN preferują British English, a etap 8 ma dedykowany prompt.

## Nadal do zrobienia / do sprawdzenia na aktualnym repozytorium i rzeczywistym raporcie Brighton

1. Pełny przebieg od zakładania projektu do 33-stronicowego PDF na środowisku testowym z produkcyjnymi modelami. Nie przeprowadzono go lokalnie. Oryginalny kompletny raport Brighton nie był dostarczony jako plik w tej sesji.
2. Kompletny audyt EN wszystkich ekranów i rozdziałów oraz swobodnych tekstów AI. Wiele istniejących danych historycznych lub przykładów po polsku jest zachowanych; nie oznacza to ukończenia B018 w 100%.
3. B019 w pozostałych etapach poza 8 (inne walidacje/retry wymagają osobnych prób).
4. Pełna analiza, czy źródła faktycznie dowodzą konkretnych twierdzeń (B022) oraz rzeczywista, weryfikowalna regionalizacja podatków i formalności (B023).
5. Płatności/limity OpenRouter 402 pozostają problemem dostawcy: system nie może tworzyć wiarygodnego raportu bez działającej alternatywy.

## Wyniki testów lokalnych

- `node TESTY_BRIGHTON_FINANCE.mjs` — waluta, rezerwa, PDF, budżet, zależności; **przeszedł**.
- `node TESTY_BRIGHTON_RESILIENCE.mjs` — EN system prompt, dwie awarie i bounded rescue etapu 8; **przeszedł**.
- `node TESTY.mjs` — 32 testy; **przeszedł**.
- `node TESTY_GEMINI_503.mjs`, `TESTY_TROJMODELOWE.mjs`, `TESTY_PLATFORM.mjs`, `TESTY_V522_JAKOSC.mjs`, `TESTY_V511_INTEGRITY.mjs`, `TESTY_V5_14_SCALE.mjs`, `TESTY_LAUNCH.mjs`, `TESTY_FINANCE_ENGINE_V54.mjs`, `TESTY_V513_FINANCIAL_RELIABILITY.mjs`, `TESTY_V523_BUDZET_JEZYK.mjs`, `TESTY_V524_EN_PDF_UI.mjs`, `TESTY_V525_PROJECT_MEMORY.mjs` — wszystkie **przeszły**.
- Render bezpośredni A4 w Chromium z syntetycznym projektem w GBP — **27 stron**, kwoty £900 i £3,000 widoczne, bez znaczników `900 PLN` i `0 PLN`. To test szablonu, nie oryginalny raport Brighton.
- Syntax check JS serwera i kodu inline kreatora — **przeszedł**.

## Test regresji do wykonania na środowisku użytkownika

Projekt: **Brighton Bike Repair**, obszar: **Brighton, United Kingdom**, kwota początkowa **12000 GBP**, czynsz **900 GBP**, rezerwa **3000 GBP**. Weryfikuj kwoty, założenia lokalne, brak PLN w finansach, poprawność etapu 8, niezależną ocenę i cały PDF. Błędnej waluty nie wolno po cichu poprawiać etykietą.
