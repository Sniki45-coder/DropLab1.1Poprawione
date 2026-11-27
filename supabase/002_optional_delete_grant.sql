-- Opcjonalne: wykonaj wyłącznie, jeżeli usuwanie zwraca "permission denied for table dl_projects".
-- Uprawnienie dotyczy WYŁĄCZNIE roli serwerowej. Nie udzielaj go anon lub authenticated.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT DELETE ON TABLE public.dl_projects TO service_role;
NOTIFY pgrst, 'reload schema';
