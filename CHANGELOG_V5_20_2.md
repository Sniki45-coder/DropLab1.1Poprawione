# DROP LAB v5.20.2 — Tożsamość marki: naprawa stylu

## Problem
Sekcja misji, wizji i obietnicy w aktualnym wdrożeniu wyglądała jak surowy tekst. Oznacza to, że styl sekcji nie był zastosowany (typowy skutek wgrania nowego `portal.html` ze starszym `landing.css`).

## Rozwiązanie
- Zabezpieczenie stylowania sekcji: jej style są teraz również umieszczone bezpośrednio w `portal.html`. Dzięki temu sekcja jest poprawnie sformatowana nawet przy starszym pliku `landing.css` na serwerze.
- Dodanie parametru wersji do adresów `landing.css` oraz `portal.mjs`, aby ograniczyć niespójności przy aktualizacji plików.
- Zachowanie prawidłowej siatki trzech kart na desktopie i jednej kolumny na telefonie.
- Zachowanie obecnych tekstów PL/EN i animacji.

## Bez zmian
Logika AI, Supabase, kredyty, płatności i generator PDF.
