# DROP LAB v5.22 — Wdrożenie

## Paczki
1. **POPRAWKA** — dla repozytorium działającego na v5.21.1. Rozpakuj i podmień wskazane pliki w głównym katalogu.
2. **PEŁNA** — do odtworzenia całego repozytorium. Zrób backup przed zastąpieniem obecnych plików.

## Wdrożenie
- W GitHub Desktop lub przez Git skopiuj pliki paczki, wykonaj Commit i Push.
- Render wdraża najnowszy commit (lub Manual Deploy -> Deploy latest commit).
- Nie wrzucaj `.env`, kluczy Supabase ani plików z sekretami na GitHub.
- Po wdrożeniu uruchom nowy projekt testowy. Starsze zapisane wyniki AI NIE ZMIENIĄ automatycznie treści.
- Sprawdź appendix PDF: źródła, powiązania, braki danych; porównaj finanse z otrzymanymi ofertami.

## Testy lokalne
`node TESTY_V522_JAKOSC.mjs`
`node TESTY_V515_FINAL.mjs`
`node TESTY_TAVILY.mjs`
`node TESTY_PDF_PAGINACJI.mjs` (wymaga kompatybilnego Chrome/Chromium)

## Bez zmian
Supabase, dane użytkowników, płatności, kredyty, wygląd strony i animacje.
