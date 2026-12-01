# DROP LAB v5.21 — wdrożenie na GitHub

## Opcja 1. Aktualizacja z v5.20.3
1. Rozpakuj `DROP_LAB_V5_21_GITHUB_POPRAWKA.zip`.
2. Wgraj zawarte pliki i katalogi do **głównego katalogu repozytorium**, zachowując ich ścieżki.
3. Zastąp pliki o identycznych nazwach.
4. Commit/Push i sprawdź wdrożenie Render (jeśli nie ma Auto-Deploy, wykonaj Manual Deploy).

## Opcja 2. Pełny projekt
Jeśli nie masz pewności co do wersji na GitHubie, pobierz `DROP_LAB_V5_21_GITHUB_PELNA.zip`. Zrób kopię repozytorium, zastąp stary kod nową pełną zawartością (nie usuwając katalogu `.git`). Zachowaj sekrety tylko w Render Environment, poza repozytorium.

## Test po aktualizacji
1. Zaloguj się do DROP LAB.
2. Wybierz `+ Nowy projekt`. Formularz poprosi o nazwę. Zamknij okno — nie powinien powstać projekt ani zostać pobrany kredyt.
3. Otwórz ponownie, wpisz nazwę i zatwierdź — nowy projekt powinien pojawić się na liście i w nagłówku studia; jeden kredyt jest wykorzystany podczas **udanej** operacji tworzenia.
4. Otwórz wcześniej ukończony projekt i kliknij `Pobierz PDF`. Po wygenerowaniu powinno rozpocząć się pobieranie. Jeśli przeglądarka zablokuje to działanie, skorzystaj z widocznego linku awaryjnego.
5. Po ukończeniu raportu przycisk `+ Nowy projekt` powinien otworzyć to samo okno nazw po bezpiecznym powrocie na stronę profilu.

## Uwagi
- Brak nowych zmiennych `.env` i skryptów SQL.
- Pobranie PDF wymaga działającego bezpośredniego eksportu na Renderze (`DROP_LAB_DIRECT_PDF=1` i dostępny silnik Chromium), tak jak w v5.20.3.
- Jeśli PDF nie pobiera się automatycznie na konkretnej przeglądarce, sprawdź ustawienia pobierania i logi Render; link ręczny pozostaje dostępny.
