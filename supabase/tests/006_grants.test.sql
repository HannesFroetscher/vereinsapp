-- Tabellenrechte: authenticated und service_role dürfen die Tabellen ansprechen (Zeilen regelt RLS).
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);
select ok(has_table_privilege('authenticated', 'public.player_notes', 'INSERT'), 'authenticated darf player_notes ansprechen');
select ok(has_table_privilege('service_role', 'public.profiles', 'UPDATE'), 'service_role darf profiles ändern');
select ok(has_table_privilege('authenticated', 'public.player_attendance_stats', 'SELECT'), 'authenticated liest die Statistik');
select * from finish();
rollback;
