# DROP LAB v5.13.1 — etap 07: JSON i assetAdvice

## Zakres

Aktualizacja naprawia dwa błędy z komunikatu:
- `A (Gemini): Expected ',' or ']' after array element in JSON...`
- `B (OpenRouter): Brak lub zbyt krótki opis: assetAdvice`.

Zmiany dotyczą wyłącznie `finance_ai.mjs` i `comparative_ai.mjs`.

### Co zostało zmienione

1. Przykład JSON w promptcie finansowym jest teraz poprawny składniowo **i** przechodzi ten sam walidator co rzeczywista analiza. Wcześniejszy przykład zawierał liczby `.9`, `.8`, zbyt krótkie opisy i konflikty pól opcjonalnych.
2. Oba generatory etapu 07 korzystają z ostrożnej naprawy wyłącznie oczywistej interpunkcji JSON (np. brakujący separator między elementami, końcowy przecinek, zapis `.9`). Mechanizm nie uzupełnia kwot ani nie tworzy brakujących danych biznesowych.
3. Gdy `assetAdvice` jest nieobecny lub krótszy niż 22 znaki, stosowany jest neutralny opis weryfikacji zasobów oparty na dotychczasowym kontekście projektu. Pozostałe warunki walidacji finansów nie zostały złagodzone.
4. Zwiększony do 7500 limit tokenów wyjściowych w zapytaniu Gemini jest limitem maksymalnym, a nie obowiązkiem wykorzystania wszystkich tokenów; nie dodano obowiązkowych dodatkowych wywołań API.

### Instalacja aktualizacji

1. Zatrzymaj serwer `Ctrl+C`.
2. Zrób kopię folderu DROP LAB.
3. Z paczki poprawkowej podmień w katalogu głównym `finance_ai.mjs` oraz `comparative_ai.mjs`.
4. Uruchom `node server.mjs` i odśwież stronę przez `Ctrl+F5`.
5. Otwórz **ten sam zapisany projekt** i wznów generowanie etapu 07. Nie usuwaj wcześniejszych etapów ani danych przeglądarki.

Nie ma zmian w `.env`, Supabase, kredytach, PDF ani formularzu.

### Testy i ograniczenia

Uruchomiono `TESTY_V5131_FINANCE_JSON_FIX.mjs` (10 przypadków), `TESTY_FINANCE_ENGINE_V54.mjs`, `TESTY_FINANCE_API.mjs`, `TESTY_V512_HYBRID_SPÓJNOSC.mjs`, `TESTY_V513_FINANCIAL_RELIABILITY.mjs`, `TESTY_MULTI_AI.mjs`, `TESTY_TROJMODELOWE.mjs` i `TESTY_PDF_11_ETAPOW.mjs`. Zaliczone.

Testy dostawców API korzystają z odpowiedzi symulowanych; nie wykonano płatnych zapytań Gemini lub OpenRouter. Powtarzające się poważne błędy formatu mogą nadal wymagać ponownego generowania danego etapu.
