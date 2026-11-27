# DROP LAB v5.15 — wydanie do testów zamkniętych

Wersja opiera się na **v5.14**, zachowuje interfejs, dotychczasowe etapy, zapisy projektów i konfigurację Render.

## A. Wersja lokalna — pełna paczka

1. Rozpakuj `DROP_LAB_V5_15_LOKALNA_PELNA.zip` w osobnym folderze (nie do starej, częściowo zmienionej wersji).
2. Zainstaluj Node.js **22 lub nowszy**.
3. W terminalu w katalogu projektu uruchom `npm start` albo `node server.mjs`.
4. Otwórz adres localhost podany przez serwer w terminalu.
5. Klucze API i Supabase ustaw w prywatnym środowisku lokalnym — **nie zapisuj ich w repozytorium i nie wrzucaj do ZIP**. Projekt może wymagać kluczy do funkcji online.
6. Uruchom `npm run test:final`, by sprawdzić kluczowe kontrole spójności.

## B. GitHub / Render — tylko podmiana plików

`DROP_LAB_V5_15_GITHUB_AKTUALIZACJA.zip` zawiera wyłącznie nowe lub zmienione pliki względem v5.14; **nie** zawiera całego projektu.

1. Zrób kopię repozytorium lub utwórz nowy branch.
2. Rozpakuj paczkę. Przenieś zawartość do głównego katalogu repozytorium, zachowując ścieżki i nazwy plików (przy identycznych nazwach zastąp stary plik).
3. Wykonaj commit i push na gałąź, z której Render wdraża aplikację.
4. Poczekaj na zakończenie deploymentu w Render i sprawdź `/health` oraz normalne otwieranie istniejących projektów.
5. Nie dodawaj ani nie zmieniaj kluczy API przez GitHub. `render.yaml` nie został zmieniony.
6. Przetestuj nowy projekt, generowanie etapów oraz PDF, jeśli eksport serwerowy jest włączony.

**Pliki zmienione/dodane:** `integrity_engine.mjs`, `final_quality.mjs` (nowy), `server.mjs`, `report_print.mjs`, `finance_ai.mjs`, `comparative_ai.mjs`, `package.json`, `TESTY_V515_FINAL.mjs` (nowy), `CHANGELOG_V5_15.md`, `INSTRUKCJA_V5_15.md`.

## Co robi końcowy walidator

- Blokuje serwerowy PDF dla jednoznacznego konfliktu skali z v5.14 oraz sprzecznej matematyki w zapisanych 12-miesięcznych scenariuszach.
- Zwraca ostrzeżenia (nie blokuje) przy brakującym jawnie wynagrodzeniu właściciela, możliwym braku kosztów ubezpieczenia, napraw, leasingu, strat towaru i przy niezgodności dni kalendarza marketingowego z publikacjami.
- Raport PDF zawiera wyraźniejsze zastrzeżenia dotyczące kapitału leasingowego i wynagrodzenia właściciela.
- Prompty kierują AI ku bardziej ostrożnym oszacowaniom kosztów i zależności w instrukcji wdrożenia.

**Ograniczenia:** Ostrzeżenia nie oznaczają dowodu braku kosztu: pozycja może być ujęta w szerszej kategorii. To nie jest pełna weryfikacja rzeczywistych ofert, cen rynkowych, źródeł i założeń. Nie ma automatycznej poprawy danych klienta ani generowania prawdziwych cytowań.

## Ważne przed sprzedażą publiczną

Trwała archiwizacja PDF „jeden projekt = jeden niezmienny raport” **nie jest jeszcze wdrożona**. Na Render Free system plików nie jest trwałym magazynem dla raportów. Wymaga to oddzielnego trwałego magazynu (np. Supabase Storage), odpowiednich uprawnień oraz testów ponownego pobrania. Serwerowy eksport PDF na Render zależy również od konfiguracji przeglądarki; w obecnym `render.yaml` jest domyślnie wyłączony (`DROP_LAB_DIRECT_PDF=0`).

Dlatego tę wersję należy traktować jako **kandydata do testów zamkniętych**, a nie jako kompletną infrastrukturę sprzedaży gotowych, niezmiennych PDF-ów.
