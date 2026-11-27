# DROP LAB v5.8.2 — ochrona zapisu i odświeżania projektu

Ta aktualizacja naprawia ryzyko ponownego generowania etapów 04–10/11 po odświeżeniu strony. Bez zmian w interfejsie i schemacie raportu.

## Instalacja — istniejąca aplikacja v5.8.1

1. **Nie usuwaj** pamięci przeglądarki, nie klikaj „Wyczyść dane witryny”, nie usuwaj istniejącego projektu i nie generuj ponownie brakujących etapów przed instalacją poprawki. Może nadal istnieć lokalna kopia analiz.
2. Zatrzymaj serwer `Ctrl+C`.
3. Zrób kopię obecnego folderu aplikacji (szczególnie `.env`).
4. Z ZIP-a z poprawką podmień w głównym folderze: `index.html`, `cloud_bridge.mjs`, `platform_api.mjs`, a także **dodaj nowy plik** `snapshot_recovery.mjs`. Plik `TESTY_ZAPIS_ODSWIEZANIE_V582.mjs` jest opcjonalny.
5. Uruchom `node server.mjs` i wejdź do **tego samego projektu i tej samej przeglądarki**, w której poprzednio pracowałeś.
6. Sprawdź status na górze: „Odzyskano lokalnie niezapisany postęp · synchronizacja…” albo „Zapisano w chmurze”. Dopiero po potwierdzonym zapisie odśwież stronę, aby sprawdzić, czy postęp się utrzymuje.

Nie zmieniaj `.env`, kluczy API ani migracji Supabase. Kredyty nie powinny zostać ponownie pobrane, ponieważ aktualizacja nie tworzy nowego projektu.

## Co się zmienia

- Po zapisaniu etapu w platformie kont postęp jest kierowany do per-projektowego zapisu chmurowego niezależnie od limitu globalnego `localStorage`.
- Przy odświeżeniu sprawdzana jest kopia oczekująca na zapis i wcześniejsza kopia z v5.8.1. Kopia zawierająca dalsze zakończone etapy zostanie odzyskana wyłącznie, gdy należy do tego samego projektu i odpowiada wcześniejszym odpowiedziom klienta.
- Duże lokalne kopie mogą być zapisywane awaryjnie w IndexedDB.
- Każde generowanie etapu 06–11 czeka na potwierdzenie zapisu w Supabase przed wykonaniem następnego płatnego wywołania AI.
- Zwiększono limit rozmiaru JSON projektu wysyłanego do serwera z 4,2 MB do 12 MB, co zmniejsza ryzyko odrzucenia rozbudowanego raportu lub logo.
- Ładowanie trybu AI odbywa się dopiero po przywróceniu zapisanego projektu, aby uniknąć przejściowej zmiany stanu.

## Ograniczenia

Odzyskanie już utraconych wyników jest możliwe tylko wtedy, gdy dane pozostają w Supabase albo w kopiach w **tej samej** przeglądarce. Jeżeli obie kopie zostały wcześniej nadpisane, aktualizacja nie odtworzy treści z modeli AI. Nie wykonywano rzeczywistej synchronizacji na koncie użytkownika; testy obejmują warunki odtwarzania i regresję lokalnego kodu.

## Test

`node TESTY_ZAPIS_ODSWIEZANIE_V582.mjs`

W razie statusu „Nie zapisano w chmurze”, „Konflikt zapisu” albo „Duży projekt · zapis kopii awaryjnej”, **nie generuj ponownie**. Najpierw zabezpiecz lokalny projekt i sprawdź połączenie z serwerem.
