# DROP LAB — plan testów przed publikacją

**Status v4.5:** gotowa integracja trzeciego modelu w kodzie. Automatyczne testy bazują na symulowanych odpowiedziach. Nie ma potwierdzenia jakości i dostępności trzech rzeczywistych kluczy API w tym środowisku.

## Ile testów?

**Rekomendacja: około 60–80 scenariuszy kontrolnych, w tym minimum 12 kompletnych biznesplanów** (prawdziwe wywołania Gemini, OpenRouter i Groq). Nie należy mylić 22 zestawów testów automatycznych z 22 pełnymi testami użytkownika.

| Obszar | Liczba scenariuszy | Warunki zaliczenia |
| --- | ---: | --- |
| Pełna ścieżka 01–11 | 12 | 4 internetowe, 4 lokalne, 4 usługowe/hybrydowe; każdy kończy się eksportem i ponownym importem |
| AI i niezawodność | 15 | 503, 429, brak kredytów, błędny klucz, brak jednego modelu, niewłaściwy JSON, limity i kontynuacja po awarii |
| Weryfikacja biznesplanu | 12 | Poprawne założenia, brak zmyślonych badań, zgodne obliczenia, realistyczny próg rentowności, spójność 11 etapów |
| PDF i migracja danych | 10 | Bez uciętych tabel, strony A4, znaki PL, druk, zapis, import poprzednich projektów |
| Interfejs | 8 | Telefon, tablet, desktop, klawiatura, błędy użytkownika, długość odpowiedzi, czytelność i dostępność |
| Dostęp i koszty | 8 | Klucze niewidoczne w przeglądarce, limity kosztów, prywatność projektów, odświeżenie, izolacja danych, brak niezamierzonej publikacji |
| **Razem** | **65** | Bez krytycznych błędów i bez utraty danych |

## Kolejność

1. **5 testów integracyjnych ze swoimi prawdziwymi API.** Sprawdź 6, 7 i 09, a następnie 10–11. Dla każdego zobacz, czy rzeczywiście odezwał się Groq (jego panel Usage), a nie tylko `/api/status`.
2. **12 kompletnych raportów.** Testuj biznesy z różnymi kosztami, formą działalności i liczbą dostępnych zasobów. Zapisz koszt tokenów i czas wykonania.
3. **10 testów awaryjnych.** Przerwij po etapie 08, wymuś błąd Groq lub OpenRouter, odśwież i wznów. Upewnij się, że wynik bez oceny jest opisany jako „bez niezależnej oceny”.
4. **Przejrzyj PDF-y ręcznie** (3–5 raportów strona po stronie), nie tylko poprawność pliku.
5. **Zewnętrzna beta**: 5–10 osób, bez kluczy API po stronie klienta, zbierz niejasności i problemy.

## WARUNKI PREMIERY

- Brak utraty odpowiedzi po zamknięciu karty i po błędzie API; import/eksport JSON poprawny.
- Nieprawidłowe dane nie stają się prawdziwymi faktami w raporcie; obliczenia finansowe zgadzają się z kalkulatorem.
- Każdy PDF jest czytelny, kompletny i nie ucina wykresów ani tabel.
- Działające limity na wywołania i wydatki, monitoring dostawców i błędów.
- Zrealizowany plan ochrony danych klientów, polityka prywatności i zasady retencji/usuwania danych.
- **Wersja v4.5 nie ma jeszcze typowego systemu kont klientów.** Obecny tryb publiczny opiera się na jednym kodzie dostępu testerów. Dane projektu są lokalne w przeglądarce. To wymaga dopracowania przed publiczną usługą wieloużytkownikową.

Testy lokalne: `npm run test:core`, `npm run test:judge`, `npm run test:pdf`, `node TESTY_GROQ_STATUS.mjs`. Gdy kluczy API brak, nie traktuj testów jednostkowych jako potwierdzenia realnej integracji.
