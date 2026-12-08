> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.45: zob. `35_SPARSE_FINAL_REPAIR.md` — krótki schemat producenta, ograniczone ponowienie błędnego JSON, jawne podstawy porównania kapitału, testy PL/EN i ograniczenia. Brak zmian SQL.

> Aktualizacja v5.26.44: zob. `34_FINAL_FINANCE_REPAIR.md` — końcowa korekta finansów i etapów 06–11, migracja 007, wyniki testów i ograniczenia.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.42 (2026-12-08):** Eugene ma 11/11 zapisanych etapów, końcowy PDF nadal niepotwierdzony live (503). Kompaktowy audyt, oznaczenia etapów na podstawie rzeczywistych stron PDF, maks. 22 000 bajtów pakietu, części bez pomijania treści; 42/42 lokalnych skryptów PASS, brak zmian SQL. Szczegóły: `32_COMPACT_FINAL_AUDIT.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# Granice nowego Anti-Loop vs PDF — v5.26.29

> **Stan aktualizacji v5.26.30 (2026-12-07):** Dodano odtwarzaną z zapisanego projektu mapę pochodzenia `projectProvenance`, graf zależności, identyfikatory źródeł etapów dla rozdziałów PDF i test regresyjny. To metadane do przyszłego Final Judge, **nie** wdrożony końcowy sędzia, nie automatyczna naprawa i nie gwarancja bezbłędnych nowych wyników. v5.26.29 nadal wymaga uprzednio uruchomionej migracji 003. W v5.26.30 nie ma nowej migracji SQL. Testy lokalne ≠ weryfikacja Render/Mistral/Supabase.


Wersja 29 nie dodaje jeszcze globalnego audytu renderowanego PDF, nie zmienia ścieżki bezpośredniego eksportu i nie usuwa automatycznie roboczych dokumentów. Chroni kosztowne wywołania etapów: identyczna korekta nie jest powtórnie odsyłana do sędziego, a odpowiedź, której nie udało się trwale zatwierdzić przez lease, nie jest zwracana jako sukces. Test syntetycznego PDF 11/11 przez Chromium przeszedł, lecz nie gwarantuje wydruku na danych Spokane/Burlington po wdrożeniu. Zasada jednego niezmiennego finalnego PDF pozostaje celem do v33.

---

# Walidacja, PDF, niezmienność i przyszły Final Judge

## Obecnie
- `prejudge_all_stages.mjs` i `marketing_prejudge.mjs`: walidacja przed oceną.
- `constraints_policy.mjs`, `stage_facts.mjs`, `integrity_engine.mjs`, `capacity_engine.js`, `financial_contract.js`, `financial_cost_audit.mjs`: sprawdzanie twardych ograniczeń i spójności finansów.
- `final_quality.mjs`, `burlington_audit.mjs`, `report_reliability.mjs`: końcowe kontrole części danych.
- `report_print.mjs` tworzy HTML; `report_pdf.mjs` renderuje PDF przez headless Chromium.
- `server.mjs` posiada krótkotrwałe PDF download tickets w pamięci na ok. 5 minut. W aktualnie przejrzanym kodzie nie wykryto kompletnego utrwalania finalnego binarnego PDF w Supabase Storage; wymaganie „jeden projekt = jeden niezmienny PDF” należy traktować jako PLAN, nie jako wdrożone.

## Plan v5.26.31–33
1. Budować prywatny dokument roboczy, przypisując fragmentom referencje do `stageId`, `fieldPath`, `sourceFactId`, `calculationVersion`, `researchId`.
2. Sędzia końcowy dostaje rzeczywisty render raportu + uporządkowane dane powiązane ze stronami/sekcjami. Nie ograniczać go do nieczytelnej rasteryzacji całego PDF, jeśli struktura źródłowa jest dostępna.
3. Błąd krytyczny zwraca `severity`, `stage`, `fieldPath`, `reason`, `evidence`, `proposedValue` oraz `dependentStages` (proposedValue tylko jeśli ma źródło dowodowe).
4. Model/kalkulator wykonuje ukierunkowaną korektę, reszta danych zachowana, wszystkie zależności zaktualizowane; następnie niezależna walidacja.
5. Po braku krytycznych błędów sędzia może wysłać maksymalnie 3 oddzielne zapytania jakościowe dla najsłabszych etapów. Każda poprawka podlega kontroli twardych faktów.
6. Tylko zatwierdzony dokument otrzymuje finalny niezmienny identyfikator, hash SHA-256 i trwały wpis Storage. Ponowne pobranie zwraca te same bajty.
7. Odrzucone PDF-y robocze i osierocone wersje sprzątane po sprawdzeniu statusu trwającego zadania; nie usuwać za wcześnie aktywnych artefaktów.

## Niedozwolone
- Wysłanie raportu z błędną walutą, niezgodną przepustowością lub niepotwierdzoną ofertą jako pewnikiem.
- Zmiana faktu klienta na podstawie samej rekomendacji AI.
- „Sędzia zaakceptował” jako wymówka dla niesprawdzonej arytmetyki.
- Wygenerowanie kolejnych finalnych plików pod tą samą opłaconą pozycją bez kontroli idempotencji.

## Niezmienny raport od v5.26.33
Płatny eksport najpierw sprawdza istniejący prywatny rekord PDF; waliduje bajty przez SHA-256. Brak rekordu uruchamia wcześniejszą bramkę, lease, render, audyt oraz ewentualne naprawy. Zapis końcowy jest atomowy z zaakceptowanym snapshotem i stanem audytu. Bez rekordu nie można użyć cached verdict jako podstawy do wydania nowych bajtów.
