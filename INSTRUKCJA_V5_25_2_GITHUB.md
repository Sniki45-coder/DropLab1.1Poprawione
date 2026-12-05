# Aktualizacja DROP LAB v5.25.2 — naprawa otwierania projektów

1. Jeśli GitHub zawiera **v5.25.1 Brighton Hotfix**, rozpakuj mały ZIP i wgraj zawarte pliki **do katalogu głównego repozytorium**, zachowując istniejące pliki projektu.
2. Zatwierdź commit w GitHub. Na Render wykonaj **Manual Deploy → Deploy latest commit** (albo poczekaj na automatyczny deploy przy nowym commicie). Nie trzeba modyfikować Supabase ani zmiennych środowiskowych.
3. Jeżeli Render korzysta z konfiguracji Blueprint, `render.yaml` uruchomi przy buildzie test zależności modułów. Jeżeli ma własną komendę build, test można uruchomić lokalnie: `node TESTY_BROWSER_MODULES.mjs`.
4. Po deployu sprawdź, czy trzy adresy odpowiadają skryptem JavaScript, a nie tekstem JSON `Nie znaleziono`:
   - `https://drop-lab-test-z5y4.onrender.com/cloud_bridge.mjs`
   - `https://drop-lab-test-z5y4.onrender.com/currency_policy.mjs`
   - `https://drop-lab-test-z5y4.onrender.com/budget_policy.mjs`
   - `https://drop-lab-test-z5y4.onrender.com/report_reliability.mjs`
5. Odśwież kreator z użyciem Ctrl+Shift+R, a następnie otwórz istniejący projekt z zakładki Moje projekty.

Jeśli Twój kod na GitHub jest **nowszy niż v5.25.1**, nie nadpisuj go pełnym ZIP-em. Przenieś trzy nowe ścieżki z allowlisty `server.mjs` i dodaj test, albo wykonaj merge.

**Ograniczenie:** z tej sesji nie można było pobrać odpowiedzi HTTP bezpośrednio z działającej domeny Render. Wdrożenie i test live pozostają po stronie repozytorium/hostingu.
