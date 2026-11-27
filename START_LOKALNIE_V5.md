# DROP LAB v5.0 — lokalny test platformy

Nowa platforma jest dodatkiem do dotychczasowego kreatora 11 etapów. **Nie zastępuje go uproszczoną demonstracją.** Konto, kredyty i projekty działają z prawdziwą bazą Supabase; lokalny adres służy tylko do uruchomienia interfejsu.

## 1. Utwórz bazę Supabase

1. Załóż projekt w [Supabase](https://supabase.com/dashboard).
2. W **SQL Editor** wklej i uruchom zawartość `supabase/001_platform.sql`.
3. W **Project Settings → API Keys** odszukaj **Project URL**, **Publishable Key** i **Secret Key**. Secret key używaj **tylko na serwerze**; nigdy w kodzie przeglądarki ani na GitHubie.
4. W **Authentication → Providers** włącz `Email`; ustaw potwierdzanie adresu e-mail (zalecane).
5. W **Authentication → URL Configuration** dodaj redirect `http://localhost:8765/**` oraz właściwy adres produkcyjny, gdy już będzie znany.

### Logowanie Google

1. W [Google Cloud Console](https://console.cloud.google.com/) utwórz projekt OAuth dla aplikacji internetowej (ekran zgody i Client ID / Client Secret).
2. W Google OAuth wpisz **Authorized redirect URI** z panelu Supabase: `https://TWOJ-PROJEKT.supabase.co/auth/v1/callback` (to jest callback Supabase, **nie** adres lokalnej strony).
3. W Supabase **Authentication → Providers → Google** włącz Google i wklej Client ID i Client Secret.
4. W Supabase Authentication → URL Configuration zezwól na `http://localhost:8765/**` jako adres końcowego przekierowania.

## 2. Uruchom aplikację

1. Skopiuj `.env.example` do `.env` w głównym folderze.
2. Uzupełnij:

```env
DROP_LAB_PLATFORM=1
PORT=8765
SUPABASE_URL=https://twoj-projekt.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
DROP_LAB_DEV_CREDITS=1
DROP_LAB_APP_URL=http://localhost:8765
```

3. Uruchom `node server.mjs` (Node.js 22+).
4. Otwórz **http://localhost:8765/**.
5. Utwórz konto przez e-mail, potwierdź adres albo użyj Google. Na panelu kliknij **+ Kredyt testowy (lokalnie)**. Rozpocznij nowy projekt i przejdź do edytora.
6. Sprawdź: zapisz odpowiedź → zamknij kartę → zaloguj się ponownie → **Moje projekty → Kontynuuj**. Na drugim urządzeniu użyj tego samego konta w tej samej bazie Supabase po uruchomieniu serwera pod adresem dostępnym z obu urządzeń.

**Uwaga:** kredyty testowe są blokowane przez kod na Renderze i w trybie produkcyjnym. Przed publikacją ustaw `DROP_LAB_DEV_CREDITS=0`.

## 3. Trzy modele AI

Pozostały bez zmian: Gemini, OpenRouter i Groq. Klucze `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `TAVILY_API_KEY` wpisz w `.env` serwera lokalnego. Jeśli nie ma kluczy, część analiz będzie dostępna wyłącznie w trybie demonstracyjnym. Wszelkie wywołania płatnych API w trybie platformy wymagają zalogowania oraz projektu, który pochłonął 1 kredyt.

## 4. Płatności (osobny etap testowy)

System przygotowuje **Stripe Checkout** dla jednego kredytu. W Stripe Dashboard utwórz produkt i jednorazową cenę — np. zgodnie z ustaloną ceną DROP LAB. W `.env` ustaw:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_1_CREDIT=price_...
DROP_LAB_APP_URL=http://localhost:8765
```

Endpoint webhooka: `POST /api/platform/stripe/webhook`. Lokalnie trzeba dostarczyć webhooky Stripe do serwera (np. narzędziem testowym Stripe albo tunelem). Po zdarzeniu `checkout.session.completed` z opłaconą transakcją serwer **atomowo** dopisuje 1 kredyt. Wielokrotne otrzymanie tego samego zdarzenia nie przyzna go ponownie.

**Nie używaj prawdziwych płatności podczas pierwszych testów.** Merchant Stripe musi spełniać wymogi usługodawcy dotyczące wieku, tożsamości, firmy i rozliczeń.

## 5. Publikacja — co jest jeszcze do zrobienia

- Zweryfikować logowanie e-mail/Google z prawdziwą bazą; reset hasła i dostarczanie wiadomości (SMTP).
- Testować dwa urządzenia, dwie karty, konflikt wersji, rozłączenie internetu i wznawianie po awarii.
- Testować Stripe **w trybie testowym**: webhook, podwójne webhooki, nieudane płatności, zwroty oraz rozliczenie podatkowe.
- Włączyć niezawodny serwerowy eksport PDF na Renderze (wymaga sprawdzonej instalacji Chromium lub osobnej usługi PDF). Lokalnie Chromium / Edge / Chrome działa.
- Ustawić serwerowe limity kosztów API per konto/projekt, zabezpieczenia przed nadużyciami, monitoring oraz backupy.
- Przygotować politykę prywatności, regulamin, proces usuwania danych i obsługi klienta; sprawdzić wymagania prawne przed sprzedażą.
- W Renderze wyłączyć kredyty testowe i przejść na klucze Stripe LIVE dopiero po pełnych testach.

**Ta paczka jest funkcjonalnym MVP do testowania lokalnego, nie zweryfikowanym produkcyjnie sklepem.** Do testów kont nie potrzebujesz jeszcze Stripe, lecz potrzebujesz projektu Supabase.

## 6. Migracja starych zapisów

Poprzedni DROP LAB v4.6 zapisywał dane wyłącznie w pamięci przeglądarki. Te lokalne dane **nie przechodzą automatycznie** do nowego konta w Supabase. Nie usuwaj starej przeglądarki ani profilu, dopóki nie będziemy mieć osobnego importera.
