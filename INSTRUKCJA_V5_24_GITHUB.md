# Wdrożenie DROP LAB v5.24

## Wariant A — masz już pełne v5.23 na GitHub
1. Rozpakuj `DROP_LAB_V5_24_GITHUB_POPRAWKA_EN.zip`.
2. Podmień pliki w **głównym katalogu repozytorium**, zachowując ścieżki z ZIP.
3. Zatwierdź zmianę jako commit.
4. W Render uruchom `Deploy latest commit`, jeśli auto-deploy nie wystartował.
5. Po uruchomieniu wyczyść cache strony (`Ctrl+Shift+R`).

## Wariant B — nie masz pewności co do wersji na GitHub
1. Pobierz pełną paczkę `DROP_LAB_V5_24_GITHUB_PELNA.zip`.
2. Rozpakuj do głównego katalogu repozytorium, zachowując pliki konfiguracyjne serwera i aktualne sekretne zmienne tylko w panelu Render.
3. Zatwierdź commit i wykonaj deploy.

## Konfiguracja
- Nie ma nowych zmiennych środowiskowych ani migracji Supabase.
- Nie wgrywaj pliku `.env` ani kluczy API do publicznego GitHuba.
- Język projektu wybiera się przy tworzeniu projektu. Dotychczasowe projekty bez języka pozostają polskie.

## Sprawdzenie
1. Utwórz nowy projekt z językiem `🇺🇸 English`.
2. Przejdź do etapu 02 i sprawdź nazwy kart oraz przyciski; analogicznie etapy 03–11.
3. Wygeneruj raport testowy i sprawdź angielskie etykiety PDF, zwłaszcza spis treści, stronę 3 oraz aneks.
4. Sprawdź równolegle stary projekt PL, aby potwierdzić brak zmiany języka danych i zachowanie odpowiedzi.
5. Pamiętaj, że raporty EN **nie przeliczają** PLN na USD, a wartości finansowe nadal muszą być potwierdzone.

## Ważne ograniczenie
Angielska warstwa językowa v5.24 nie jest jeszcze pełną, przetestowaną lokalizacją biznesową na różne kraje. Nie zmieniano silników obliczeniowych.
