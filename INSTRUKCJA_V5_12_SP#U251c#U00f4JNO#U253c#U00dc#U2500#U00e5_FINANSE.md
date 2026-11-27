# DROP LAB v5.12 — Spójność decyzji, finanse hybrydowe i Reality Check

## Instalacja (zalecana poprawka)

1. Zatrzymaj serwer `Ctrl+C`.
2. Zrób kopię istniejącego folderu projektu i **nie usuwaj `.env` ani danych przeglądarki**.
3. Z ZIP-a z poprawką podmień w głównym folderze DROP LAB: `finance_ai.mjs`, `comparative_ai.mjs`, `integrity_engine.mjs`, `index.html`, `report_print.mjs`.
4. Zrestartuj serwer `node server.mjs`; odśwież stronę `Ctrl+F5`.
5. Nowy projekt sprawdź najpierw bez generowania wszystkich etapów. Zapisane, już ukończone analizy nie zostaną przeliczone automatycznie.

## Zmiany

- **Etap 07:** dla działalności z wieloma rzeczywistymi rodzajami sprzedaży model może zwrócić od 2 do 4 wewnętrznych strumieni `base.streams` (cena, koszt zmienny, liczba transakcji i wzrost osobno). Kalkulator miesięczny sumuje te strumienie, zamiast mieszać koszyk kawy z ceną ceramiki. Stare projekty bez `streams` pozostają obsługiwane.
- **Etap 09:** matematycznie udokumentowana dodatnia rezerwa po kosztach uruchomienia nie jest uznawana za brak finansowania. Sam brak adresu posiadanego lokalu nie stanowi sprzeczności.
- **Etap 10–11:** dotychczasowe decyzje klienta pozostają modelem bazowym. Rekomendacje optymalizacyjne są propozycjami; etap 11 nie może bez zgody wdrażać ich jako obowiązującego planu.
- **Koszty lokalu:** jeśli klient ma lokal, a nie potwierdził braku opłat, model powinien sprawdzić czynsz i koszty użytkowania.
- **PDF:** format i rozdziały bez zmian. Przy modelu wielostrumieniowym próg rentowności jest wyraźnie opisany jako orientacyjny i zależny od proporcji transakcji.

## Zakres zmian i ograniczenia

- Brak migracji Supabase, zmian `.env`, kredytów, kont i wyglądu aplikacji.
- Nie jest to osobny, ponownie przeliczony biznesplan po optymalizacji: rekomendacje nie zmieniają finansów bez decyzji klienta.
- Nadal są to szacunki AI, a nie zweryfikowane ceny ani gwarantowane zyski.
- Testy kodu wykonano lokalnie bez płatnych wywołań Gemini, OpenRouter, Groq i Tavily. Przetestuj nową analizę dla biznesu hybrydowego i oceń treść raportu.
- Mechanizmy wykrywania semantycznych sprzeczności nie są nieomylne; kontrola pozostałych branż wymaga testów.
- Przed publiczną premierą oddzielnie wdrożyć zasadę jeden projekt = jeden niezmienny końcowy PDF (nie jest to część v5.12).

## Testy

`node TESTY_V512_HYBRID_SPÓJNOSC.mjs`

Dodatkowo w pełnej wersji dostępne są wcześniejsze testy `TESTY_FINANCE.mjs`, `TESTY_V511_INTEGRITY.mjs`, `TESTY_V587_PDF_DELETE_SAVE.mjs` i pozostałe.
