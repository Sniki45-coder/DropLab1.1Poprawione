# DROP LAB v5.21.1 — poprawka „Moje projekty”

## Naprawa
- Przycisk **„Moje projekty”** po zakończeniu biznesplanu wraca do `/?view=profile` zamiast `/`.
- Link **„Moje projekty”** w górnym pasku kreatora prowadzi do panelu projektów.
- Analogiczne powroty w nawigacji kreatora oraz na ekranie błędu otwierania projektu mają poprawiony adres.
- Brak sesji nadal pokazuje formularz logowania; po zalogowaniu profil wyświetla zapisane projekty.
- Link **„Nowy projekt”** na ekranie końcowym zachowuje adres `/?view=profile&new=1` i okno nazwy.

Nie zmieniono logiki płatności, kredytów, AI, PDF ani Supabase.

## Zmienione pliki
- `index.html`
- `cloud_bridge.mjs`
- `package.json` (numer wersji)
- `TESTY_ZAKONCZENIA_V584.mjs` (aktualizacja oczekiwanego adresu)
- `TESTY_V5211_PROJECT_RETURN.mjs` (nowy test)
