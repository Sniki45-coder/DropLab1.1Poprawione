# DROP LAB v5.25 — wdrożenie Project Memory Engine

## Wdrożenie na GitHub

**Z v5.24:** rozpakuj plik `DROP_LAB_V5_25_GITHUB_POPRAWKA_MEMORY.zip` i wgraj zawartość do głównego katalogu repozytorium (zastępując pliki o tych samych nazwach). Nie wgrywaj pliku ZIP jako pojedynczego pliku projektu.

**Ze starszej lub niepewnej wersji:** skorzystaj z pełnej paczki `DROP_LAB_V5_25_GITHUB_PELNA.zip`. Przed nadpisaniem zachowaj kopię obecnego repozytorium.

Po zatwierdzeniu zmian na GitHubie pozwól Renderowi wdrożyć kod i sprawdź status usługi.

## Zmienne środowiskowe i baza

Brak nowych kluczy i brak migracji SQL. Pozostaw dotychczasowe `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `DROP_LAB_PLATFORM` oraz pozostałe zmienne używane w v5.24.

Rejestr powstaje wewnątrz `snapshot` każdego projektu w istniejącej tabeli Supabase. Serwer odtwarza go z zapisanych danych, nie ufa pamięci przesłanej przez klienta i nie miesza danych pomiędzy projektami.

## Testy lokalne

```bash
npm run test:memory
npm run test:core
npm run test:quality
npm run test:international
npm run test:platform
npm run test:final
```

## Minimalny test na Renderze

1. Zaloguj się do DROP LAB na konto testowe.
2. Otwórz istniejący projekt (nie trzeba go regenerować); sprawdź, czy dotychczasowe etapy są dostępne.
3. W nowym projekcie PL lub EN odpowiedz na pytania, w tym obowiązkowy budżet B004.
4. Przejdź do kolejnych etapów; sprawdź, czy nie ma błędów zapisu i czy AI respektuje deklarowane zasoby.
5. W edytowalnym projekcie zmień wcześniejszą odpowiedź i sprawdź, czy powiązane wyniki wymagają ponownego wygenerowania. Ukończonych projektów nie odblokowuj.
6. Sprawdź końcowy PDF i porównaj jego ustalenia z budżetem i liczbą produktów/urządzeń.

**Uwaga:** zmiana danych wcześniejszego etapu może wymagać ponownego wygenerowania zależnych etapów. To nie jest dodatkowe potwierdzanie założeń — to ochrona przed wykorzystaniem starych analiz.

## Działanie techniczne

- Przeglądarka przelicza pamięć razem ze stanem projektu.
- Zapisy w Supabase ponownie wyliczają pamięć po stronie serwera.
- Każde generowanie AI najpierw kończy oczekujący autosave, a następnie model otrzymuje ograniczony rejestr wcześniejszych etapów wraz z typem i źródłem ustaleń.
- Optymalizacje nie zmieniają finansów bez poprawnych danych liczbowych i osobnego obliczenia.

Nie dodano żadnych kontrolek klienta, nowych pytań ani zmian w systemie płatności.
