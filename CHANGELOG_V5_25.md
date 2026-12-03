# DROP LAB v5.25 — Project Memory Engine

## Zakres

System automatycznie buduje rejestr ustaleń dla każdego projektu i przekazuje odpowiedni, ograniczony kontekst kolejnym etapom AI. Nie dodaje żadnych pytań, potwierdzeń ani ekranów dla klienta.

### Funkcje

1. `project_memory.mjs` — wspólny dla przeglądarki i serwera ekstraktor ustrukturyzowanej wiedzy ze **zapisanych** odpowiedzi i rezultatów etapów.
2. Rejestr w `snapshot.projectMemory` — ten sam projekt w istniejącej tabeli Supabase; brak migracji SQL i nowej usługi.
3. Podział źródeł na: `client_fact`, `accepted_plan`, `research_hypothesis`, `calculated_estimate`, `risk_or_missing_data`, `unapproved_option`, `proposed_action`.
4. Zapis pochodzenia ustalenia: `stage`, `key`, `source`; odcisk zmian z każdego etapu i ograniczona do 60 zdarzeń historia dodania, zmiany lub unieważnienia ustalenia (bez kopiowania wartości).
5. Jeśli zmiana odpowiedzi unieważnia późniejsze etapy (`stageReview`), pamięć **pomija** nieaktualne wyniki. Nie pokazuje modelowi przyszłych etapów podczas regeneracji starszego.
6. Generator korzysta z pamięci potwierdzonej na serwerze i otrzymuje reguły odróżniania faktów od propozycji.
7. Bezpieczna kolejność: `cloud_bridge.mjs` przed generowaniem AI kończy oczekujący zapis do Supabase. Nie uruchamia generowania ze starymi założeniami podczas niedostępności zapisu.
8. Budżet i koszty uruchomienia są porównywane wyłącznie w tej samej walucie. Finance pozostaje w PLN (bez automatycznych przewalutowań).
9. Przy pojawieniu się optymalizacji oryginalny scenariusz finansowy nie jest nadpisywany; niezweryfikowane propozycje są przekazywane jako osobny wariant do ewentualnego przeliczenia.
10. Stare projekty są zgodne wstecznie: pamięć odtwarza się z istniejącego stanu, bez ponownego generowania etapów.

## Ograniczenia

- To **deterministyczna pamięć i kontrola zależności**, nie niezależna weryfikacja faktów rynkowych. Projektowe szacunki i hipotezy nadal wymagają sprawdzenia.
- Etap 10 zwraca rekomendacje w formie opisowej, bez ustrukturyzowanych zmian wartości finansowych. Dlatego nie przeliczamy automatycznie symulacji na podstawie niejednoznacznych sugestii — zamiast tego oznaczamy wymóg przeliczenia.
- Projekt Memory nie przekształca polskich danych klienta na angielskie i nie dokonuje automatycznych przeliczeń walut.
- Nie przetestowano jeszcze pełnego 11-etapowego scenariusza z prawdziwymi dostawcami AI i bazą na Renderze; lokalne testy są syntetyczne.

## Zmodyfikowane pliki

`project_memory.mjs` (nowy), `server.mjs`, `platform_api.mjs`, `cloud_bridge.mjs`, `index.html`, `quality.mjs`, `package.json`, `TESTY_V525_PROJECT_MEMORY.mjs` (nowy) oraz niniejsze instrukcje.
