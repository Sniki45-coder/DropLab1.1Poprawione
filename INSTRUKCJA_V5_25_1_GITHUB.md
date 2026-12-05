# Aktualizacja DROP LAB v5.25 → v5.25.1 Brighton hotfix

1. Zrób kopię repozytorium i aktualnego wdrożenia przed zmianami.
2. Jeżeli w repozytorium działa **v5.25 bez późniejszych zmian**, możesz rozpakować ZIP `POPRAWKA` do katalogu głównego repozytorium i zatwierdzić zmienione pliki. **Jeżeli w repozytorium jest nowszy kod od v5.25, NIE nadpisuj go paczką w całości** — porównaj zmiany/merge w Git, ponieważ ZIP bazuje na historycznej paczce v5.25.
3. Nie jest wymagana migracja SQL ani dodatkowe zmienne środowiskowe wyłącznie dla tej poprawki. Zachowaj istniejące zmienne środowiskowe.
4. W środowisku Node 22+ uruchom `npm run test:brighton` oraz `node TESTY_BRIGHTON_RESILIENCE.mjs`, a potem dotychczasowe testy regresji.
5. Wdróż na testowy Render (nie na publiczną sprzedaż bez weryfikacji) i wykonaj pełen projekt EN Brighton: budżet **12000 GBP**, czynsz **900 GBP**, rezerwa **3000 GBP**. Wpisz i wklej region, odśwież, sprawdź zachowanie pola. Potwierdź wyłącznie prawidłowe kwoty i walutę we wszystkich 11 etapach oraz PDF.
6. Jeżeli popełniono błąd przeliczenia lub model wymieszał waluty, wyniki finansowe i PDF muszą pozostać niegotowe. Nie należy obejść kontroli ręczną podmianą napisów.

**Ograniczenia:** poprawka to lokalnie przetestowana paczka na bazie v5.25. Nie było dostępu do produkcyjnego Supabase, oryginalnego PDF Brighton ani poświadczeń modeli AI; nie potwierdzamy działania pełnej ścieżki na Renderze. Nie wszystkie zgłoszone B016–B024 są zamknięte (patrz changelog).
