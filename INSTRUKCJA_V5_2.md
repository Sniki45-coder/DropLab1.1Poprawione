# DROP LAB — poprawka generatora PDF v5.2

## Instalacja w istniejącej aplikacji (bez utraty danych)

1. Zatrzymaj serwer (`Ctrl+C`).
2. Zrób kopię bezpieczeństwa folderu projektu.
3. Skopiuj do głównego folderu DROP LAB dokładnie **3 pliki**:
   - `report_print.mjs` — poprawiony układ stron, okładka, numery spisu treści;
   - `report_pdf.mjs` — dwupasowy druk Chromium (prawdziwe numery stron);
   - `pdf_toc.mjs` — nowy moduł odczytujący z PDF położenie rozdziałów.
4. Zastąp stare `report_print.mjs` i `report_pdf.mjs`. Trzeci plik jest nowy.
5. Uruchom `node server.mjs` i pobierz PDF jeszcze raz.

Nie modyfikuj `.env`, Supabase, Stripe, kont, salda kredytów ani projektów.

## Co naprawiono
- Rozdziały nie wymuszają już niepotrzebnych pustych stron; zachowują czytelne śródtytuły.
- Skrócono niepotrzebne odstępy długich zestawień w Marketing i Business Launch.
- Karty, krótkie pola i wiersze tabel są chronione przed przecięciem; duże elementy nadal mogą być dzielone, aby nie ucinać tekstu.
- Spis treści zawiera numer fizycznej strony; obliczany z nazwanych celów odsyłaczy w PDF.
- Z okładki znika placeholder „Nie określono” przy niepodanym rynku/regionie/nazwie.
- PDF jest drukowany przez Chromium z warstwą tekstową, a nie jako zestaw obrazków.
- Subtelne zmiany kolorów znaczników rozdziałów zapewniają większą różnorodność bez zmiany identyfikacji DROP LAB.

## Testy
- `node TESTY_PDF_PAGINACJI.mjs` (opcjonalny skrypt z tej paczki; wymaga istniejącego `fixtures/demo_report.json`).
- Test bazowy: 27 stron, 12 rozdziałów, właściwe numery spisu treści, tekst selekcjonowalny.
- Test obszerny: 37 stron; bez skrajnie pustych stron lub wykraczającego poza A4 tekstu.
- Zaliczone testy bazowe programu i eksportu 8–11 etapów.

**Ograniczenia:** Nie udostępniono do analizy konkretnego pliku „DoropLab buisness plan.pdf”. Testy wykonano na niezależnych danych demonstracyjnych. Jeśli Twój raport ma elementy ponadstronicowe lub niestandardowe rozmiary obrazów, konieczna jest dodatkowa kontrola tego dokumentu.

## Priorytety jakości analiz na kolejny etap
- 02 Market Intelligence: konkretna konkurencja, daty źródeł, ceny oraz rozróżnienie danych od hipotez.
- 07 Financial Planning: pochodzenie założeń, warianty, analiza wrażliwości i kontrola obliczeń.
- 05 Brand Development: uzasadnienie pozycjonowania i mierzalne zastosowanie komunikacji.
- 01 Idea Discovery: synteza odpowiedzi w 1–2 stronach zamiast tylko transkrypcji.
- 03 Business Model: szczegóły dostarczania wartości i organizacji.
- 11 Execution Guide: właściciele zadań, konkretne zasoby, kryteria ukończenia i terminy.

Te prace wymagają zmian w generowaniu analiz AI — nie są częścią tej poprawki układu PDF.
