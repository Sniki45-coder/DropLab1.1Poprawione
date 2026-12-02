# DROP LAB v5.24 — International UI + English report template (beta)

## Zakres zmian

- Rozszerzenie warstwy tekstowej kreatora na język angielski: etapy 02–11, nagłówki, instrukcje i główne przyciski (`studio_i18n.js`).
- Język kreatora wynika z języka **zapisanej instancji projektu**, a nie z przełącznika na stronie głównej.
- Angielski szablon PDF obejmuje m.in. okładkę, spis treści, stronę podsumowania, widoczne etykiety, karty finansowe, diagram, podpisy i aneks (`report_i18n.mjs`, `report_print.mjs`).
- Oryginalne odpowiedzi klienta, dane modelu i liczby **nie są tłumaczone ani przeliczane** przez warstwę lokalizacyjną.
- Dla raportów EN pozostawiono jawne ostrzeżenie o walucie i braku automatycznej regionalizacji kosztów, podatków i prawa.
- Naprawiono wielokrotne podpinanie skryptu tłumaczeń w `index.html` (wcześniej 3 razy, teraz 1 raz).
- Statyczne zasoby językowe dostępne przez serwer z prawidłowym Content-Type.
- Dodano testy regresji PL/EN oraz test pojedynczego podpięcia skryptu tłumaczenia.

## Co pozostało do zrobienia

- Projekt EN to **beta**: pojedyncze komunikaty awaryjne, szczegółowe formularze i treść wewnętrznych modułów mogą nadal zawierać polskie frazy.
- Jeśli projekt zawiera odpowiedzi użytkownika lub historycznie wygenerowane sekcje po polsku, PDF zachowuje ich język. To celowe; nie ma automatycznego tłumaczenia już zapisanych danych.
- Rozdzielenie **języka raportu** od **kraju działalności i waluty** pozostaje konieczne przed globalną sprzedażą. Nie dodano przelicznika PLN → USD ani lokalnych modeli podatkowych.
- Testy produkcyjnych wywołań AI w USA, eksportu na Renderze i porównania raportów PL/EN na identycznych danych nadal wymagają osobnego sprawdzenia.
- B004 z poprzedniej wersji v5.23 pozostaje obowiązkowym pytaniem; w tej aktualizacji nie zmieniono reguł finansowych.

## Testy lokalne

- `npm run test:international` — PASS
- `npm run test:core` — 32 PASS
- `npm run test:quality` — 12 PASS
- `node TESTY_PDF_PAGINACJI.mjs` — PASS
- `node TESTY_V521_UX.mjs` — PASS
- `node TESTY_ADMIN_CREDITS_V5151.mjs` — PASS
- `node TESTY_PLATFORM.mjs` — PASS
- Test bezpośredniego eksportu angielskiego PDF (A4, 27 stron) — PASS, przegląd wizualny wybranych stron

Nie weryfikowano aktualnego wdrożenia na Renderze.
