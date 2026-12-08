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

> **v5.26.36 (2026-12-08):** naprawiono translację ścieżek pakietu marketingowego, testy celowane PASS; live niepotwierdzone. Szczegóły: `26_MARKETING_PACKET_PATHS.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

# DROP LAB v5.26.31 — Final PDF Judge [PRZYGOTOWANE]

Baza: pełne v5.26.30. Dodano `final_pdf_judge.mjs`, `TESTY_FINAL_PDF_JUDGE_31.mjs`, `supabase/004_final_pdf_judge.sql`. Zmieniono `server.mjs`, `ai_loop_guard.mjs`, `index.html`, `render.yaml`, `package.json`, `deploy_manifest.json`.

- Płatny PDF korzysta z kanonicznego snapshotu, nie z payloadu klienta.
- Bramka deterministyczna i rzeczywisty odczyt stron przed globalnym sędzią.
- Utrwalony werdykt związany z rewizją i hashem pakietu, bez powtarzania identycznego wywołania.
- Blokada wydania przy braku pozytywnej oceny, brak zmiany kredytów.
- Lokalny `test:current` i test renderu/ekstrakcji 15 stron przeszły. Migracja 004, Poppler i live test wymagane na hostingu.
- Brak automatycznej naprawy, trwałego binarnego PDF i pełnego E2E z prawdziwymi dostawcami. Szczegóły: dokument 20.

---

# DROP LAB v5.26.30 — Source Provenance & Dependency Mapping [PRZYGOTOWANE]

Baza: pełna paczka v5.26.29. Bez nowej migracji SQL. Pliki dodane: `provenance_map.mjs`, `TESTY_PROVENANCE_30.mjs`. Zmienione: `project_memory.mjs`, `report_print.mjs`, `server.mjs`, `render.yaml`, `package.json`, `deploy_manifest.json`.

- Odtwarzana po stronie serwera mapa pól, klas źródeł i hashy, powiązana z numerami etapów i rozdziałów PDF.
- Zależności etapów 1–11, rejestrowanie utrzymujących się po zmianie źródła `pendingImpacts` oraz ich usuwanie po faktycznej zmianie etapu docelowego.
- Nie można narzucić fałszywego `projectProvenance` z payloadu przeglądarki.
- Zwarty kontekst pochodzenia dla modeli, bez kopiowania całego tekstu źródeł.
- Niewidoczne atrybuty HTML rozdziałów raportu, bez znaków technicznych w tekście klienta.
- Test legacy snapshotów, zmian Stage 04 → 07/11, autokasowania recheck po aktualizacji zależności, 11 rozdziałów i renderowania PDF.
- Wszystkie wcześniejsze testy `npm run test:current` przechodzą lokalnie; syntetyczny PDF Chromium wyrenderowany. Brak testu produkcyjnego Mistral, rzeczywistego zapisu Supabase v30 i live Render.

**Czego ta wersja NIE robi:** nie zmienia automatycznie ceny/długości usługi w finansach, nie uruchamia poprawki etapu, nie blokuje PDF tylko dlatego, że istnieją `pendingImpacts`, nie uruchamia Final PDF Judge, nie ogranicza tokenów przez dodatkowe wywołania.

---

# v5.26.29 — Persistent Anti-Loop Protection [PRZYGOTOWANE]

**Baza:** pełna paczka v5.26.28. **Zmienione/nowsze:** `server.mjs`, `platform_api.mjs`, `supervision_engine.mjs`, `comparative_ai.mjs`, `render.yaml`, `package.json`, `deploy_manifest.json`, `TESTY_JUDGE_02.mjs`, `TESTY_PREJUDGE_ALL_STAGES.mjs`, `TESTY_FINANCE_CONTRACT_LOCK.mjs`; dodane `ai_loop_guard.mjs`, `supabase/003_ai_job_lease.sql`, `TESTY_AI_LOOP_GUARD_29.mjs`, `TESTY_AI_LOOP_HTTP_29.mjs`.

- Atomiczny lease na projekt+route, z tokenem i odnowieniem; stale worker nie może potwierdzić sukcesu.
- Zapisanie odpowiedzi JSON jako cache i jej ponowne wykorzystanie po zgubionej odpowiedzi HTTP (do 1,5 MB), bez ponownego użycia modeli.
- Powtarzany identyczny błąd: cooldown 5/25 s; po trzecim powtórzeniu `diagnostics`; brak wywołań do momentu zmiany wejścia albo jawnego resetu admina.
- Wykrywanie identycznego wyniku po korekcie w obu ścieżkach sędziego.
- Limit pojedynczej drogi 60 rezerwacji AI i 12 minut; licznik globalny 90 działa tylko w lokalnym trybie legacy, nie ma być pauzą między opłaconymi klientami.
- Lista diagnostyczna i reset ręczny tylko przez admina; nie ma jeszcze automatycznej kolejki ani powiadomień.

**Testy:** wszystkie historyczne `test:current` przeszły; ESM import closure i browser modules również. Syntetyczny PDF został wyrenderowany w Chromium. Testy Supabase używały symulowanego API — nie sprawdzono prawdziwej migracji, limitów Mistral ani Render. Brak plików `.env` w paczkach.

---

# Changelog i dziedziczenie wersji

## v5.26.28 — Mistral Judge Foundation [PRZYGOTOWANE W TYM WYDANIU]
Zmienione/nowsze moduły: `mistral_judge.mjs` (nowy), `judge_router.mjs` (nowy), `TESTY_MISTRAL_JUDGE_28.mjs` (nowy), `server.mjs`, `comparative_ai.mjs`, `report_print.mjs`, `index.html`, `render.yaml`, `package.json`, `deploy_manifest.json`.

Szczegóły: obecne dwie ścieżki Judge Engine wykorzystują wspólny transport Mistral. Schema JSON z walidacją werdyktu. Brak akceptacji po nieprawidłowym werdykcie. Bounded 429/503, circuit breaker, zapisywanie bezsekretowych statystyk tokenów. Domyślna blokada kosztownego Gemini fallbacku (`0`), w razie potrzeby ręcznie `1`. Status i UI rozpoznają Mistral. Render nie uruchamia publicznego serwera z niegotowym sędzią. Dodany test offline Mistral i powiązanie z preflightem Render.

Ograniczenia: brak sprawdzonych wywołań live Mistral; nie zmieniono projektu SQL, kolejki projektów ani obecnego mechanizmu per-stage judge. Groq transport pozostał jako legacy/test historyczny, ale nie jest aktywnym dostawcą sędziego.

## Wybrane starsze wydania — informacje skrótowe
- v5.26.4–4a: niezależny sędzia i pętla korekt.
- v5.26.5: korekty jakości i finansów w testach Judge 01.
- v5.26.6: naprawy tekstów marketingowych (Minneapolis).
- v5.26.7: supervision etapów 1–11.
- v5.26.8–9: dzielenie dużych audytów marketingowych i korekty partiami, HTTP 413.
- v5.26.10–10a: HTTP 429, importy/brakujące pliki.
- v5.26.11–12: poprawki wejściowego JSON i kontrole przed sędzią.
- v5.26.13–18: pre-judge all stages, liczby i rezerwa, kontrakt usług, parser czasu, limity przepustowości.
- v5.26.19–22: rezerwa, niedobór, waluty Madison, błąd `amount`.
- v5.26.23: błąd eksportu PDF.
- v5.26.24: elementy EN UI/PDF.
- v5.26.25–25c: Burlington Judge JSON recovery i integrity build/manifest.
- v5.26.26: Burlington PDF/log audits, nazwy usług, offer dependencies i metadane.
- v5.26.27: Spokane regression, pojedyncza usługa, czas napraw i administracji, przeliczanie scenariuszy.

Historia służy wyjaśnieniu pochodzenia modułów, NIE jest dowodem, że wszystkie funkcje bezbłędnie działają w produkcji.


## v5.26.32 — 2026-12-07
- Nowy `targeted_repair.mjs`: ścisłe istniejące ścieżki, przed/po, chronione pola, ograniczenie rund i fingerprintów, ponowny audyt.
- Integracja w płatnym eksporcie; poprawki opcjonalne po akceptacji.
- SQL 005: zapis snapshotu z CAS i lease, trwały licznik zapytań jakościowych (0–3).
- Pełna regresja lokalna, preflight i rzeczywisty render. Bez testu live.

## v5.26.33 — 2026-12-07
- SQL 006: prywatny rekord bytea i SHA-256, atomowy commit snapshotu/PDF/werdyktu pod lease i CAS revision; blokada edycji wydanego projektu.
- Ponowny eksport zwraca zapisane bajty bez renderowania i AI.
- Idempotencja tworzenia projektu i obciążenia kredytu per requestId; język zapisany w tej samej transakcji.
- Final review: maksymalnie sześć przejęć jednej wersji/fingerprintu przed diagnostyką, niezależnie od zmieniających się błędów; zachowana pula jakości 3.
- TTL linków i okresowe sprzątanie wygasłych ticketów; istniejące finally sprzątają pliki renderowania i odczytu.
- Dwa nowe testy HTTP (w tym rzeczywisty render i symulowana utrata ACK po zapisie).
- Nadal brak migracji wykonanej na rzeczywistym Supabase i testów live.


# Migration 006 — incident and rebuilt script (2026-12-07)

Production migration not confirmed. Dashboard attempts returned unterminated dollar-quoted string, unterminated string literal, an error at anon, and rejection of CREATE FUNCTION. The actual original SQL was inspected from the release ZIP; the first error message showed a truncated function, but the cause of the later parser errors is not proven. Supabase supports CREATE FUNCTION; do not remove functions or privilege checks to satisfy a secondary parser.

Replacement: 006_immutable_pdf_REBUILT.sql. Apply after 001–005 in a single transaction using the standard PostgreSQL client psql if the Dashboard parser rejects it. It recreates the five RPC/trigger functions with the same signatures, two RLS-protected tables, explicit privileges, named dollar quoting, explicit PL/pgSQL END semicolons, null-input guards and local lock/statement timeouts. No user/project rows are deleted. The existing immutability trigger is replaced atomically. Do not execute older split/parser-safe versions in addition.

Verification: 006_VERIFY.sql is read-only and checks existence, grants, RLS, trigger and final-audit budget marker. It does not test functional concurrency, PDF integrity or billing. Static checks: compared original migration to shipped ZIP, verified five signatures and balanced function body delimiters; no local PostgreSQL executable or package download access was available, so SQL execution remains UNVERIFIED. Do not deploy v5.26.33 until the migration and verification succeed. Then run live end-to-end report and credit tests. Use backup before applying. Do not share database password.
