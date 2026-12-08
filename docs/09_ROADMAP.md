> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.45: zob. `35_SPARSE_FINAL_REPAIR.md` — krótki schemat producenta, ograniczone ponowienie błędnego JSON, jawne podstawy porównania kapitału, testy PL/EN i ograniczenia. Brak zmian SQL.

> Aktualizacja v5.26.44: zob. `34_FINAL_FINANCE_REPAIR.md` — końcowa korekta finansów i etapów 06–11, migracja 007, wyniki testów i ograniczenia.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.42 (2026-12-08):** Eugene ma 11/11 zapisanych etapów, końcowy PDF nadal niepotwierdzony live (503). Kompaktowy audyt, oznaczenia etapów na podstawie rzeczywistych stron PDF, maks. 22 000 bajtów pakietu, części bez pomijania treści; 42/42 lokalnych skryptów PASS, brak zmian SQL. Szczegóły: `32_COMPACT_FINAL_AUDIT.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.40 (2026-12-08):** priorytet to stabilne generowanie, potem jakość. Wspólna normalizacja liczb i scenariuszy finansowych PL/EN, bez zmian bazy, dostawców i końcowego sędziego. 40/40 skryptów lokalnych PASS, 25 kontroli nowego testu; live niepotwierdzone. Szczegóły: `30_FINANCE_INPUT_NORMALIZATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.39 (2026-12-08):** usunięto pozostały ścieżkowy mechanizm korekt producenta finansów; jedna ograniczona korekta pełnego draftu, zachowana normalizacja i niezależna ocena. Poprawiono jedną zatwierdzoną usługę i odtworzenie danych do ponownej oceny. 39/39 skryptów lokalnych PASS, live niepotwierdzone. Bez migracji i zmian konfiguracji. Szczegóły: `29_FINANCE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.38 (2026-12-08):** wspólne ponawianie Autopilota 06–11 respektuje `retryAfterSeconds` i `Retry-After`, bez zmiany sędziego, SQL, kredytów ani finalnego PDF. 38/38 skryptów lokalnych PASS (mock AI/DB); nie potwierdzono poprawki live ani pierwotnej przyczyny 502 Eugene. Szczegóły: `28_AUTOPILOT_RETRY.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

# DROP LAB — roadmap po v5.26.31

| Wersja | Zakres | Stan |
|---|---|---|
| v5.26.28 | Mistral Judge zamiast aktywnego Groq | Kod i testy offline; wywołania Mistral na Render niepotwierdzone |
| v5.26.29 | Trwałe lease i wykrywanie zapętleń | Kod i testy offline; migracja 003 według potwierdzenia użytkownika wykonana, pełne działanie live niepotwierdzone |
| **v5.26.30** | Mapa pochodzenia informacji, graf zależności, znaczniki rozdziałów PDF | **Kod i regresje lokalnie wykonane**; brak nowej migracji |
| **v5.26.31** | Final PDF Judge: globalny audyt i deterministyczna bramka | **Kod i testy lokalne wykonane**; SQL 004/Poppler/live wymagają potwierdzenia |
| **v5.26.32** | Ograniczona naprawa tekstu, re-audyt zależności, 3 trwałe zapytania jakościowe | Kod i testy lokalne; naprawy liczb i pełna kaskada nadal otwarte |
| v5.26.33 | Jeden finalny niezmienny PDF, cleanup, kredyty, testy E2E | Plan |

## v5.26.30 — faktyczny zakres
- `provenance_map.mjs`: 11 znormalizowanych identyfikatorów etapów, źródłowe ścieżki JSON, referencje do rozdziałów PDF, fingerprinty stanu, zależności kierunkowe i ich domknięcie.
- `projectProvenance` budowane ze snapshotu po stronie serwera przy zapisie; dane przesłane z przeglądarki są ignorowane.
- `pendingImpacts`: zmiana wcześniej zapisanego etapu wskazuje starsze, nieodświeżone wyniki etapów zależnych; aktualizacja zależnego etapu usuwa jego wpis.
- `__dlProvenance`: mały zestaw wskaźników pochodzenia dla producentów; NIE podmienia surowych potwierdzonych faktów.
- Rozdziały HTML/PDF otrzymują niewidoczne atrybuty `data-dl-stage`, `data-dl-origin`.
- Nie wprowadzono automatycznego przeliczenia ani blokowania eksportu na podstawie samych `pendingImpacts` (ryzyko zamrożenia starych projektów). Wersja 31/32 ma ustalić bramkę i sposób naprawy.

## v5.26.31 — Final PDF Judge [KOD PRZYGOTOWANY]
Audyt pełnego projektu z odczytem mapy źródeł, odpowiedzi klienta, ustrukturyzowanych danych i roboczego PDF. Odróżnić błędy krytyczne od sugestii. Deterministyczna walidacja przed wydaniem klientowi nie może być zastąpiona statusem AI. Odczyt tekstu rzeczywiście wyrenderowanego PDF sprawdzony lokalnie na 15 stronach syntetycznego projektu. Nie testowano live pełnej ścieżki zaakceptowanego raportu. Naprawy w v32, niezmienny PDF w v33.

## v5.26.32 — Targeted Repair + Quality [KOD CZĘŚCIOWY / PLAN DO DOMKNIĘCIA]
Sędzia może proponować dokładne zmiany pól tylko z podaniem dowodu (np. 100→60 min na podstawie odpowiedzi klienta). Aktualizacja danych i wszystkich zależnych etapów, obowiązkowa rewalidacja. Wspólna pula **3 żądań jakościowych** na cały raport; błędy krytyczne poza tą pulą, ale bez nieskończonej ścieżki retry.

## v5.26.33 — Immutable PDF & QA [PLAN]
Ukończony projekt trwale zapisuje jeden niezmienny, zatwierdzony PDF; po bezpiecznej finalizacji usuwane są wyłącznie osierocone/robocze artefakty. Jednokrotne rozliczenie kredytu, pełne testy przepływu E2E i kosztu z prawdziwymi dostawcami.

## P0 przed premierą
Zdarzenia producent/sędzia, awarie API/limitów, wieloetapowe checkpointy i worker po restarcie, atomowe aktualizacje całego zestawu zależnego, automatyczny audyt PDF, bezpieczne sprzątanie i zweryfikowane środowisko Supabase/Render. Samo zaliczenie testów offline nie zamyka żadnego z tych wymagań.

## v5.26.33 — status faktyczny
Kod atomowej finalizacji PDF, idempotencja tworzenia projektu i testy HTTP są przygotowane. Nie oznacza to ukończenia wszystkich sześciu pakietów funkcjonalnie. Publiczny launch wstrzymany do zamknięcia P0 (patrz 18_OPEN_ISSUES.md).
