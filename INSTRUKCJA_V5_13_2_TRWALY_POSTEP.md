# DROP LAB v5.13.2 — trwałe odtwarzanie etapów

## Co naprawiono

Poprzednie wydania obliczały status "ukończony" za każdym otwarciem na podstawie długich tekstowych fingerprintów danych wejściowych. Dla zapisanego, zatwierdzonego wyniku mogło to pokazać ostrzeżenie i zablokować następne etapy mimo obecności danych. Etapy 06–08 mogły też próbować automatycznie wygenerować wynik po wejściu w ich podgląd.

Nowa wersja rozdziela:
- wynik zapisany w snapshot projektu;
- zatwierdzenie etapu;
- rzeczywistą zmianę wcześniej ustalonych informacji (jawnie odnotowaną jako `stageReview`).

Wczytanie starego projektu nie wymusza regenerowania zapisanych etapów tylko z powodu różnicy fingerprintów. Jeśli klient świadomie edytuje odpowiedzi, model, ofertę lub markę, zapisane dalsze etapy zostaną oznaczone do przeglądu. Samo otwarcie zapisanych wyników 06–08 nie uruchamia płatnych analiz. Poprawiono również ochronę przed przywróceniem starszej lokalnej kopii ponad nowszym zapisem w Supabase.

## Instalacja (zalecana poprawka)

1. Zatrzymaj `node server.mjs` (`Ctrl+C`).
2. Zrób kopię folderu programu i **nie usuwaj obecnego projektu ani danych przeglądarki**.
3. Podmień `index.html` i `snapshot_recovery.mjs` w głównym folderze aplikacji plikami z poprawki.
4. Uruchom `node server.mjs` i odśwież stronę przez `Ctrl+F5`.
5. Otwórz istniejący projekt. **Nie klikaj przycisków ponownego generowania** zanim sprawdzisz, czy 04, 05 i późniejsze etapy są oznaczone jako ukończone.

Nie zmieniaj `.env`, kluczy API ani tabel Supabase. Nie dotyczy już wygenerowanych treści — zmiana wpływa na odtwarzanie ich statusów i przejścia między etapami.

## Ograniczenia

Nie mam dostępu do realnego snapshotu z Twojego konta Supabase, dlatego nie mogę zagwarantować, że oznaczenia wrócą, jeśli w projekcie brakuje samych wyników lub zatwierdzeń. Test regresji odtwarza zapisane wyniki z celowo niepasującymi fingerprintami, ale nie jest testem end-to-end na Twoim koncie. Jeśli projekt był rzeczywiście edytowany po zatwierdzeniu etapów, należy przejrzeć skutki tych zmian — nie zatwierdzamy automatycznie nieaktualnych analiz.

## Kontrola testowa

`node TESTY_V5132_POSTEP.mjs`

Dodatkowo wykonano testy zapisu, finansów v5.13/5.13.1, API i spójności AI. Kontrola przez Chromium była niedostępna w tym środowisku (połączenia były blokowane), więc sprawdzenie interfejsu w lokalnej przeglądarce jest wymagane.
