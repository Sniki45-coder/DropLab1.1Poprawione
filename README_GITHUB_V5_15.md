# DROP LAB v5.15 — pełna paczka GitHub / Render

Ta paczka zawiera PEŁNY projekt (nie tylko różnicę między wersjami). Pliki w ZIP są przygotowane do umieszczenia bez dodatkowego podfolderu w głównym katalogu repozytorium GitHub.

## Najważniejsze

- `server.mjs` — punkt startowy aplikacji
- `index.html`, `portal.html`, `portal.mjs`, `platform.css`, `assets/` — interfejs
- `*_ai.mjs`, `integrity_engine.mjs`, `final_quality.mjs` — silniki analityczne i walidacja
- `report_print.mjs`, `report_pdf.mjs`, `pdf_toc.mjs` — raport PDF
- `package.json` — Node.js >=22, skrypt `npm start`
- `render.yaml` — konfiguracja Render
- `supabase/` — skrypty SQL; NIE uruchamiaj ponownie na produkcyjnej bazie bez sprawdzenia migracji
- `TESTY_*.mjs` — testy (test końcowy: `npm run test:final`)

## Wgrywanie gdy repozytorium zawiera stare wersje

**Ważne:** samo rozpakowanie i wrzucenie plików przez `Add file -> Upload files` NIE usuwa przestarzałych plików. Aby mieć czystą wersję, najlepiej wykonać poniższą procedurę z lokalnym klonem repozytorium:

1. Zapisz kopię repozytorium lub utwórz nową gałąź bezpieczeństwa.
2. Sklonuj istniejące repozytorium na komputer (`git clone ...`).
3. Usuń z katalogu roboczego wszystkie stare pliki **oprócz `.git/`**; zachowaj ewentualne własne pliki, których nie chcesz utracić.
4. Skopiuj **zawartość** tego ZIP bezpośrednio do katalogu repozytorium (nie umieszczaj jej w nowym podfolderze).
5. W katalogu repozytorium wykonaj:

   ```bash
   git add -A
   git commit -m "Deploy DROP LAB v5.15 - full sync"
   git push
   ```

6. Sprawdź log deployu w Render i endpoint `https://TWOJA-DOMENA/health` (oczekiwany JSON `{"ok":true}`).

Alternatywa: utwórz nowe, puste repozytorium i wgraj do niego wszystkie pliki z ZIP, a następnie przepnij Render na nowe repozytorium. **Nie usuwaj istniejącego repozytorium ani usługi Render bez kopii konfiguracji i sprawdzenia powiązań**.

### Windows bez terminala

W GitHub Desktop: `Repository -> Show in Explorer`, zrób kopię katalogu, usuń przestarzałe pliki poza `.git`, skopiuj pliki z ZIP, wróć do GitHub Desktop i wykonaj Commit oraz Push. GitHub Desktop pokaże także usunięte pliki.

## Sekrety i baza danych

- Nie kopiuj `.env`, kluczy API ani sekretów Supabase do repozytorium.
- Na istniejącym Render zachowaj wartości `Environment`, w tym `GEMINI_API_KEY`, `TAVILY_API_KEY`, `SUPABASE_*`, itp.
- Plik `render.yaml` zawiera definicję konfiguracji, ale aktualizacja kodu w istniejącej usłudze nie musi automatycznie nadpisać jej zmiennych. Sprawdź zakładkę `Environment`.
- Nie usuwaj istniejącej bazy danych, użytkowników ani Storage przy aktualizacji kodu.
- `DROP_LAB_DIRECT_PDF=0` w domyślnym `render.yaml`. Eksport serwerowy wymaga osobnego sprawdzenia środowiska Chromium.

## Kontrola przed publikacją

```bash
node --version
npm run test:final
npm start
```

Wymagany Node.js >=22. Lokalny test startu można przeprowadzić bez kluczy w trybie demo. Rzeczywiste integracje AI, Supabase i płatności wymagają odpowiednich ustawień środowiskowych i osobnego testu na Render.

## Status

Paczka bazuje na istniejącej wersji v5.15. Nie jest to nowa funkcjonalnie wersja produktu. Testy automatyczne oraz lokalny test `/health` przeszły; zgodność z bieżącym stanem Twojego repozytorium i działanie integracji na Render nie zostały bezpośrednio sprawdzone.
