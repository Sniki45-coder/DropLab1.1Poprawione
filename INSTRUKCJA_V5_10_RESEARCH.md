# DROP LAB v5.10 — silnik researchu

Aktualizacja względem v5.9. Nie zmienia schematu raportu, liczby pytań ani estetyki interfejsu.

## Zmiany
- Dwa zapytania Tavily dotyczą teraz konkretnych produktów/usług, konkurentów i cen, nie poradników o analizie rynku.
- Dla piekarni: oferty lokalnych piekarni i ceny pieczywa; gdy pierwszy wynik zawiera ceny, drugie zapytanie sprawdza ceny dostawców barwników.
- Filtrowanie oczywistych wyników niepowiązanych z ofertą (SEO, agencje social media, poradniki metodologiczne). Brak trafnych źródeł powoduje komunikat zamiast pozorowania danych.
- Miejscowość/region staje się obowiązkowe dla rynku lokalnego i deklarowanej działalności stacjonarnej; wykorzystuje istniejące pole MARKET INTELLIGENCE.
- Instrukcje AI przypominają o nienadpisywaniu potwierdzonych decyzji, w tym ceny koszyka, modelu pracy i sposobu barwienia.

## Instalacja (mała poprawka)
1. Zatrzymaj `node server.mjs`.
2. Zachowaj kopię folderu aplikacji i pliku `.env`.
3. Podmień `tavily_search.mjs`, `market_ai.mjs`, `index.html`.
4. Uruchom serwer ponownie i przeładuj kartę `Ctrl+F5`.

Nie zmienia się konfiguracja Supabase ani API. Dwa wywołania Tavily pozostają limitem na jedną analizę. Istniejące analizy nie są automatycznie regenerowane. Testy są lokalne i nie dowodzą trafności wyników z prawdziwego API. **Nowe źródła wymagają przeglądu przez człowieka** przed decyzją biznesową.
