> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.45: zob. `35_SPARSE_FINAL_REPAIR.md` — krótki schemat producenta, ograniczone ponowienie błędnego JSON, jawne podstawy porównania kapitału, testy PL/EN i ograniczenia. Brak zmian SQL.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.42 (2026-12-08):** Eugene ma 11/11 zapisanych etapów, końcowy PDF nadal niepotwierdzony live (503). Kompaktowy audyt, oznaczenia etapów na podstawie rzeczywistych stron PDF, maks. 22 000 bajtów pakietu, części bez pomijania treści; 42/42 lokalnych skryptów PASS, brak zmian SQL. Szczegóły: `32_COMPACT_FINAL_AUDIT.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.40 (2026-12-08):** priorytet to stabilne generowanie, potem jakość. Wspólna normalizacja liczb i scenariuszy finansowych PL/EN, bez zmian bazy, dostawców i końcowego sędziego. 40/40 skryptów lokalnych PASS, 25 kontroli nowego testu; live niepotwierdzone. Szczegóły: `30_FINANCE_INPUT_NORMALIZATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# Silnik AI — v5.26.29, kontrola zapętlenia

> **Stan aktualizacji v5.26.30 (2026-12-07):** Dodano odtwarzaną z zapisanego projektu mapę pochodzenia `projectProvenance`, graf zależności, identyfikatory źródeł etapów dla rozdziałów PDF i test regresyjny. To metadane do przyszłego Final Judge, **nie** wdrożony końcowy sędzia, nie automatyczna naprawa i nie gwarancja bezbłędnych nowych wyników. v5.26.29 nadal wymaga uprzednio uruchomionej migracji 003. W v5.26.30 nie ma nowej migracji SQL. Testy lokalne ≠ weryfikacja Render/Mistral/Supabase.


Sędzia nadal jest **per etap**. Wybór Mistral z wersji 28 nie został zmieniony. Każda próba dotarcia do producenta/review jest wewnątrz jednego, chronionego przez lease zadania, jeśli płatna platforma jest aktywna. Dwa identyczne żądania nie uruchamiają dwóch zestawów modeli; po sukcesie drugi odbiera zapisaną odpowiedź. Skorygowana odpowiedź z identycznym hashem jest odrzucana jako brak postępu. Krytyczne błędy są obsługiwane w granicach konkretnej ścieżki; nie ma globalnej liczby napraw, którą klient mógłby „wyczerpać”.

Ścieżka jednej próby ma skończony budżet (domyślnie 60 zarezerwowanych wywołań, 12 minut), aby uniknąć nieskończonego przepalania tokenów. Stosujemy stop/diagnostykę zamiast zaakceptowania wadliwego raportu. Program *nie* potrafi w wersji 29 sam zlecić adminowi/workerowi innej strategii po diagnozie; tę automatyzację przewiduje roadmapa.

---

# Silnik AI i sędzia — stan i plan

## Obecny przepływ (v5.26.28)
1. Producent Gemini przygotowuje treść. W wybranych etapach działa drugi producent przez OpenRouter (`OPENROUTER_MODEL`, historycznie `openai/gpt-4o-mini`).
2. Kod normalizuje dane, sprawdza poprawność struktury i części twardych ograniczeń.
3. Niezależny sędzia ocenia A i B (albo A jeśli B nie działa). Wczesne etapy 1–5 idą przez `supervision_engine.mjs`, późniejsze etapy przez `comparative_ai.mjs`.
4. Możliwe werdykty: `accept`, `revise`, `reject`; `winner=A/B`, `critical=boolean`, korekty `{path,issue,evidence}`.
5. Obecne pętle per etap mają ograniczone rundy korekt i pre-judge; status samodzielnej oceny NIE zastępuje walidacji deterministycznej.

## Dane udostępniane sędziemu
`independent_review.mjs/buildJudgeEvidence` odczytuje potwierdzone fakty, zapisane odpowiedzi i ograniczenia, finansową bazę oraz fragmenty badań. Ze względów limitów danych moduł ogranicza m.in. liczbę fact entries, odpowiedzi i snippetów. Kandydaci A/B i kontekst są również limitowane znakami. Jest to realne ograniczenie wymagające przebudowy w v5.26.30–32. Fragment wyszukiwania nie stanowi dowodu, że pełna strona potwierdza twierdzenie. Sędzia nie powinien twierdzić, że niezależnie otworzył pełne strony.

## Wydanie v5.26.28 — zmiana dostawcy
- NOWE: `mistral_judge.mjs` wywołuje `https://api.mistral.ai/v1/chat/completions`.
- Model domyślny: `mistral-large-4` (możliwy override `MISTRAL_JUDGE_MODEL`).
- Strukturalny JSON przez `response_format.type=json_schema`, `json_schema.schema_definition`, `strict=true`.
- Wyłączono produkcyjne gałęzie Groq w `server.mjs` i `comparative_ai.mjs`. `groq_judge.mjs` pozostaje dla porównania historycznego i dotychczasowych testów jednostkowych.
- Wspólny `judge_router.mjs` służy obydwu ścieżkom. Bez prawidłowego werdyktu etap nie zostaje zaakceptowany przez sędziego.
- Logi Mistral zawierają tokeny prompt i completion, model, fazę, liczbę prób (nie surowe dane klienta ani klucz API).
- Failover Gemini jest WYŁĄCZONY domyślnie (`DROP_LAB_JUDGE_GEMINI_FALLBACK=0`) ze względu na niezaplanowane koszty. Po świadomej decyzji można włączyć `1`.

## Obecne zabezpieczenia transportu Mistral
- 429: klasyfikacja hard quota vs tymczasowa; uwzględnia `Retry-After`, maksymalnie 2 dodatkowe próby.
- 5xx i timeout: ograniczone ponowienia z backoff.
- 401/402/403 i wyczerpany dzienny limit: circuit breaker otwierany na 10 minut; powtarzane awarie na 60 sekund po 3 nieudanych wywołaniach w 2 minuty.
- Breaker działa per-proces (NIE jest rozproszony między instancjami Render; po restarcie resetuje się). Pełny trwały anti-loop dopiero w v5.26.29.
- Ponowna próba wymaga rezerwacji dodatkowego wywołania (stary licznik globalny w `server.mjs`; jego biznesową politykę trzeba przebudować).

## Planowane: Final PDF Audit & Targeted Repair
Sędzia na końcu otrzyma wszystkie dane 11 etapów oraz roboczy PDF lub jego zweryfikowaną reprezentację. Wykrywa problemy krytyczne z dokładną lokalizacją etapu/pola, może wskazać wartość poprawną tylko gdy jest ona wsparta danymi klienta lub obliczeniem, zleca naprawę producentowi/kalkulatorowi, aktualizuje zależności i ponawia audyt. Oddzielny budżet 3 działań na poprawę najsłabszych fragmentów, bez wliczania w korekty krytyczne. Brak globalnego limitu „napraw należnych klientowi” nie oznacza bezterminowego wykonywania tego samego błędnego promptu. Nieskuteczne ścieżki muszą przechodzić do diagnostyki.
