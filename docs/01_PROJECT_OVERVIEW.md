> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.45: zob. `35_SPARSE_FINAL_REPAIR.md` — krótki schemat producenta, ograniczone ponowienie błędnego JSON, jawne podstawy porównania kapitału, testy PL/EN i ograniczenia. Brak zmian SQL.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.40 (2026-12-08):** priorytet to stabilne generowanie, potem jakość. Wspólna normalizacja liczb i scenariuszy finansowych PL/EN, bez zmian bazy, dostawców i końcowego sędziego. 40/40 skryptów lokalnych PASS, 25 kontroli nowego testu; live niepotwierdzone. Szczegóły: `30_FINANCE_INPUT_NORMALIZATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.39 (2026-12-08):** usunięto pozostały ścieżkowy mechanizm korekt producenta finansów; jedna ograniczona korekta pełnego draftu, zachowana normalizacja i niezależna ocena. Poprawiono jedną zatwierdzoną usługę i odtworzenie danych do ponownej oceny. 39/39 skryptów lokalnych PASS, live niepotwierdzone. Bez migracji i zmian konfiguracji. Szczegóły: `29_FINANCE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.38 (2026-12-08):** wspólne ponawianie Autopilota 06–11 respektuje `retryAfterSeconds` i `Retry-After`, bez zmiany sędziego, SQL, kredytów ani finalnego PDF. 38/38 skryptów lokalnych PASS (mock AI/DB); nie potwierdzono poprawki live ani pierwotnej przyczyny 502 Eugene. Szczegóły: `28_AUTOPILOT_RETRY.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# Aktualizacja stanu projektu — v5.26.29 (7 grudnia 2026)

> **Stan aktualizacji v5.26.30 (2026-12-07):** Dodano odtwarzaną z zapisanego projektu mapę pochodzenia `projectProvenance`, graf zależności, identyfikatory źródeł etapów dla rozdziałów PDF i test regresyjny. To metadane do przyszłego Final Judge, **nie** wdrożony końcowy sędzia, nie automatyczna naprawa i nie gwarancja bezbłędnych nowych wyników. v5.26.29 nadal wymaga uprzednio uruchomionej migracji 003. W v5.26.30 nie ma nowej migracji SQL. Testy lokalne ≠ weryfikacja Render/Mistral/Supabase.


**Stan:** wydanie przygotowane i sprawdzone lokalnie; nie zostało wdrożone na Render ani na produkcyjnym Supabase. Nowa migracja `supabase/003_ai_job_lease.sql` jest obowiązkowa przed uruchomieniem nowego kodu na istniejącym koncie klientów. Producentami pozostają Gemini i (w wybranych etapach) OpenRouter; od wersji 28 niezależny sędzia używa Mistral, z Gemini jako opcjonalnym fallbackiem. Nadal 11 etapów.

**Nowość v29:** trwała, atomowa kontrola *jednego aktywnego żądania generowania na projekt i trasę etapu*, zapis statusu i odcisku błędu, przechwytywanie równoległych duplikatów, zapis udanego wyniku do powtórnego odczytu bez nowego wywołania AI, wykrywanie identycznego wyniku korekty, możliwość diagnostyki i ręcznego restartu tylko przez administratora. Nie jest to jeszcze globalny sędzia PDF ani pełna kolejka przetwarzania w tle.

---

# DROP LAB — dokumentacja projektu
Wydanie dokumentacji: v5.26.28 | 2026-12-07 | język: PL

## Cel produktu
DROP LAB (droplabai.com) to platforma dla osób mających pomysł na działalność, ale potrzebujących uporządkowanego planu jej realizacji. Wynik docelowy: spersonalizowany, praktyczny biznesplan (Complete Business Blueprint), uwzględniający klientów, konkurencję, model działalności, markę, marketing, koszty, przepustowość, ryzyka i instrukcję wdrożenia.

Nie wolno gwarantować zarobków ani sukcesu, wymyślać posiadanych zasobów lub przedstawiać założeń jako potwierdzonych faktów. Język projektu, kraj działalności i waluta są odrębnymi polami. Użytkownik odpowiada na możliwie mało pytań; mechanizmy wewnętrzne powinny same wykonywać poprawki.

## Wyróżnik
Docelowa konfiguracja: 2 modele przygotowujące propozycje, 1 niezależny sędzia wybierający lepszą i kierujący korekty do modelu, do tego niezależne, deterministyczne reguły ochrony danych i finansów. Sędzia ma do dyspozycji dane klienta, pamięć projektu i zapisane fragmenty badań rynku. NIE ma w obecnym kodzie niezależnego otwierania pełnych stron podczas oceny.

## Fakty vs cele
- WDROŻONE W KODZIE: 11-etapowy kreator, angielsko/polska obsługa w części interfejsu i raportu, moduły Project Memory, modele AI, oceny per etap, korekty i testy historycznych problemów, SQL portfeli/kredytów/projektów.
- WDROŻONE W KODZIE v5.26.28: transport sędziego Mistral dla etapów wczesnych i późnych oraz lokalny circuit breaker, JSON Schema, logi tokenów Mistral.
- NIEZWERYFIKOWANE NA PRODUKCJI: skuteczność Mistral jako sędziego, pełna poprawność dużych projektów EN i wszystkich branż, koszty kompletnego raportu, stabilność na Render.
- PLANOWANE: końcowy globalny audyt całego dokumentu PDF z mapą źródeł, 3 poprawki jakościowe, bezpieczne naprawy krytyczne, trwałe zadania/wznawianie, 1 immutable final PDF w Supabase Storage, usuwanie wersji roboczych, niezawodne powiadomienia i budżetowanie kosztów.

## Strategia i rynek
Główny rynek planowany to anglojęzyczny, z równoległym polskim interfejsem. Początkowa grupa: początkujący twórcy i założyciele marek, docelowo każda osoba z pomysłem biznesowym. Budżet marketingowy na start historycznie około 300 PLN. Ambicje sprzedażowe 1000+ kupujących to cele, nie prognozy. Model rozliczania przez kredyty na rozpoczęcie projektu. Koszty wczesnych raportów szacowano na 2–4 PLN, ale wyniki późniejszych testów wykazały niepewność tego założenia; nie przyjmować go do pricingu bez pomiarów.

## Zasady rozwoju
Nie rozszerzać funkcji w okresie stabilizacji bez audytu regresji; nie udawać wdrożenia z samej obecności kodu lub syntetycznych testów. Każde wydanie dostarcza pełną paczkę GitHub, PATCH i odrębny ZIP pełnej dokumentacji. Brak plików .md/.txt w operacyjnej paczce kodu.
