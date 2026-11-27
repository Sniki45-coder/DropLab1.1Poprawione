# CHANGELOG v5.13.2

- Zachowanie zapisanych, zatwierdzonych wyników etapów po odświeżeniu bez ponownego wywoływania AI.
- Rozdzielenie zapisania wyników, zatwierdzenia i jawnego oznaczenia wyniku do przeglądu.
- Automatyczne oznaczanie etapów zależnych dopiero po zmianach użytkownika lub nowym wyniku etapu poprzedzającego.
- Nie uruchamia automatycznie ponownego generowania już zapisanych marketingu, finansów i planu startu.
- Ochrona kopii Supabase przed zastąpieniem starszym, choć bardziej rozbudowanym, snapshotem przeglądarki.
- Dodatkowe testy regresji odtwarzania i propagacji zmian.
- Bez zmian wyglądu raportu, kosztów API, konfiguracji Supabase i struktury PDF.
