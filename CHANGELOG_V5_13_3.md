# DROP LAB v5.13.3 — Autopilot Resume

- Jedno miejsce generowania etapów 06–11: kliknięcie niedokończonego 06, 07 lub 08 otwiera panel automatyczny zamiast uruchamiać osobne wywołanie Gemini.
- Jeżeli etap 06 jest zapisany, a 07 przerwany, panel wyświetla „Pierwszy niedokończony: etap 07” i „Wznów od etapu 07”.
- Naprawiono `data.activeStage=8+autoCount()` (błędnie wskazywało późniejsze etapy) na `5+autoCount()`.
- W czasie generowania aktywny etap jest zapisywany poprawnie, także jeśli API zgłosi błąd.
- Po odświeżeniu niezakończony etap wraca do panelu wznowienia, bez automatycznych wywołań API.
- Zapisane wyniki 06–08 nadal można otwierać i czytać.
- Brak migracji Supabase; brak zmian kredytów, PDF, promptów.

Zmiany dotyczą jednego pliku `index.html`.
