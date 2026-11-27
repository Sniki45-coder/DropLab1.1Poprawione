# DROP LAB v5.12.1 — pytanie 04

## Zakres poprawki

Zmieniono wyłącznie czytelność czwartego pytania otwierającego etap IDEA DISCOVERY. Nie zmieniono identyfikatora pytania (`idea_description`), struktury odpowiedzi, liczby pytań, silników AI, zapisów ani PDF.

**Nowy nagłówek:** „Na czym ma polegać Twój biznes?”

**Objaśnienie:** „Opisz, jakie produkty chcesz sprzedawać lub jakie usługi oferować klientom. Chodzi o Twoją firmę, a nie raport przygotowywany przez DROP LAB. Nie musisz znać jeszcze wszystkich szczegółów.”

Dodano przykład w polu odpowiedzi i poprawiono podpowiedź „Nie wiem — pomóż mi zdecydować” oraz nazwę węzła mapy.

W zapisanych wcześniej projektach pytanie 04 również będzie wyświetlane z nową treścią, ale stare odpowiedzi i statusy pozostaną niezmienione.

## Instalacja (poprawka)

1. Zatrzymaj serwer (`Ctrl+C`).
2. Zrób kopię obecnego folderu projektu.
3. Podmień **tylko `index.html`** plikiem z archiwum.
4. Uruchom `node server.mjs` i odśwież aplikację (`Ctrl+F5`).

Nie zmieniaj `.env`, kluczy API ani Supabase. Nie usuwaj danych przeglądarki.

## Testy

Sprawdzono składnię JavaScript, 32 testy podstawowe oraz testy platformy (bez płatnych wywołań API). Środowisko testowe zablokowało automatyczne otwarcie przeglądarki Chromium; ręcznego testu wizualnego nie potwierdzono.
