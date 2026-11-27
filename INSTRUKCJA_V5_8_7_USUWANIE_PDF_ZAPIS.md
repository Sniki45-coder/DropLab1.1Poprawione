# DROP LAB v5.8.7 — projekty, pobieranie PDF i trwałość etapów

- **Usuwanie projektów**: w zakładce Moje projekty jest przycisk Usuń, a przed trwałym usunięciem otwiera się potwierdzenie. Projekt jest usuwany z Supabase tylko dla zalogowanego właściciela. Kredyt za rozpoczęcie projektu nie jest zwracany.
- **PDF**: serwer generuje plik po autoryzowanym żądaniu, zwraca jednorazowy krótko ważny link (`/api/report/download/…`) i przeglądarka pobiera PDF jako zwykły plik `Content-Disposition: attachment`. Użytkownik dostaje również widoczny link do ręcznego pobrania. DROP LAB nie twierdzi, że plik został zapisany bez potwierdzenia przez przeglądarkę.
- **Zapis etapów**: każda potwierdzona kopia zapisu jest zachowywana awaryjnie w IndexedDB na tym samym urządzeniu, oprócz chwilowej kopii niezapisanej. Przy odświeżeniu kopia jest porównywana z wersją Supabase. Dla ukończonego projektu możliwe jest przywrócenie bogatszej kopii tego samego projektu i pomysłu bez wydawania kredytu.
- **Oznaczenia etapów**: w ukończonym projekcie pokazują stan zapisanych analiz, a nie aktualny wynik walidatora. Niezatwierdzony etap nie jest sztucznie oznaczany jako ukończony.

## Instalacja
Zatrzymaj serwer `Ctrl+C`, zrób kopię folderu DROP LAB. Podmień pliki `index.html`, `server.mjs`, `platform_api.mjs`, `portal.mjs`, `portal.html`, `platform.css`, `cloud_bridge.mjs`. `snapshot_recovery.mjs` pozostaje bez zmian. Uruchom `node server.mjs`, a następnie naciśnij `Ctrl+F5`.

Nie podmieniaj `.env` ani plików z kluczami API. Nie usuwaj danych przeglądarki przed sprawdzeniem odzyskania.

**Uwaga**: żaden program nie odzyska wyników, jeśli zostały utracone z Supabase i nie ma ich również w lokalnych kopiach. Bieżące poprawki zabezpieczają kolejne generacje, a starsze kopie zostaną podjęte do odzyskiwania, jeśli istnieją.
