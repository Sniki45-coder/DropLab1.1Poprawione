# CHANGELOG V5.18.1 — FIX ANIMACJI LOTU KROPLI

## Naprawiony problem
W animacji wejściowej występowały dwa błędy:
1. Docelowa kropla w logo nagłówka była już widoczna, gdy animowana kropla jeszcze leciała.
2. Lecąca kropla wizualnie nie zgrywała się z rozmiarem tej docelowej przy lądowaniu.

## Poprawki
- Dodano klasę ukrywającą docelowe logo podczas lotu (`ui-logo-hidden`).
- Docelowa kropla pojawia się dopiero po zakończeniu animacji przelotu.
- Dopracowano keyframes lotu: łagodniejszy tor, subtelny overshoot i dokładniejsze zakończenie na pozycji oraz skali logo nagłówka.
- Zachowano cały wcześniejszy efekt intro i resztę animacji strony.

## Zmienione pliki
- `portal.mjs`
- `landing.css`
