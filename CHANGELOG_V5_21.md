# DROP LAB v5.21 — nazwa projektu i pobieranie PDF

## Zmiany
1. Zamiast okna `prompt()` użytkownik otrzymuje formularz premium do nadania nazwy projektu.
2. Walidacja nazwy: wymagane niepuste pole, maksymalnie 110 znaków. Obsługa PL/EN, Enter, Escape, kliknięcia poza modalem, fokus i wiadomości błędów.
3. Kredyt pobierany jest dopiero przez dotychczasowe serwerowe RPC `dl_create_project` po świadomym zatwierdzeniu formularza, nie podczas jego otwarcia. Ochrona przed ponownym wysłaniem w czasie tworzenia.
4. Zakończenie raportu -> Nowy projekt: najpierw sprawdzenie synchronizacji poprzedniego projektu, potem przekierowanie do profilu i tego samego formularza nazwy. Nie tworzy się automatycznie projekt „Nowy biznesplan”.
5. Wnętrze studia pokazuje nazwę projektu przekazaną z Supabase.
6. Przycisk `Pobierz PDF`: po przygotowaniu pliku serwerowego korzysta z normalnej nawigacji do adresu PDF, zamiast sztucznego kliknięcia ukrytego elementu `a` po asynchronicznym wywołaniu API. Serwer odsyła `Content-Disposition: attachment`, więc przeglądarka powinna rozpocząć pobieranie. Widoczny ręczny link jest zachowany jako zabezpieczenie.
7. Sprawdzone testy statyczne, uruchomienie funkcji PDF w symulacji i testy regresji.

## Poza zakresem
- Bez zmian w silnikach AI, bazie Supabase (schemacie i SQL), generatorze pliku PDF, liczbie etapów i ustawieniach Render.
- To nie wdraża trwałego niezmiennego zapisu końcowego PDF w Storage.
- Działanie automatycznego pobrania na docelowym Renderze i w docelowej przeglądarce wymaga sprawdzenia po wdrożeniu.
