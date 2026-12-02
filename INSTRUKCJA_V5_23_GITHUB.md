# DROP LAB v5.23 — instalacja

## Aktualizacja obecnej v5.22
1. Rozpakuj paczkę poprawki GitHub.
2. Skopiuj wszystkie pliki zgodnie ze ścieżkami w archiwum do głównego katalogu repozytorium i wykonaj commit.
3. W Render uruchom najnowszy deploy. Nie usuwaj istniejących zmiennych Supabase, Gemini ani Tavily.
4. Zrób twarde odświeżenie przeglądarki (`Ctrl + Shift + R`).

## Weryfikacja
- W „Moje projekty” → „Nowy projekt” sprawdź 🇵🇱 / 🇺🇸 i stwórz testowy projekt (uwaga: stworzenie projektu może zużyć 1 kredyt).
- W pierwszym etapie sprawdź, czy pytanie o budżet wymaga `kwota + waluta` i akceptuje `0 PLN`/`0 USD`.
- Po wyborze English pierwszy etap powinien wyświetlać angielskie pytania i podstawowe komunikaty, a generatory AI otrzymywać instrukcje EN.
- W przypadku istniejących, nieukończonych projektów brakujący budżet jest wymagany przed nową generacją/akceptacją etapu.
- `node TESTY_V523_BUDZET_JEZYK.mjs` uruchamia testy locale i budżetu; `node TESTY_PLATFORM.mjs` sprawdza istniejącą platformę.

**Bez migracji SQL:** język przechowujemy w `snapshot.language`.

## Ważne ograniczenie
Angielski silnik jest na tym etapie funkcją **beta**. Dalsza lokalizacja ekranów etapów 2–11, końcowego PDF, walut i formatowania zostaje na kolejne wydanie. Testy automatyczne nie zastępują próby z działającymi modelami na Render.
