> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.45: zob. `35_SPARSE_FINAL_REPAIR.md` — krótki schemat producenta, ograniczone ponowienie błędnego JSON, jawne podstawy porównania kapitału, testy PL/EN i ograniczenia. Brak zmian SQL.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.40 (2026-12-08):** priorytet to stabilne generowanie, potem jakość. Wspólna normalizacja liczb i scenariuszy finansowych PL/EN, bez zmian bazy, dostawców i końcowego sędziego. 40/40 skryptów lokalnych PASS, 25 kontroli nowego testu; live niepotwierdzone. Szczegóły: `30_FINANCE_INPUT_NORMALIZATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.39 (2026-12-08):** usunięto pozostały ścieżkowy mechanizm korekt producenta finansów; jedna ograniczona korekta pełnego draftu, zachowana normalizacja i niezależna ocena. Poprawiono jedną zatwierdzoną usługę i odtworzenie danych do ponownej oceny. 39/39 skryptów lokalnych PASS, live niepotwierdzone. Bez migracji i zmian konfiguracji. Szczegóły: `29_FINANCE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.38 (2026-12-08):** wspólne ponawianie Autopilota 06–11 respektuje `retryAfterSeconds` i `Retry-After`, bez zmiany sędziego, SQL, kredytów ani finalnego PDF. 38/38 skryptów lokalnych PASS (mock AI/DB); nie potwierdzono poprawki live ani pierwotnej przyczyny 502 Eugene. Szczegóły: `28_AUTOPILOT_RETRY.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **v5.26.36 (2026-12-08):** naprawiono translację ścieżek pakietu marketingowego, testy celowane PASS; live niepotwierdzone. Szczegóły: `26_MARKETING_PACKET_PATHS.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# Regresje ochrony przed zapętleniem — v5.26.29

> **Stan aktualizacji v5.26.30 (2026-12-07):** Dodano odtwarzaną z zapisanego projektu mapę pochodzenia `projectProvenance`, graf zależności, identyfikatory źródeł etapów dla rozdziałów PDF i test regresyjny. To metadane do przyszłego Final Judge, **nie** wdrożony końcowy sędzia, nie automatyczna naprawa i nie gwarancja bezbłędnych nowych wyników. v5.26.29 nadal wymaga uprzednio uruchomionej migracji 003. W v5.26.30 nie ma nowej migracji SQL. Testy lokalne ≠ weryfikacja Render/Mistral/Supabase.


Testy dodane do `npm run test:current` i build Render:

- `TESTY_AI_LOOP_GUARD_29.mjs` — symulowana atomowa baza: duplikat, pobranie odpowiedzi z cache, odnowienie lease, fingerprint zmienionego payloadu/rewizji, powtarzany błąd → diagnostyka, lease expiry i fencing, identyczny wynik korekty.
- `TESTY_AI_LOOP_HTTP_29.mjs` — prawdziwy serwer HTTP z lokalnym zamiennikiem Supabase: cache 200, busy 409, diagnostics 423, brak migracji 503, odczekanie na commit RPC przed odpowiedzią oraz admin-only reset/lista.
- Zaktualizowane historyczne testy `TESTY_JUDGE_02.mjs` i `TESTY_PREJUDGE_ALL_STAGES.mjs` nie wymuszają już trzeciej identycznej próby. `TESTY_FINANCE_CONTRACT_LOCK.mjs` symuluje prawdziwą zmianę pól przy korekcie zamiast akceptacji identycznego dokumentu.

**Pozostałe znane luki:** brak testów prawdziwych transakcji Supabase RPC i konkurencji między kilkoma rzeczywistymi procesami Render; brak auto-workera i pełnej telemetrii tokenów; limity godzinowe/publisher mogą wstrzymać opłacony projekt; brak idempotentnego startu nowego projektu po nieznanej odpowiedzi sieci. Nie zostały uznane za rozwiązane.

---

# Rejestr błędów i testów — historia i status

## Testowane przypadki
- MESA LOCAL (PL): wcześniejsza analiza rentowności; koszt i prognozy zawierały ryzyko niejasnego cash flow.
- PRACOWNIA 01 (PL): niezgodność liczby kwiatomatów między modelem a finansami; przykład poprawy spójności.
- Brighton Bike Repair (EN/GBP): P0 pomylenie waluty GBP z PLN, częściowo polskie etapy/PDF, nieadekwatne instrukcje klienta; test doprowadził do wielowalutowości i tłumaczeń, ale trzeba weryfikować nowymi testami.
- Minneapolis Bicycle Wheel Truing (USD): problem Stage 06 (caption/marketing).
- Providence Lamp Restoration (USD): błędy JSON/HTTP 413/429, łączenie dwóch usług, niewłaściwe koszty, przepustowość i kolejność uruchomienia; wielokrotne poprawki w v5.26.9–19.
- Madison Ceramic Repair (USD): mylne wykrycie konfliktu walut, wyjątek `amount undefined`, PDF `plan is not defined`, niedotłumaczony UI; wdrażane poprawki v5.26.20–24, regresje offline.
- Burlington Film Camera Service (USD): Stage 07 miał `no repair included` jako nazwę źródła przychodu mimo uwag sędziego; oferta zawierała sprzeczne benefity; rozjazd metadanych i ryzyko starych zapisów; testy/guards v5.26.25–26.
- Spokane Bookbinding Repair (USD): 6h napraw tygodniowo, 90 min/sztuka, 2h administracji; poprzednio 32/63 zleceń vs dopuszczalne 16 w 4 tygodnie; v5.26.27 testuje single stream i ponowne przeliczenie.

## Powracające kategorie
1. Interpretacja jednego źródła przychodów vs `revenueStreams`.
2. Nieprzeniesione ograniczenia czasu pracy lub waluty.
3. Akceptacja przez sędziego mimo niespójnego zapisu.
4. Zależne etapy zawierające poprzednie wersje założeń.
5. Awaria formatu JSON lub provider fallback z kosztami.
6. Brak trwałego finałowego pliku i niezweryfikowana polityka powrotu do ukończonego projektu.

## Wydanie v5.26.28 — testy potwierdzone lokalnie
`TESTY_MISTRAL_JUDGE_28.mjs` obejmuje: strukturalny JSON i metadane użycia; tymczasowe 429 z Retry-After; dzienny hard quota i circuit; brak klucza bez żądań; błędny JSON i sprzeczny werdykt; 503 z otwieraniem obwodu; opt-in fallback; nieobsługiwanego dostawcę; użycie routera w obu ścieżkach i konfigurację Render.

Pełny `npm run test:current` pozostawia poprzednie testy Spokane, Burlington, Madison, Providence itd. Nie są to testy jakości rzeczywistej odpowiedzi Mistral. Test na prawdziwym API i Render pozostaje OTWARTY.

## Co bezwzględnie dodać
- Prawdziwy 11-etapowy przebieg na Mistral w odizolowanym środowisku testowym.
- Koszt tokenów per provider / etap / projekt, logi retry i fallback.
- Zależność korekt między etapami, stale snapshots i kredyty.
- Finalny test pojedynczego PDF-u po naprawach + usuwanie roboczych dokumentów.
- Testy odporności: restart Render w środku operacji, wspólne zadanie na kilku instancjach, dwie równoczesne próby naprawy, błąd JSON i brak progresu, błąd 429/503 i 402.

## Status prawdziwej produkcji
Nie potwierdzono poprawnej pracy v5.26.28 na działającym Render. Lokalny test importów/build nie zastępuje testu z rzeczywistym kluczem API i kontem klienta.
