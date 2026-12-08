> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.39 (2026-12-08):** usunięto pozostały ścieżkowy mechanizm korekt producenta finansów; jedna ograniczona korekta pełnego draftu, zachowana normalizacja i niezależna ocena. Poprawiono jedną zatwierdzoną usługę i odtworzenie danych do ponownej oceny. 39/39 skryptów lokalnych PASS, live niepotwierdzone. Bez migracji i zmian konfiguracji. Szczegóły: `29_FINANCE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.38 (2026-12-08):** wspólne ponawianie Autopilota 06–11 respektuje `retryAfterSeconds` i `Retry-After`, bez zmiany sędziego, SQL, kredytów ani finalnego PDF. 38/38 skryptów lokalnych PASS (mock AI/DB); nie potwierdzono poprawki live ani pierwotnej przyczyny 502 Eugene. Szczegóły: `28_AUTOPILOT_RETRY.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# Praktyczne bezpieczeństwo kosztów — zmiany v5.26.29

> **Stan aktualizacji v5.26.30 (2026-12-07):** Dodano odtwarzaną z zapisanego projektu mapę pochodzenia `projectProvenance`, graf zależności, identyfikatory źródeł etapów dla rozdziałów PDF i test regresyjny. To metadane do przyszłego Final Judge, **nie** wdrożony końcowy sędzia, nie automatyczna naprawa i nie gwarancja bezbłędnych nowych wyników. v5.26.29 nadal wymaga uprzednio uruchomionej migracji 003. W v5.26.30 nie ma nowej migracji SQL. Testy lokalne ≠ weryfikacja Render/Mistral/Supabase.


**Wdrożone w kodzie:** per-żądanie limit 60 rezerwacji i 12 minut, trwały lease z heartbeat i fencing, cooldown po nieskutecznych próbach, `diagnostics` po trzecim podobnym błędzie, identyczna poprawka rozpoznawana po hash'u, zapis odpowiedzi przed wysłaniem HTTP sukcesu. Globalny licznik 90 pozostał tylko do lokalnego legacy. Te limity zatrzymują pojedynczy marnotrawny proces, a nie odbierają klientowi prawa do naprawy. Nie są jednak gwarancją bezawaryjnego ukończenia raportu.

**Nie wdrożono jeszcze:** budżetów kosztowych i dokładnych tokenów *per projekt*, rozproszonego breaker dla kilku instancji, bezobsługowego wznowienia w kolejce, automatycznej zmiany strategii po `diagnostics`, push do administratora oraz ochrony płatności przed podwójnym utworzeniem nowego projektu po błędzie sieci. Supabase przechowuje pełny wynik jako JSONB do ewentualnego ponownego odczytu; należy ustalić politykę retencji i sprzątanie dopiero gdy nowy snapshot na pewno istnieje.

---

# Koszty, nieskończone pętle i ochrona płatnych projektów

## Rzeczywisty problem
Wykres Gemini z 7.12.2026 wskazywał w wybranym zakresie ok. 2,82 mln tokenów wejściowych, ok. 1,23 mln wyjściowych i 521 żądań; dane dotyczą określonej strefy czasowej i nie muszą odpowiadać literalnie polskiej dobie. Historia testów obejmuje wiele restartów i ponownych generowań, więc nie da się z tego wiarygodnie wyliczyć kosztu typowego projektu. Brak pełnego, uporządkowanego kosztorysu per projekt.

## Założenie ekonomiczne
Klient kupuje rezultat: biznesplan, nie określoną liczbę wywołań. Koszt ostrzegawczy projektu ma generować alert, nie usuwać postępu. Ryzyko kosztów trzeba ograniczać przez eliminację nieskutecznych powtórzeń i przyjmowanie nowych zleceń według realnej dostępnej mocy finansowej. Nie można gwarantować wykonania bez względu na awarię usług zewnętrznych; przy trwałym problemie potrzebna jest diagnoza i ewentualny zwrot kredytu/opłaty.

## Plan `Anti-Loop Protection` P0
- `jobId`, `stageId`, `attemptId`, `provider`, `model`, `inputHash`, `outputHash`, `errorFingerprint`, `dependencyVersion`, timestamps.
- Idempotency key dla rozliczeń i przetwarzania; row lock/lease+TTL albo kolejka zapewniająca pojedynczy aktywny worker na projekt i etap.
- Maksymalna liczba **identycznych nieskutecznych prób**; timeout i maksymalny koszt/tokens jednej gałęzi (nie globalnego zobowiązania wobec klienta).
- Po braku postępu: zmienić dostawcę/metodę/korektę; po dalszym braku postępu: `requires_diagnostics`, powiadomienie administratora, zachować projekt bez wystawiania złego PDF.
- Backoff dla 429/503 i circuit breaker rozproszony; nigdy nie powtarzać natychmiast permanentnych 401/402/403/daily quota.
- Oddzielna pula dokładnie 3 interwencji jakościowych; krytyczne naprawy nie mogą jej zużywać, a jakościowe nie mogą nadpisywać potwierdzonych faktów.
- Zapisywać koszty i przyczyny retry; historyczne prognozy i snapshoty nie mogą zastępować nowych bez porównania wersji.

## Stan 28 vs 29
v5.26.28 udostępnia tylko ograniczenia transportowe Mistral i lokalny breaker. Nie ma jeszcze trwałych job leases, fingerprintingu wyników między restartami ani pełnej telemetryki Gemini/OpenRouter. Dopiero v5.26.29 stanowi implementację pełnych zasad.


## v5.26.32
Dwie krytyczne rundy na ścieżkę, powtarzający się problem lub stan zatrzymuje naprawę; nie jest to globalny limit należnych napraw. Do trzech trwałych rezerwacji jakościowych na projekt, każda rezerwacja zużywana przed wywołaniem sędziego, również po błędzie. Nieudana opcjonalna korekta zachowuje ostatni zaakceptowany stan. Re-review i producent dodatkowo zużywają wywołania; nie jest to limit trzech wszystkich wywołań modelu.
