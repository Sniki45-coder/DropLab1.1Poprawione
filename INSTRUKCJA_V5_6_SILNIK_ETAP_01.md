# DROP LAB v5.6 — wyłącznie silnik etapu 01 (Idea Discovery)

## Instalacja w istniejącej aplikacji

1. Zatrzymaj serwer (`Ctrl+C`).
2. Skopiuj plik `quality.mjs` z poprawki do katalogu DROP LAB i zastąp stary plik.
3. Uruchom serwer ponownie: `node server.mjs`.
4. Kontynuuj rozpoczęty projekt; nie trzeba usuwać odpowiedzi ani zmieniać `.env`.

## Zakres zmian

- Wewnętrzny brief zestawia **tylko potwierdzone** informacje z zapisanych odpowiedzi (bez dodawania tekstu do raportu).
- Odpowiedzi `Do ustalenia` i wymagające ponownego potwierdzenia nie są traktowane jak ustalone fakty.
- Dla jednoznacznych sprzeczności (np. wyłącznie online kontra wyłącznie stacjonarnie; zadeklarowany koszt uruchomienia wyższy od maksymalnego budżetu) AI otrzymuje wskazówkę, aby dopytać zamiast zgadywać.
- Zmniejszono ryzyko powtórnego pytania o tę samą kwotę budżetu, termin startu albo branżę.
- Brief jest wewnętrzny, nie jest zapisywany jako nowy element projektu ani zwracany jako nowy element odpowiedzi API.

**Bez zmian:** 4 pytania startowe, minimum 20 pytań, opcjonalne serie +5, do 3 pytań jednocześnie, wygląd aplikacji i PDF, format odpowiedzi AI, konta, kredyty i logowanie.

## Testy

`node TESTY_IDEA_ENGINE_V56.mjs`

`node TESTY.mjs`

Dotychczasowe testy integracji etapów, kont/kredytów i PDF również przeszły. Testy API były symulowane — na rzeczywistym Gemini należy zweryfikować jakość pytań na przynajmniej 3 różnych pomysłach. Mechanizm wykrywa tylko **jawne** niespójności; nie zastępuje walidacji całego biznesplanu.
