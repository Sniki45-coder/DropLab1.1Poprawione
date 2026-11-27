# DROP LAB v5.8.6 — naprawa pobierania ukończonego PDF

Naprawiono błędne sprawdzanie etapu 08 podczas pobierania PDF z ukończonego, zablokowanego projektu.

**Przyczyna:** `isLaunchReady()` ponownie przelicza `sourceFingerprint` i zależności gotowości. Po odświeżeniu lub zmianie wersji aplikacji stan gotowości mógł nie odpowiadać już stanowi, w którym ukończono zapisany raport. W efekcie pobieranie PDF zwracało komunikat o nieukończonym BUSINESS LAUNCH mimo zachowanego planu.

**Naprawa:** dla ukończonego projektu PDF i podgląd A4 korzystają z zapisanych wyników (etapy 06–11). Dla aktywnego projektu nadal obowiązuje bieżąca kontrola gotowości etapu 08. Gdy w ukończonym projekcie brakuje rzeczywiście zapisanej sekcji, aplikacja pokazuje błąd braku danych, zamiast wymagać generowania od nowa.

## Instalacja (zalecana poprawka)

1. Zrób kopię folderu DROP LAB.
2. Zatrzymaj serwer (`Ctrl+C`).
3. Podmień tylko `index.html` z paczki.
4. Uruchom `node server.mjs`, w przeglądarce użyj `Ctrl+F5`.
5. Otwórz ukończony projekt i kliknij **Pobierz PDF**.

Nie usuwaj danych przeglądarki, nie twórz nowego projektu i nie generuj ponownie płatnych analiz tylko dlatego, że PDF był zablokowany.

Zmiana nie dotyczy Supabase, kredytów, silników AI ani wyglądu raportu. Testy są lokalne; nie obejmują dostępu do Twojego konta Supabase.
