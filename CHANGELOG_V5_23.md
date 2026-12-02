# DROP LAB v5.23 — B004 + International Engine (etap 1)

## B004 — obowiązkowy budżet
- Pytanie `starting_budget` jest teraz jednym z 5 początkowych obowiązkowych pytań etapu IDEA DISCOVERY.
- Użytkownik podaje jednoznaczną kwotę i walutę. Przykłady: `0 PLN`, `5000 PLN`, `5000 USD`, `1200 EUR`.
- „Do ustalenia” i brak wartości nie pozwalają przejść do dalszego generowania ani zatwierdzić etapu.
- Stare, niezakończone projekty dostają wymagane pytanie, zakończonych PDF nie odblokowujemy.
- Audyt jakości B004 rozpoznaje `idea.answers.starting_budget`; nawet gdy model zawiera niepodany budżet.

## International Engine — podstawy PL/EN
- Okno tworzenia projektu ma przyciski 🇵🇱 Polski i 🇺🇸 English.
- Język projektu zapisuje się po stronie Supabase w istniejącym `snapshot.language` (bez migracji SQL).
- Studio ładuje własny język projektu, niezależnie od języka strony marketingowej.
- Pytania startowe, odpowiedzi wyboru i podstawowe komunikaty IDEA DISCOVERY obsługują EN.
- Serwer przekazuje język do generatorów IDEA, MARKET, BUSINESS MODEL, PRODUCT, BRAND, MARKETING, FINANCE, LAUNCH oraz głębokich etapów 9–11.
- Silniki proszą o naturalny US English przy zachowaniu tych samych nazw pól JSON; język nie zmienia automatycznie kraju/waluty.
- Wsteczna zgodność zachowana: projekty bez języka przyjmują `pl`.

## Co **jeszcze nie jest** pełną angielską wersją
- Nie wszystkie statyczne ekrany etapów 02–11, przyciski, teksty awaryjne i wersja demo mają tłumaczenia.
- Szablon końcowego PDF, przypisy, nagłówki, formaty liczb i walut nadal mogą być częściowo polskie.
- Nie przetestowano jeszcze kompletnego raportu wygenerowanego na produkcyjnych API w języku EN.
- Wybór języka nie jest wyborem jurysdykcji, rynku ani waluty; te dane nadal pochodzą z odpowiedzi klienta.

## Pliki i testy
- Nowe `project_language.mjs`, `budget_policy.mjs` i `TESTY_V523_BUDZET_JEZYK.mjs`.
- Zmodyfikowano frontend, portal, serwer, backend Supabase i moduły AI oraz audyt B004.
