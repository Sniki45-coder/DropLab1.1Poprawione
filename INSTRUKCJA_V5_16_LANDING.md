# DROP LAB v5.16.0 — instalacja nowej strony wejściowej

## Aktualizacja przez GitHub / Render

1. Zrób kopię obecnego repozytorium i upewnij się, że jest to wersja v5.15.2. Jeśli masz inną lub nieznaną wersję, użyj pełnego archiwum v5.16 zamiast samej poprawki.
2. Rozpakuj paczkę poprawki. Skopiuj wszystkie pliki do głównego katalogu repozytorium GitHub, nadpisując istniejące pliki o tych samych nazwach.
3. **Zwróć uwagę na nowy plik `landing.css`** — bez niego nowy ekran wejściowy nie będzie wyglądał prawidłowo. `portal.html` i `portal.mjs` również są wymagane.
4. Zrób commit i push. Render wdroży nową wersję automatycznie, jeśli włączono Auto-Deploy.
5. Otwórz główny adres strony. Sprawdź animację i zakładki. Przejdź do „Twój profil”, zaloguj się i sprawdź listę projektów.

Zmienne Render, klucze Supabase, Stripe oraz baza danych pozostają bez zmian. Nie dodawaj `.env` do publicznego repozytorium.

## Cennik i kontakt

Oficjalna cena kredytu nie została jeszcze określona, więc ekran „Cennik” uczciwie pokazuje zasady i etap testowy bez kwoty.

„Kontakt” pozwala skopiować gotową wiadomość. Nie wysyła jej automatycznie: właściwy e-mail lub formularz kontaktowy podłączymy, gdy właściciel potwierdzi kanał kontaktowy.

## Przykładowy przebieg testu

- Wejście na `/`: logo centralnie → lot do nagłówka → pojawienie się menu i strony głównej.
- Kliknięcie „Cennik”: informacja o jednym kredycie na projekt.
- Kliknięcie „Twój profil”: dla niezalogowanego formularz logowania; dla zalogowanego projekty i kredyty.
- Kliknięcie „Kontakt”: edycja i skopiowanie wiadomości.
- Odświeżenie z `?view=pricing`: pozostanie w cenniku.
- Na urządzeniu z wyłączonymi animacjami w systemie: bez długiego intro.

## Uruchomienie lokalne

Uruchom aplikację jak dotychczas (`node server.mjs`, z lokalnym `.env`). Dla testowania portalu z kontami wymagane jest `DROP_LAB_PLATFORM=1` oraz poprawne zmienne Supabase. Serwer wyświetla `portal.html` pod `/`, gdy platforma jest aktywna.

## Testy

`node TESTY_LANDING_V516.mjs`

Dodatkowo wykonano istniejące testy platformy, admina i audytu finansowego. Prawdziwy deployment, autoryzacja Google i środowisko Render wymagają sprawdzenia na koncie właściciela.
