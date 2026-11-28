# DROP LAB v5.15.1 — prywatny panel przyznawania kredytów

## Jak uruchomić (jednorazowo)

1. W Supabase → Authentication → Users znajdź swoje konto właściciela DROP LAB. Skopiuj jego **User UID** (UUID), nie adres e-mail ani hasło.
2. W istniejącej usłudze **Render → Environment → Add Environment Variable** ustaw:
   - `DROP_LAB_ADMIN_USER_ID` = skopiowany **User UID**.
3. Kliknij **Save and deploy** / ponownie wdroż usługę.
4. Zaloguj się do DROP LAB na konto o tym UID. Na ekranie **Moje projekty**, pod listą projektów, pojawi się sekcja **Kredyty dla testerów**.
5. Testerzy muszą najpierw założyć konto. Wpisz ich e-maile, po jednym w wierszu, ustaw liczbę kredytów i kliknij **Przyznaj kredyty**.

## Zabezpieczenia

- Serwer uwierzytelnia użytkownika przez Supabase Auth i sprawdza jego UID z `DROP_LAB_ADMIN_USER_ID` po stronie serwera. Inne konta otrzymują 403; sam widoczny formularz niczego nie zabezpiecza.
- Sekret Supabase pozostaje wyłącznie w backendzie, nie jest przesyłany do przeglądarki.
- Każde przyznanie kredytów jest rejestrowane w `dl_wallet_ledger` i używa unikalnego identyfikatora, aby ponowienie *tego samego żądania* nie dodało kredytów dwukrotnie.
- Maksymalnie 25 e-maili i 10 kredytów na osobę na jedno żądanie.
- Nie można przyznać kredytów na adres bez istniejącego konta w Supabase.
- Nie wymaga nowej migracji SQL ani kluczy Stripe.

## Wgrywanie na GitHub

- Paczka PATCH zawiera 5 zmodyfikowanych plików (`platform_api.mjs`, `portal.mjs`, `portal.html`, `platform.css`, `package.json`) i tę instrukcję. Wgraj do katalogu głównego repozytorium i zatwierdź nadpisanie.
- Paczka FULL zawiera wszystkie pliki projektu i tę poprawkę, jeżeli nie masz pewności co do wersji na GitHubie.
- **Nie wrzucaj kluczy API lub pliku `.env` do repozytorium.**

## Ważne

To narzędzie do zamkniętych testów, nie publiczny system darmowych kredytów. Przed produkcyjną sprzedażą konfigurację testową można wyłączyć przez usunięcie `DROP_LAB_ADMIN_USER_ID` z Render. Konfiguracja do płatności Stripe pozostaje niezależna.
