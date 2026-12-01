# DROP LAB v5.20 — polskie treści strony głównej

## Zakres zmian
- Przetłumaczono hasła sekcji tożsamości marki na polskiej stronie: „Wielkie ambicje. Jasny kierunek.”, „Nie musisz być przedsiębiorcą, żeby nim zostać.” oraz „Twój pomysł. Twój biznes. Twoja przyszłość.”
- Spolszczono etykietę „DROP LAB® — TOŻSAMOŚĆ MARKI” i podpisy MISJA / WIZJA / OBIETNICA.
- Spolszczono pozostałe angielskie podpisy marketingowe widoczne na stronie polskiej: intro, etykiety ścieżki, wizualizację, krótkie hasła w panelu logowania.
- Zachowano oryginalne wersje angielskie wszystkich tych elementów po przełączeniu na 🇺🇸.
- Zachowano wybór języka zapamiętywany w przeglądarce.

## Zmodyfikowane pliki aplikacji
- `portal.html`
- `portal.mjs`

## Bez zmian
- `landing.css` i animacje
- serwer, silniki AI, kredyty, Supabase, PDF i pozostałe komponenty

## Sprawdzenie
- Test przełączania PL → EN → PL w Chromium na desktopie i telefonie
- Brak błędów JavaScript i poziomego przewijania w testowanych rozdzielczościach
- Testy `TESTY_LANDING_V516.mjs` i `TESTY_LANDING_V517.mjs`: PASS
