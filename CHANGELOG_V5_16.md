# DROP LAB v5.16.0 — nowy ekran wejściowy (tylko UI)

Wersja oparta bezpośrednio na v5.15.2, bez zmian w silnikach AI, generatorze raportów, logice kredytów, bazie Supabase i obsłudze płatności.

## Co się zmieniło

- Nowe, animowane wejście: znak marki pojawia się na środku ekranu, po czym płynnie przesuwa się do rzeczywistej pozycji logo w nagłówku; odsłania się nawigacja i strona główna.
- Na górze: Strona główna / Cennik / Twój profil / Kontakt, z aktywnym wskaźnikiem i obsługą historii przeglądarki.
- Publiczny ekran startowy z objaśnieniem, dla kogo przeznaczony jest DROP LAB: osobisty przewodnik po realizacji pomysłu na biznes, a nie formalny plan dla banku.
- Cennik przedstawiający model 1 kredyt = 1 projekt; bez wymyślania nieustalonej ceny publicznej.
- Profil prowadzący do istniejącego logowania, panelu projektów, portfela kredytów oraz narzędzi administratora.
- Kontakt z edytorem i możliwością skopiowania wiadomości; nie udaje wysyłki do niepodłączonej skrzynki.
- Animację można pominąć; automatycznie jest pomijana przy `prefers-reduced-motion` i odzyskiwaniu hasła.
- Układ mobilny i automatyczne dopasowywanie końcowej pozycji animowanego logo.
- Strony publiczne pozostają dostępne również przy chwilowo nieosiągalnej konfiguracji Supabase; konto wymaga poprawnych kluczy.

## Zmodyfikowane / dodane pliki

`portal.html`, `portal.mjs`, `landing.css` (NOWY), `server.mjs` (tylko statyczny dostęp do CSS), `package.json` (numer wersji), `TESTY_LANDING_V516.mjs`, `INSTRUKCJA_V5_16_LANDING.md` oraz ten changelog.

## Celowo nietknięte

`index.html` (studio), `platform_api.mjs`, `report_pdf.mjs`, wszystkie moduły `*_ai.mjs`, `integrity_engine.mjs`, `supabase/*`, `render.yaml`.
