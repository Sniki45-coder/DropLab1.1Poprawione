# DROP LAB v5.8.1 — naprawa błędu etapu 11 (dependsOn)

## Objaw

> Etap 11: Błąd analizy: Oba generatory są niedostępne. A (Gemini): Niepełne pole steps.2.dependsOn; B (OpenRouter): Niepełne pole steps.0.dependsOn.

To nie awaria API. Od wersji v5.7 walidator wymagał co najmniej 9, a potem 14 znaków w każdym polu `dependsOn`, więc odrzucał poprawne odpowiedzi np. `Krok 1`, `Brak` lub pusty warunek. Przy odrzuceniu obu kandydatów komunikat błędnie sugerował awarię obu modeli.

## Instalacja (zalecana poprawka)

1. Zatrzymaj lokalny serwer za pomocą `Ctrl+C`.
2. Utwórz kopię oryginalnego `comparative_ai.mjs` z folderu projektu.
3. Skopiuj **tylko** `comparative_ai.mjs` z paczki poprawki do katalogu DROP LAB (obok `server.mjs`) i zaakceptuj zastąpienie.
4. Uruchom `node server.mjs`.
5. W aplikacji otwórz dotychczasowy projekt i ponów **etap 11**. Etapów 01–10 nie trzeba generować ponownie, jeśli były zapisane.

Opcjonalny test: `node TESTY_DEPENDS_ON_FIX_V581.mjs` (wymaga skopiowania pliku testu obok silnika).

## Zmiany

- `dependsOn` przyjmuje krótkie, sensowne wartości typu `Krok 1` i `Brak`.
- Puste lub brakujące pole jest normalizowane do `Brak` — schemat pozostaje stringiem i nie zmienia się wygląd PDF.
- Nadal blokowane są jawne odwołania do bieżącego lub przyszłego kroku oraz bardzo długie wartości.
- Instrukcja generacji AI nie wymusza wymyślania zależności tam, gdzie ich nie ma.
- Komunikat o odrzuceniu obu kandydatów mówi o niezaakceptowanych odpowiedziach, a nie automatycznie o niedostępności usług.

## Bez zmian

Żadnych zmian w `.env`, Supabase, platformie, kredytach, PDF, etapach 01–10, polach wynikowych ani wyglądzie aplikacji. Zapisane projekty nie są modyfikowane przez podmianę pliku.

## Testy

`TESTY_DEPENDS_ON_FIX_V581.mjs` symuluje odpowiedzi Gemini i OpenRouter, weryfikuje przyjęcie krótkich i pustych zależności oraz blokadę nieprawidłowej kolejności. Dodatkowo wykonano 12 zestawów regresyjnych bez płatnych zapytań API.
