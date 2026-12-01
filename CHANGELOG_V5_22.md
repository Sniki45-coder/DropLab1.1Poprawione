# DROP LAB v5.22 — Zbiorcza poprawka jakości raportów (B001–B015)

## Zmiany w kodzie
- Nowy **read-only audyt brakujących założeń** (report_reliability.mjs): kontroluje dane o zasobach, budżecie, podziale przychodów, koszcie pracy właściciela, kosztach zespołu i maszyn, twierdzeniach reklamowych oraz wykonalności instrukcji.
- Finansowe i operacyjne prompty mocniej wymagają jawnego wskazania brakującego budżetu i pracy właściciela. Wykonanie jest nadal możliwe przy braku danych, ale bez udawania precyzji.
- Etap 10 wymaga wyraźnego rozdzielenia **nieprzeliczonych propozycji** od obowiązującego scenariusza 07. Brak automatycznej zmiany prognoz.
- Stage 04 wprost nie pozwala udawać potwierdzonych parametrów technicznych.
- Research: konserwatywne powiązania sygnałów i konkurencji z wynikami Tavily. Powiązanie powstaje tylko przy pasujących słowach i kwotach w tym samym fragmencie; nie jest to potwierdzenie prawdziwości źródła.
- Projekt zapisuje powiązania źródeł i prezentuje je w aneksie PDF. Brak wiarygodnego dopasowania jest jawnie zaznaczany, zamiast wymyślania przypisu.
- PDF: usunięto powtarzającą się, samotną stopkę, przez którą powstawała niemal pusta końcowa strona. W przykładzie testowym 28 -> 27 stron z pełnym aneksem.
- Nazwy ostrzeżeń pozostają widoczne w końcowym audycie projektu; nie usuwamy faktów klienta ani nie dopisujemy brakujących kwot.

## Mapa zgłoszeń
| ID | Co poprawiono | Co wymaga danych / testu |
|---|---|---|
| B001 | Ostrzeżenia o niepotwierdzonych zasobach, w tym pojazdach | Nie zastąpi potwierdzenia klienta |
| B002 | Kontrola rozdzielnych strumieni sprzedaż/usługa; istniejący model streams | Nie wykryje każdego możliwego modelu wielostrumieniowego |
| B003 | Ostrzeżenie przy myleniu wyniku operacyjnego i zysku netto | Nie policzy niepodanych podatków |
| B004 | Brak budżetu staje się widocznym ryzykiem | Potrzebny budżet klienta |
| B005 | Wykrywanie silnej sprzeczności: działalność „wyłącznie” vs. dodatkowa oferta | Przypadki niejednoznaczne wymagają oceny |
| B006 | Kontrola pominiętych kosztów pracowników | Pełna wycena pracodawcy wymaga rodzaju umowy i stawek |
| B007 | Mocniejsza instrukcja treści reklamowych i ostrzeżenia o nieudokumentowanych obietnicach | Nie wykonano zewnętrznego fact-checkingu |
| B008 | Ostrzeżenia o kosztach maszyn, serwisie, ubezpieczeniach i pracy właściciela | Brakuje ofert cenowych i rachunków |
| B009 | Prompty i audyt mają wymagać konkretnych zadań i rezultatów | Nie gwarantuje jakości każdej odpowiedzi generatywnej |
| B010 | Usunięcie powodu prawie pustej końcowej kartki | Każdy nowy raport wymaga sprawdzenia wizualnego |
| B011 | Przypisanie możliwego źródła do konkretnego twierdzenia, jeśli fragment pasuje | Fragment wyszukiwania nie stanowi dowodu, trzeba otworzyć URL |
| B012 | Jawny brak dowodów, brak fikcyjnego powiązania | Weryfikacja trafności źródeł nadal potrzebna |
| B013 | Rozdzielenie sugerowanych oszczędności od przeliczonych finansów | Nie dodano automatycznego przeliczania wariantów po optymalizacji |
| B014 | Zakaz sugerowania niepotwierdzonych parametrów technicznych | Potrzebne karty producenta / testy |
| B015 | Widoczne ostrzeżenie o wartości pracy właściciela | Nie da się wyliczyć bez godzin i stawki |

## Testy
- Testy v5.22: 12 kontroli jakości, źródeł i PDF.
- Testy wcześniejsze: finanse, marketing, spójność, Tavily, PDF, platforma i landing — bez regresji w wykonanych scenariuszach.
- Lokalny test PDF: 27 stron i poprawna zawartość aneksu, bez pustej ostatniej strony.

## Czego NIE zrobiono
- Nie przeliczono istniejących raportów na prawdziwych danych #01/#02/#03; użytkownik dostarczył tabelę kategorii błędów, nie pełne trzy materiały do tej poprawki.
- Nie zmieniono struktury Supabase, zasad kredytów, cennika, logowania ani mechaniki płatności.
- Nie dodano fałszywych cen, źródeł, wynagrodzeń, parametrów technicznych ani prognoz optymalizacyjnych.
