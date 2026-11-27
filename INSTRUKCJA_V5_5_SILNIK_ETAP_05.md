# DROP LAB v5.5 — poprawa silnika Brand Development (etap 05)

## Co się zmienia
- Trzy różne kierunki marki muszą różnić się nie tylko kolorami, ale też tytułami, pozycjonowaniem, opisami i uzasadnieniem; hasła też są odrębne, chyba że klient ma już własny slogan.
- Instrukcje Gemini mocniej uwzględniają faktyczną ofertę, klienta docelowego, kanały sprzedaży, nazwę, logo i ograniczenia przedsięwzięcia.
- Weryfikacja poprawności palety obejmuje czytelność: kontrast `secondary` wobec `surface` >= 4,5:1 oraz `accent` wobec `surface` >= 3:1.
- Kontrola jakości odrzuca zduplikowane zastosowania w obrębie wariantu i powtarzające się kluczowe treści pomiędzy wariantami.
- Jeśli AI zwróci niekompletny lub niespójny wynik, aplikacja wykonuje maksymalnie **jedną** poprawkową próbę generowania. Błędy dostawcy API są nadal obsługiwane przez dotychczasowy transport; ponawianie merytoryczne może podwoić zużycie tokenów etapu 05 wyłącznie w przypadku odrzuconej odpowiedzi.
- Zliczane są tokeny z obu prób, jeżeli ponowna próba była konieczna.

## Czego nie zmieniono
- Formularza, liczby pytań, układu strony, kolorystyki DROP LAB, raportu PDF i schematu JSON wyników etapu 05.
- Kont, kredytów, projektów, Supabase, Stripe ani innych etapów AI.
- Kluczy API oraz konfiguracji `.env`.

## Instalacja (lokalna aplikacja)
1. Zatrzymaj serwer (`Ctrl+C`).
2. Zrób kopię istniejącego pliku `brand_ai.mjs`.
3. Podmień `brand_ai.mjs` na wersję z ZIP. Dodatkowe `TESTY_*.mjs` możesz skopiować, jeśli uruchamiasz testy lokalnie.
4. Uruchom ponownie `node server.mjs`.
5. W nowym projekcie sprawdź generowanie etapu 05 na różnych modelach działalności; bez rzeczywistego klucza API testy nie oceniają trafności językowej wygenerowanych propozycji.

## Wyniki weryfikacji
29 z 29 istniejących i nowych zestawów testów automatycznych — PASS (na odpowiedziach mock, bez płatnych wywołań Gemini). Testy obejmują kontrast, odmienność wariantów, własne logo i slogan, niepoprawne odpowiedzi API, scenariusz dodatkowej próby, a także regresję pozostałych mechanizmów aplikacji.
