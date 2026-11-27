# DROP LAB v5.14 — Kontrola spójności skali przedsięwzięcia

- Dodano niezależny, deterministyczny audyt `auditCrossStageScale` dla liczby urządzeń (np. kwiatomatów) w zatwierdzonym Business Model i zaakceptowanym Product Development oraz w wybranych polach Financial Planning.
- Raport audytu `/api/integrity/audit` zwraca blokujące problemy `launch_scale_mismatch` i liczby znalezione w etapach.
- Serwer zatrzymuje eksport `/api/report/pdf` kodem HTTP 409, gdy wykryto **jednoznaczną** sprzeczność skali; nie powstaje wadliwy PDF.
- Zakresy 2–5, warianty, pilot i propozycje przyszłej rozbudowy są celowo wyłączone z tej twardej kontroli.
- Audyt nie nadpisuje zatwierdzonych danych. Korekta sprzecznych etapów pozostaje konieczna przed kolejnym eksportem.
- Nie zmieniano interfejsu ani konfiguracji Render/.env.

## Weryfikacja

`node TESTY_V5_14_SCALE.mjs`

`node TESTY_V511_INTEGRITY.mjs`

**Ograniczenia:** Jest to kontrola wybranych, jednoznacznych sformułowań dotyczących urządzeń, a nie pełny semantyczny audyt wszystkich kosztów i obietnic. Nie implementuje automatycznego przepisywania raportu przez AI — zmiany liczb bez przeliczenia finansów byłyby niebezpieczne.
