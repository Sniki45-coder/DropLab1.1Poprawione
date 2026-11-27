# DROP LAB v5.9 — wiarygodność AI (etapy 02, 09–11)

## Instalacja (zalecana poprawka)
1. Zatrzymaj uruchomiony serwer (Ctrl+C).
2. Zrób kopię obecnego folderu projektu. Nie usuwaj `.env`, zapisanych projektów ani danych przeglądarki.
3. Rozpakuj `DROP_LAB_V5_9_TYLKO_SILNIKI.zip` i podmień w głównym folderze DROP LAB: `comparative_ai.mjs`, `market_ai.mjs` i `tavily_search.mjs`.
4. Zapisz pliki i uruchom ponownie `node server.mjs`.
5. W razie potrzeby uruchom: `node TESTY_V59_WIARYGODNOSC.mjs`.

Nie trzeba modyfikować `.env`, Supabase, systemu kredytów ani widoków strony.

## Co się zmieniło
- Etap 09 (Reality Check) NIE otrzymuje przyszłych, także historycznie zapisanych, propozycji etapu 10. Kontekst jest ograniczany na backendzie, niezależnie od wersji przeglądarki. Etap 10 dostaje bieżące dane i Reality Check, ale nie własny stary raport. Etap 11 otrzymuje oba zakończone poprzednie etapy.
- Przy audycie istniejących cen walidator wykrywa tezę o sprzeczności z niepotwierdzoną ceną alternatywną, np. 149 zł vs 349 zł w sytuacji, gdy tylko 149 zł to aktualna cena. Nie odrzuca rozbieżności, jeśli istniejąca cena 349 zł została rzeczywiście podana w danych wejściowych.
- Instrukcje etapów 09, 10 i 11 wyraźnie oddzielają potwierdzony stan, ryzyko, szacunek i propozycję zmiany; propozycja podniesienia ceny nie jest automatycznie nową zatwierdzoną ceną.
- Etap 02 kieruje dwa dotychczasowe zapytania Tavily ku bezpośrednim konkurentom, ich cennikom, funkcjonalności i sygnałom popytu. Nie zwiększono liczby zapytań.
- Model w etapie 02 otrzymuje cel każdego wyniku wyszukiwania. Ceny konkurentów i wskaźniki procentowe bez potwierdzenia w pobranych fragmentach nie są przedstawiane jako fakty. Brak danych nie jest zastępowany wymyślonym podmiotem.

## Bez zmian
- 11 etapów, wygląd aplikacji i raportu PDF, zakres pól JSON, liczba zapytań Tavily (maks. 2 na analizę), system kont, kredytów, usuwanie projektów, pobieranie PDF i synchronizacja Supabase.
- Zapisane wyniki i dokumenty nie są modyfikowane automatycznie. Poprawki dotyczą *kolejnych generowanych analiz*. Nie uruchamiaj ponownie już opłaconych etapów tylko po to, aby przetestować tę aktualizację.

## Weryfikacja
Testy wykonane bez płatnych zapytań do Gemini, OpenRouter ani Tavily. Wyniki na realnych źródłach i różnych rodzajach działalności wymagają dodatkowej kontroli. Samo wystąpienie numeru ceny w źródle nie gwarantuje prawidłowej interpretacji porównania — ten silnik nadal potrzebuje oceny na rzeczywistych raportach.
