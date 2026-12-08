> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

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

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# DROP LAB — handover po v5.26.30

## Aktualny stan
Baza kodu `v5.26.30` dostarczona jako kompletny ZIP, patch i dokumentacja. Wersja zbudowana na v5.26.29. Wersja v28 zamienia aktywnego Groq na Mistral (wymaga `MISTRAL_API_KEY` na Render); v29 dodaje Supabase RPC `dl_ai_job_*`, persistent lease/cache i anti-loop; v30 buduje pochodzenie informacji i graf zależności, nie wymaga nowej migracji. Użytkownik potwierdził obecność tabeli i 4 RPC po ręcznej migracji 003, ale nie ma potwierdzenia testu produkcyjnego całego mechanizmu.

## Główna zasada architektury
Klient odpowiada raz; potwierdzone dane nie mogą być po cichu zastępowane rekomendacjami AI. Producenci tworzą propozycje, niezależny sędzia je ocenia. Docelowy Final PDF Judge ma porównać cały projekt + roboczy PDF, wykryć błędy, zlecić precyzyjne poprawki i aktualizować zależne etapy. Błędy krytyczne poza limitem jakościowym, ale anti-loop musi zatrzymywać bezowocne powtórzenia. Osobna pula dokładnie 3 żądań jakościowych na projekt. Jeden zatwierdzony PDF zostaje niezmienny, robocze pliki mają być usuwane.

## Implementacja v30
Nowy `provenance_map.mjs` eksportuje `PROVENANCE_STAGES`, `dependentStageNumbers`, `provenanceFingerprint`, `buildProjectProvenance`, `provenanceContext`, `pdfProvenanceIndex`. `project_memory.mjs` wylicza `projectProvenance` po każdej zmianie (bez zaufania do klienta); `withProjectMemory` dostarcza bounded `__dlProvenance` do produkcji etapów; `report_print.mjs` dodaje niewidoczne atrybuty źródeł do HTML rozdziałów. `server.mjs` udostępnia nowy moduł ESM przeglądarce. Nie dodano API uzupełniającego dane i brak automatycznego naprawiania zależności — to jest zakres v32.

## Następne kroki
v5.26.31: implementować Final PDF Judge, korzystając z `projectProvenance` i realnych danych oraz roboczego PDF, nie tylko fragmentów streszczenia. Ostrożnie z kosztami pełnego PDF i zaufaniem do werdyktów. v5.26.32: targeted repair i przepięcie wszystkich zależności, korekty jakościowe; v5.26.33: trwały końcowy PDF, cleanup i E2E.

## Weryfikacja
`npm run test:current`, `node TESTY_IMPORT_CLOSURE.mjs`, `node TESTY_BROWSER_MODULES.mjs`, `node TESTY_PROVENANCE_30.mjs`; test syntetycznego PDF `DROP_LAB_PDF_BROWSER=/usr/bin/chromium node TESTY_MADISON_PDF_11.mjs --pdf`. Wygenerowane paczki w /mnt/data; żadnych sekretów w ZIP. Nie twierdzić, że stan Render jest zweryfikowany.

## Wdrożenie
Użytkownik wykonywał migrację v29 ręcznie: tabela `dl_ai_jobs` i RPC pokazywały się w weryfikacji Supabase. Nie wykonywać migracji 003 ponownie bez potrzeby. v30 = tylko nowy kod w istniejącym repo GitHub/Render, zachować te same sekrety i usługę. Jeśli v29 nie działa na Render, v30 nie naprawi braku migracji ani klucza Mistral.

## Dokumentacja
Każde przyszłe wydanie ma trzy osobne ZIP: pełny kod GitHub, patch, pełna dokumentacja. Dokumentacja zawiera wdrożone, zaplanowane i niezweryfikowane funkcje oddzielnie. Nie umieszczać plików MD/TXT w produkcyjnej paczce.


## Stan do następnej aktualizacji
Baza następnego wydania: pełny ZIP v5.26.32, 106 plików. SQL 005 obowiązkowy. v33 nie może ukryć otwartych braków v32: przepięcia liczb/finansów, automatycznej naprawy wstępnych blokad i pełnej kaskady. Dokładna specyfikacja i granice w 21_TARGETED_REPAIR_AND_QUALITY.md.
