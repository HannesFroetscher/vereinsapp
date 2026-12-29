-- AP-3.1: Plätze, Buchungen im 15-Minuten-Raster, Freigabefenster
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('a1000000-0000-0000-0000-000000000001', 't1@fld.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000002', 't2@fld.test', '{"full_name":"Trainer Zwei"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000003', 'ad@fld.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a1000000-0000-0000-0000-000000000003';
insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('b1000000-0000-0000-0000-000000000001', 'Feld-Test', '2030-07-01', '2031-06-30', false);
insert into public.teams (id, season_id, name)
values
  ('c1000000-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-000000000001', 'Team A'),
  ('c1000000-0000-0000-0000-00000000000b', 'b1000000-0000-0000-0000-000000000001', 'Team B'),
  ('c1000000-0000-0000-0000-00000000000c', 'b1000000-0000-0000-0000-000000000001', 'Team C');
insert into public.team_trainers (team_id, profile_id)
values
  ('c1000000-0000-0000-0000-00000000000a', 'a1000000-0000-0000-0000-000000000001'),
  ('c1000000-0000-0000-0000-00000000000b', 'a1000000-0000-0000-0000-000000000002');
insert into public.venues (id, name) values ('f1000000-0000-0000-0000-000000000001', 'Testanlage');
insert into public.fields (id, venue_id, name, short_name, full_field_key)
values
  ('f2000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Platz Nord', 'P Nord', 'test'),
  ('f2000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'Platz Süd', 'P Süd', 'test');
-- Testwoche
-- Woche ab Montag 2030-09-02 ist geöffnet, die Woche ab 2030-09-09 nicht
insert into public.field_open_weeks (week_start) values ('2030-09-02');
insert into public.events (id, team_id, type, starts_at)
values ('e1000000-0000-0000-0000-00000000000b', 'c1000000-0000-0000-0000-00000000000b', 'training', '2030-09-03 17:00+02');
-- Spiel von Team A (vom Admin vergeben): Trainer darf es nicht löschen
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind)
values ('f3000000-0000-0000-0000-0000000000a9', 'f2000000-0000-0000-0000-000000000002', '2030-09-05', '10:00', '12:00', 'c1000000-0000-0000-0000-00000000000a', 'spiel');
-- Team B belegt 18:30–19:30 (mit Puffer ab 18:15)
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id)
values ('f3000000-0000-0000-0000-00000000000b', 'f2000000-0000-0000-0000-000000000001', '2030-09-02', '18:30', '19:30', 'c1000000-0000-0000-0000-00000000000b');

select ok(
  (select bool_and(relrowsecurity) from pg_class
    where relnamespace = 'public'::regnamespace
      and relname in ('venues', 'fields', 'field_bookings', 'field_open_weeks')),
  'RLS auf allen neuen Tabellen');

-- ---------- Trainer 1 (Team A) ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';

select is((select count(*)::int from public.fields where venue_id = 'f1000000-0000-0000-0000-000000000001'), 2, 'Trainer liest Plätze');
select is((select count(*)::int from public.field_bookings where date = '2030-09-02'), 1, 'Trainer liest fremde Buchungen');
delete from public.field_bookings where id = 'f3000000-0000-0000-0000-0000000000a9';
select is((select count(*)::int from public.field_bookings where id = 'f3000000-0000-0000-0000-0000000000a9'), 1, 'Trainer löscht kein vom Admin vergebenes Spiel');
select throws_ok(
  $$ insert into public.fields (venue_id, name, short_name) values ('f1000000-0000-0000-0000-000000000001', 'X', 'X') $$,
  '42501', null, 'Trainer legt keinen Platz an');
select throws_ok(
  $$ insert into public.field_open_weeks (week_start) values ('2030-09-09') $$,
  '42501', null, 'Trainer öffnet keine Woche');
select lives_ok(
  $$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, cabin)
     values ('f3000000-0000-0000-0000-00000000000a', 'f2000000-0000-0000-0000-000000000001', '2030-09-02', '16:30', '18:00', 'c1000000-0000-0000-0000-00000000000a', '2') $$,
  'Trainer bucht freies Kästchen in geöffneter Woche');
select lives_ok(
  $$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id)
     values ('f3000000-0000-0000-0000-0000000000c1', 'f2000000-0000-0000-0000-000000000001', '2030-09-02', '18:15', '18:45', 'c1000000-0000-0000-0000-00000000000a') $$,
  'Trainer darf belegtes Kästchen buchen (geteilt, App weist darauf hin)');
delete from public.field_bookings where id = 'f3000000-0000-0000-0000-0000000000c1';
select lives_ok(
  $$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, is_request)
     values ('f3000000-0000-0000-0000-0000000000c2', 'f2000000-0000-0000-0000-000000000002', '2030-09-10', '17:00', '18:00', 'c1000000-0000-0000-0000-00000000000a', true) $$,
  'Trainer trägt in geschlossener Woche einen Wunsch ein');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id)
     values ('f2000000-0000-0000-0000-000000000002', '2030-09-10', '17:00', '18:00', 'c1000000-0000-0000-0000-00000000000a') $$,
  'P0001', 'Die Feldbuchung für diesen Zeitraum ist noch nicht freigegeben – bitte als Wunsch eintragen', 'Trainer bucht nicht fest in einer geschlossenen Woche');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id)
     values ('f2000000-0000-0000-0000-000000000001', '2030-09-02', '19:45', '20:00', 'c1000000-0000-0000-0000-00000000000b') $$,
  '42501', null, 'Trainer bucht nicht für fremde Mannschaft');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
     values ('f2000000-0000-0000-0000-000000000001', '2030-09-02', '19:45', '20:00', 'c1000000-0000-0000-0000-00000000000a', 'sonstiges') $$,
  'P0001', 'Trainer können nur Trainings und Spiele buchen – anderes bitte als Wunsch eintragen', 'Trainer bucht Sonstiges nicht fest');
update public.field_bookings set cabin = '9' where id = 'f3000000-0000-0000-0000-00000000000a';
select is((select cabin from public.field_bookings where id = 'f3000000-0000-0000-0000-00000000000a'), '2', 'Trainer ändert keine Buchung (nur löschen und neu buchen)');
select lives_ok(
  $$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, with_buffer)
     values ('f3000000-0000-0000-0000-0000000000a2', 'f2000000-0000-0000-0000-000000000001', '2030-09-02', '19:45', '20:00', 'c1000000-0000-0000-0000-00000000000a', false) $$,
  'Trainer bucht ohne Puffer-Angabe');
select is((select with_buffer from public.field_bookings where id = 'f3000000-0000-0000-0000-0000000000a2'), true, 'Puffer wird für Trainer erzwungen');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, event_id)
     values ('f2000000-0000-0000-0000-000000000001', '2030-09-03', '17:00', '18:00', 'c1000000-0000-0000-0000-00000000000a', 'e1000000-0000-0000-0000-00000000000b') $$,
  'P0001', null, 'Termin einer fremden Mannschaft nicht verknüpfbar');
delete from public.field_bookings where id = 'f3000000-0000-0000-0000-00000000000b';
select is((select count(*)::int from public.field_bookings where id = 'f3000000-0000-0000-0000-00000000000b'), 1, 'Fremde Buchung bleibt');
delete from public.field_bookings where id = 'f3000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from public.field_bookings where id = 'f3000000-0000-0000-0000-00000000000a'), 0, 'Eigene Buchung gelöscht');

-- ---------- Admin ----------
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id)
     values ('f2000000-0000-0000-0000-000000000001', '2030-09-02', '18:30', '19:30', 'c1000000-0000-0000-0000-00000000000a') $$,
  'Admin teilt belegten Platz');
select lives_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id)
     values ('f2000000-0000-0000-0000-000000000001', '2030-09-02', '19:00', '20:00', 'c1000000-0000-0000-0000-00000000000c') $$,
  'Admin legt dritte Mannschaft auf denselben Platz');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id)
     values ('f2000000-0000-0000-0000-000000000001', '2030-09-02', '19:00', '19:30', 'c1000000-0000-0000-0000-00000000000b') $$,
  'P0001', 'Platz ist bereits von drei Mannschaften belegt', 'Höchstens drei Mannschaften je Platz');
select lives_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
     values ('f2000000-0000-0000-0000-000000000002', '2030-09-02', '10:00', '12:00', 'c1000000-0000-0000-0000-00000000000c', 'spiel') $$,
  'Admin bucht Spiel ohne Freigabe');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, kind)
     values ('f2000000-0000-0000-0000-000000000002', '2030-09-02', '11:00', '13:00', 'sperre') $$,
  'P0001', 'Platz ist in dieser Zeit gesperrt oder belegt', 'Sperre nicht über bestehende Buchung');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id)
     values ('f2000000-0000-0000-0000-000000000002', '2030-09-02', '17:10', '18:00', 'c1000000-0000-0000-0000-00000000000c') $$,
  '23514', null, 'Nur 15-Minuten-Raster');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time)
     values ('f2000000-0000-0000-0000-000000000002', '2030-09-02', '17:00', '18:00') $$,
  '23514', null, 'Training braucht eine Mannschaft');

select * from finish();
rollback;
