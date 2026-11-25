DROP LAB v4.1 — naprawa 503 i diagnoza OpenRouter

1. Wrzuc nowy ZIP do repozytorium z którego korzysta Render (lub podmien zmienione pliki i test).
2. W Render → Environment sprawdz OPENROUTER_API_KEY i OPENROUTER_MODEL (nie wklejaj kluczy w czat).
3. W przegladarce otworz URL_TWOJEJ_APLIKACJI/api/status i sprawdz: secondaryProvider ma byc openrouter. Jesli jest gemini, drugi dostawca nie jest skonfigurowany. Wpisuje sie oba pola.
4. Uruchom ponownie serwis po zapisaniu zmiennych. W DROP LAB kliknij Wznow — etapy 06-08 pozostaja zapisane.
5. Jesli znow pojawi sie blad, ekran podaje osobno A (Gemini) i B (OpenRouter/Gemini) z kodem HTTP.

Co zmieniono:
- Etapy 09-11 korzystaja z tego samego mechanizmu ponawiania HTTP 503 co wczesniejsze etapy (900 ms i 2000 ms; aktywny fallback tylko, gdy osobno skonfigurowany).
- OpenRouter ponawia po HTTP 503 dwa razy, z kontrola limitu wywolan AI. Nie ponawia 401/402/403/404/429.
- Bledy obu generatorow sa rozdzielone i uproszczone: HTTP 503 = przeciazenie; HTTP 401 = nieprawidlowy klucz; HTTP 402 = brak srodkow; HTTP 429 = limit zapytan.
- Zachowano logike autosave, pomijania ukonczonych etapow, 11 etapow, logo, UI i API.

Testy lokalne offline:
node TESTY_DEEP_503_FIX.mjs
node TESTY_MULTI_AI.mjs
node TESTY_GEMINI_503.mjs
node TESTY.mjs

Uwaga: testy sa symulacjami odpowiedzi dostawcow. Nie sprawdzaja rzeczywistych kluczy API ani chwilowej dostepnosci modelu.
