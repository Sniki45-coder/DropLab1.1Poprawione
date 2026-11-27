# DROP LAB v5.7 — wyłącznie silnik etapu 11 (Execution Guide)

## Instalacja na działającej aplikacji v5.6

1. Zatrzymaj serwer `Ctrl+C`.
2. Z archiwum `DROP_LAB_V5_7_TYLKO_SILNIK_ETAP_11.zip` skopiuj `comparative_ai.mjs` do głównego folderu projektu, zastępując stary plik.
3. Opcjonalnie skopiuj `TESTY_MULTI_AI.mjs` i `TESTY_EXECUTION_ENGINE_V57.mjs`, jeżeli chcesz uruchamiać testy. Istniejący test porównywania modeli wymaga od teraz unikatowych instrukcji i rezultatów w swoim przykładowym raporcie.
4. Uruchom `node server.mjs` i przetestuj nowo generowany etap 11 na projekcie.

Nie zmieniaj `.env`, kluczy API ani konfiguracji Supabase. Nie usuwaj istniejących projektów. Żadne zapisane wyniki etapu 11 nie są automatycznie nadpisywane przez aktualizację kodu.

## Zakres zmian

- Modele otrzymują bardziej konkretne instrukcje opisywania wykonania kroków: kolejność czynności, warunek rozpoczęcia oraz sprawdzalny rezultat.
- Instrukcje wskazują wykorzystanie rzeczywiście zadeklarowanych zasobów, istniejącego produktu, budżetu, kanałów marketingowych, planu 12 tygodni oraz zastrzeżeń z etapów 09 i 10.
- Kontrola jakości blokuje identyczne lub niemal identyczne tytuły, instrukcje i rezultaty, duplikaty punktów kontrolnych, zbyt krótkie opisy sposobu wykonania i jawne zależności od bieżącego albo przyszłego kroku.
- Groq / aktywny sędzia AI porównują warianty etapu 11 także pod kątem wykonalności, realistycznej kolejności, zgodności z zasobami i wynikami wcześniejszych etapów.
- **Bez zmian:** schemat JSON, PDF, liczba i nazwy pól, wygląd aplikacji, platforma, kredyty, Stripe, etapy 01–10 oraz limity wywołań modeli AI.

## Testy

`node TESTY_EXECUTION_ENGINE_V57.mjs`

`node TESTY_MULTI_AI.mjs`

Na paczce pełnej przeszło 31/31 zestawów automatycznych (`TESTY*.mjs`), w tym PDF. Testy API były symulowane — nie są dowodem, że rzeczywisty model zawsze wygeneruje lepszy plan. W razie zbyt ogólnego wyniku sprawdź raport z prawdziwego biznesu i zachowaj zrzut lub JSON do dalszego dostrojenia kryteriów.
