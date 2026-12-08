# v5.26.49 — S07 Prose Repair & Judge Evidence

Data: 2026-12-08. Baza: czysta v5.26.48 (Cost Ledger). Cel: usunąć ostatnią blokadę z logów Eugene bez wyłączania audytu, bez zwiększania limitów prób i bez zmian w kalkulatorze. Brak migracji SQL i nowych zmiennych środowiskowych.

## Dowód i diagnoza (log v5.26.48)
- Poprzednie blokady usunięte: `FINAL FUNDING PREFLIGHT` poprawił `optimization.levers.2.tradeoff` przed audytem, a sędzia nie zgłosił już uwag o sumie 400/300 ani o 450 USD na zapasy.
- Audyt 8 pakietów, jedna uwaga: S07 „Financial profit figure inconsistent with the supplied finance baseline”. Ścieżka: `FINAL_REPAIR_FINANCE_RECALCULATED` → `FINAL_REPAIR_NO_CHANGE` → `FINAL_JUDGE_BLOCK`, HTTP 409.
- Przyczyna strukturalna (potwierdzona w kodzie): każda uwaga do S07 trafiała wyłącznie do korekty finansów. Ta zmienia tylko kwoty istniejących pozycji kosztowych i przelicza model; potem S07 było usuwane z listy (`groups.delete(7)`). Tekst S07 napisany przez AI (`rationale`, `assumptions`, `checks`, `base.assetAdvice`) nie miał żadnej ścieżki naprawy. Uwaga o liczbie w tym tekście blokowała eksport przy każdej próbie.
- Prawdopodobna przyczyna rozbieżności (niepotwierdzona — log nie zawierał pola `evidence`): preflight przelicza finanse przed każdym eksportem, a tekst S07 pochodzi z chwili generowania etapu i może podawać wcześniejszy wynik. Danych Eugene nie odczytano.

## Implementacja
- `final_stage_repair.mjs`: gdy przeliczenie S07 nie zmienia finansów (porównanie treści, nie referencji) albo korekta finansów się nie powiodła, te same uwagi trafiają do ograniczonej korekty tekstu S07. Gdy przeliczenie coś zmieniło, zachowano dotychczasową ścieżkę (uzgodnienie S08–S11 i ponowny audyt).
- Korekta tekstu S07 obejmuje wyłącznie `rationale`, `assumptions.*`, `checks.*` i `base.assetAdvice`. Tabele, pozycje kosztowe, scenariusze, rezerwa, cena i odpowiedzi klienta są nieedytowalne. Producent dostaje `facts.finance.proseRule`: nieaktualną kwotę zastąpić odpowiadającą wartością z kalkulatora albo usunąć. Istniejąca kontrola `safeChange` odrzuca każdą nową liczbę spoza faktów finansowych; odrzucona zmiana nie jest stosowana, a raport pozostaje zablokowany.
- Diagnostyka: `FINAL_REPAIR_FINANCE_RECALCULATED` ma pole `changed`; nowy kod `FINAL_REPAIR_FINANCE_PROSE`. Wszystkie wpisy `FINAL REPAIR`, `FINAL VERDICT`, `FINAL RE-REVIEW` i `FINAL_JUDGE_BLOCK` zawierają `evidence` sędziego (do 300 znaków), więc widać, której kwoty dotyczy zarzut.
- `server.mjs`: identyfikator zadania anty-pętli `immutable-v49-s07-prose` (nowy kod = nowe liczniki prób, jak w poprzednich wydaniach). Bez zmian w logice blokady, kredytach i zapisie PDF.

## Testy i ograniczenia
- 51/51 skryptów `TESTY_*.mjs` (Node 22.23.5). Nowy `TESTY_FINAL_S07_PROSE_49.mjs` (PL/EN, rekonstrukcja Eugene): nieaktualny zysk w `rationale`, przeliczenie bez zmian, korekta tylko pól tekstowych S07, zastąpienie wartością z kalkulatora, jeden ponowny audyt i akceptacja; nienaruszone scenariusze, koszty i odpowiedzi; zmyślona kwota odrzucona (`unsafeChanges=1`, brak audytu, raport zablokowany); `evidence` w diagnostyce. Test 42 zaktualizowany do nowego identyfikatora zadania. `render.yaml` i `package.json` uruchamiają nowy test. Testy nie wywołują produkcyjnych AI ani Supabase.
- Jeżeli zakwestionowana liczba pochodzi z tabeli lub wykresu generowanego przez kod (a nie z tekstu AI), ta zmiana jej nie dotyczy; wtedy `evidence` w logu wskaże miejsce do kolejnej poprawki.
- Docelowo kwoty w tekście S07 powinny być wstawiane przez kod z kalkulatora, nie pisane przez AI. Nie zaimplementowano w tej wersji.
- Nadal brak trwałego checkpointu częściowych korekt i gwarancji braku 429.

## Wdrożenie
Wgrać pełną v5.26.49 albo aktualizację na v5.26.48. Brak migracji. Wznowić tylko eksport Eugene, jedna próba, bez resetu kredytów lub etapów. W razie blokady zebrać logi od `FINAL FUNDING PREFLIGHT` do `AI GUARD` — nowe pole `evidence` pokaże dokładny zarzut.
