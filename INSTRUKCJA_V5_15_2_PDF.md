# DROP LAB v5.15.2 — automatyczne pobieranie PDF na Render

## Co naprawia

W wersji 5.15.1 przycisk „Pobierz PDF” na Renderze zwracał HTTP 503 z powodu `DROP_LAB_DIRECT_PDF=0`. Ponadto standardowy runtime Node na Render nie musi zawierać Chrome/Chromium.

Wersja 5.15.2:
- ustawia w render.yaml `DROP_LAB_DIRECT_PDF=1`,
- instaluje **Chrome Headless Shell** podczas etapu build (oficjalnym narzędziem `@puppeteer/browsers`),
- wykrywa zainstalowaną przeglądarkę w folderze `browser_cache` zlokalizowanym w projekcie,
- pozostawia ręczny „Podgląd A4 / drukowanie” jako awaryjny sposób eksportu.

## Wdrożenie

1. Zrób kopię repozytorium i aktualnego działającego wdrożenia.
2. Wgraj pełną paczkę do **głównego katalogu repozytorium** (albo tylko pliki z paczki poprawkowej, jeśli masz 5.15.1).
3. W Renderze w Web Service otwórz **Settings > Build & Deploy**. Jeśli Build Command jest ustawiony ręcznie i nie jest zarządzany przez Blueprint, ustaw dokładnie:
   `node --version && npx --yes @puppeteer/browsers@2.10.4 install chrome-headless-shell@stable --path ./browser_cache`
4. W **Environment** sprawdź, czy `DROP_LAB_DIRECT_PDF` ma wartość `1`. Render może zachować poprzednią wartość, jeśli była ustawiona ręcznie.
5. Uruchom **Clear build cache & deploy**. W logach build sprawdź, czy przeglądarka została pobrana.
6. Po wdrożeniu zaloguj się i spróbuj pobrać **ukończony projekt**. Najpierw przetestuj na 1 projekcie; duże pliki mogą obciążać usługę na planie Free.

Nie musisz zmieniać ustawień Supabase, skryptów SQL ani danych istniejących projektów.

## Gdy coś nie działa

- `ERR_MODULE_NOT_FOUND`: aktualizacja repozytorium niekompletna.
- `Bezpośredni eksport PDF jest wyłączony`: w Render nadal `DROP_LAB_DIRECT_PDF=0` albo stara wersja aplikacji działa po nieudanym deployu.
- `Nie znaleziono przeglądarki do eksportu PDF`: instalacja przeglądarki nie wykonała się, przeglądarka nie trafiła do obrazu lub jest niewłaściwy Build Command.
- `Przeglądarka nie uruchomiła silnika...`: brak zależności systemowych albo za mało zasobów. Zachowaj podgląd A4 jako obejście, prześlij logi; może być potrzebny płatny plan lub osobna usługa PDF.
- HTTP 409: końcowy walidator wykrył błędy w projekcie, co jest innym problemem niż PDF.

**Ograniczenie:** poprawka przywraca możliwość pobrania PDF z serwera, ale nie realizuje jeszcze trwałej archiwizacji „jeden projekt = jeden niezmienny PDF” w Supabase Storage. Jest to oddzielna funkcja przed publiczną sprzedażą.

**Uwaga dotycząca środowiska:** skrypt instalacji wymaga internetu podczas build na Renderze i miejsca na binaria. Nie testowano zdalnego deploymentu na Twoim koncie.
