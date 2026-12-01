# Wdrożenie DROP LAB v5.17 — wygląd PL/EN

## Opcja 1. Aktualizacja z v5.16

Rozpakuj `DROP_LAB_V5_17_GITHUB_POPRAWKA_PL_EN.zip` i wgraj zawarte w nim pliki do głównego katalogu swojego repozytorium (zastępując pliki o tych samych nazwach). Zrób commit/push. Render wdroży najnowszy commit, jeśli aktywny jest Auto-Deploy.

## Opcja 2. Pełne repozytorium

Jeśli Twoje repozytorium jest starsze lub niespójne, użyj pełnego archiwum `DROP_LAB_V5_17_GITHUB_PELNA.zip`. Zrób kopię repozytorium, a następnie zastąp pliki projektu kompletną zawartością archiwum. Nie usuwaj `.git` podczas pracy lokalnej. Nie dodawaj `.env` ani sekretów Supabase do repozytorium.

## Kontrola po wdrożeniu

1. Otwórz `/` — powinno być intro logo, menu „Strona główna / Cennik / Kontakt”, flagi po lewej i przycisk „Zaloguj” po prawej.
2. Kliknij 🇺🇸 — „Home / Pricing / Contact / Sign in”; odśwież stronę, wersja EN powinna pozostać.
3. Przejdź do „Sign in”, zaloguj się i sprawdź, czy nagłówek zmienia się na „Profile”.
4. Sprawdź listę projektów — nie powinna stracić żadnych danych; studio nie jest tłumaczone w tym wydaniu.
5. Przetestuj także telefon. Nie zmieniaj zmiennych Render ani konfiguracji Supabase.

Podgląd `DROP_LAB_V5_17_PODGLAD.html` jest demonstracją offline — przełącznik „Toggle sign-in state” tylko symuluje obecność sesji; w prawdziwej aplikacji stan wynika z Supabase.

## Testy

`node TESTY_LANDING_V516.mjs && node TESTY_LANDING_V517.mjs`

Dodatkowo wykonano testy interakcji w przeglądarce w rozmiarach 1440, 390 i 320 px. Nie testowano realnego wdrożenia na Render ani sesji Google/Supabase na Twoim koncie.
