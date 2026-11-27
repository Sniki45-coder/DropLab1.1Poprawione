# DROP LAB v5.15 — stabilizacja przed testami zamkniętymi

## Dodano
- `final_quality.mjs`: końcowa, deterministyczna kontrola matematyki 12 miesięcy (suma i wynik operacyjny), spójności kalendarza marketingowego i widoczności wybranych kosztów.
- Problemy `blocking` zatrzymują **serwerowe** generowanie PDF (HTTP 409) przy obiektywnej niespójności liczbowej.
- Problemy `warning` są zwracane w `/api/integrity/audit` i nie blokują PDF. Brak potwierdzenia nie jest automatycznie faktem o kliencie.
- `TESTY_V515_FINAL.mjs` i `npm run test:final`.

## Doprecyzowano
- Zasady AI dotyczące strat towarów nietrwałych, leasingu, ubezpieczenia, serwisu i warunków poprzedzających kosztowne działania.
- Zastrzeżenia finansowe na stronie PDF.
- Komunikat błędu walidacji PDF nie ogranicza się już do liczby maszyn.

## Nie dodano
- Nie ma trwałego składowania raz wygenerowanego PDF w Supabase Storage.
- Nie ma automatycznej weryfikacji ofert, płatności, pozycji konkurentów ani bezpośrednich cytatów do każdego twierdzenia.
- Kontrole w przeglądarce przy lokalnym zapisie "Drukuj do PDF" mogą różnić się od walidacji endpointu serwerowego.

## Testy regresji
Uruchomione lokalnie: `TESTY_V515_FINAL.mjs`, `TESTY_V5_14_SCALE.mjs`, `TESTY_V511_INTEGRITY.mjs`, `TESTY_FINANCE_ENGINE_V54.mjs`, `TESTY_V513_FINANCIAL_RELIABILITY.mjs`, `TESTY_V5131_FINANCE_JSON_FIX.mjs`, `TESTY_MARKETING.mjs`, `TESTY_PDF_PAGINACJI.mjs`, `TESTY_PLATFORM.mjs`. Brak zewnętrznego testu usług AI/Render.
