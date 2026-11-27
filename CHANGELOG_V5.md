# DROP LAB v5.10 — wiarygodniejszy research branżowy (2026-11-26)

- Zapytania Tavily skierowane do rzeczywistych ofert, konkurentów, cen i dostawców, a nie poradników o prowadzeniu analizy rynku.
- Dwa zapytania/analiza bez zmiany limitu. Dla piekarni drugie zapytanie może automatycznie zbadać ceny barwników, jeśli pierwsze już zawiera cenę pieczywa.
- Odrzucanie oczywiście niepowiązanych źródeł; brak wiarygodnych źródeł jest komunikowany, zamiast przedstawiać SEO jako research.
- Wymagany region/miejscowość dla analiz lokalnych i stacjonarnych — istniejące pole, bez nowych ekranów.
- Mocniejsze instrukcje ochrony zatwierdzonych decyzji w etapie MARKET INTELLIGENCE.
- Bez zmian w strukturze PDF i w istniejących danych w Supabase.

# DROP LAB — v5.9

## P0: rzeczywisty stan vs rekomendacje modeli
- Backendowe ograniczenie danych dla etapów 09 i 10, aby wcześniejsze propozycje optymalizacyjne nie wracały do audytu jako aktualne decyzje.
- Kontrola nieudokumentowanych sprzeczności cenowych w Reality Check.
- Instrukcje generatora i sędziego rozróżniające aktualną cenę, ryzyko, brak danych i propozycję przyszłej zmiany.

## P0: lepsze wyszukiwanie konkurencji
- Zapytania Tavily ukierunkowane na bezpośrednich konkurentów, ich ceny, porównania funkcji i dane o popycie.
- Sprawdzanie kwot konkurentów i wskaźników rynku względem rzeczywistych fragmentów wyników wyszukiwania.
- Dwa zapytania Tavily na analizę — bez wzrostu kosztu wyszukiwania.

## Zgodność
Brak nowych sekcji, pól w raportach i zmian w interfejsie, PDF, Supabase, kredytach i pobieraniu. Wcześniejsze wyniki pozostają zachowane; nowy silnik działa podczas następnej analizy. Testy API były symulowane.

Szczegóły: `INSTRUKCJA_V5_9_WIARYGODNOSC_AI.md`.
