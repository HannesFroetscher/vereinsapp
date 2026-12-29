-- Umfassende Szenarien: Doppelbuchungen (Bus, Feld), Ändern und Löschen mit Abhängigkeiten,
-- Rechte zwischen Trainern verschiedener Mannschaften.
begin;
select plan(39);

-- Testdaten (Seed-/Admin-Pfad ohne JWT)
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2600000-0000-0000-0000-000000000001', 'ta@cx.test', '{"full_name":"TA"}', 'authenticated', 'authenticated'),
  ('a2600000-0000-0000-0000-000000000002', 'tb@cx.test', '{"full_name":"TB"}', 'authenticated', 'authenticated'),
  ('a2600000-0000-0000-0000-000000000003', 'ad@cx.test', '{"full_name":"AD"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a2600000-0000-0000-0000-000000000003';
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a2600000-0000-0000-0000-0000000000aa', 'pgTAP Szenarien', '2095-07-01', '2096-06-30');
insert into public.teams (id, season_id, name) values
  ('a2600000-0000-0000-0000-000000000011', 'a2600000-0000-0000-0000-0000000000aa', 'Szen A'),
  ('a2600000-0000-0000-0000-000000000012', 'a2600000-0000-0000-0000-0000000000aa', 'Szen B'),
  ('a2600000-0000-0000-0000-000000000013', 'a2600000-0000-0000-0000-0000000000aa', 'Szen C'),
  ('a2600000-0000-0000-0000-000000000014', 'a2600000-0000-0000-0000-0000000000aa', 'Szen D');
insert into public.team_trainers (team_id, profile_id) values
  ('a2600000-0000-0000-0000-000000000011', 'a2600000-0000-0000-0000-000000000001'),
  ('a2600000-0000-0000-0000-000000000012', 'a2600000-0000-0000-0000-000000000002');
insert into public.venues (id, name, sort_order) values ('a2600000-0000-0000-0000-0000000000f0', 'Szen Platzanlage', 99);
insert into public.fields (id, venue_id, name, short_name, surface, sort_order) values
  ('a2600000-0000-0000-0000-0000000000f1', 'a2600000-0000-0000-0000-0000000000f0', 'Szen Feld 1', 'SF1', 'kunstrasen', 1),
  ('a2600000-0000-0000-0000-0000000000f2', 'a2600000-0000-0000-0000-0000000000f0', 'Szen Feld 2', 'SF2', 'naturrasen', 2);
insert into public.buses (id, name, seats) values
  ('a2600000-0000-0000-0000-0000000000b1', 'Szen Bus 1', 9),
  ('a2600000-0000-0000-0000-0000000000b2', 'Szen Bus 2', 9);
-- Woche ab Montag 2095-09-05 für Trainer geöffnet
insert into public.field_open_weeks (week_start) values ('2095-09-05');
insert into public.events (id, team_id, type, starts_at, ends_at, is_home, opponent) values
  ('a2600000-0000-0000-0000-0000000000e1', 'a2600000-0000-0000-0000-000000000011', 'meisterschaft', '2095-09-10 13:00+00', '2095-09-10 15:00+00', false, 'Gegner 1'),
  ('a2600000-0000-0000-0000-0000000000e2', 'a2600000-0000-0000-0000-000000000012', 'meisterschaft', '2095-09-10 14:00+00', '2095-09-10 16:00+00', false, 'Gegner 2'),
  ('a2600000-0000-0000-0000-0000000000e3', 'a2600000-0000-0000-0000-000000000011', 'training', '2095-09-06 15:00+00', '2095-09-06 16:30+00', null, null);
insert into public.club_events (id, title, kind, starts_at) values
  ('a2600000-0000-0000-0000-0000000000c1', 'Szen Ausflug', 'veranstaltung', '2095-09-10 08:00+00');

-- ===== Bus =====
set local role authenticated;
set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ insert into public.bus_trips (id, bus_id, event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000d1', 'a2600000-0000-0000-0000-0000000000b1', 'a2600000-0000-0000-0000-0000000000e1', '2095-09-10 11:30+00', '2095-09-10 17:00+00') $$,
  'Trainer A bucht Bus 1 für sein Auswärtsspiel');
set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok($$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000b1', 'a2600000-0000-0000-0000-0000000000e2', '2095-09-10 12:30+00', '2095-09-10 18:00+00') $$,
  'P0001', 'Bus ist in dieser Zeit schon unterwegs', 'Trainer B: Bus 1 zur selben Zeit abgelehnt');
select lives_ok($$ insert into public.bus_trips (id, bus_id, event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000d2', 'a2600000-0000-0000-0000-0000000000b2', 'a2600000-0000-0000-0000-0000000000e2', '2095-09-10 12:30+00', '2095-09-10 18:00+00') $$,
  'Trainer B nimmt Bus 2');
select lives_ok($$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000b1', 'a2600000-0000-0000-0000-0000000000e2', '2095-09-10 17:00+00', '2095-09-10 19:00+00') $$,
  'Anschlussfahrt direkt nach Rückkehr erlaubt');
select throws_ok($$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000b1', 'a2600000-0000-0000-0000-0000000000e1', '2095-09-11 10:00+00', '2095-09-11 12:00+00') $$,
  '42501', null, 'Trainer B bucht keinen Bus für fremde Mannschaft');
select throws_ok($$ insert into public.bus_trips (bus_id, club_event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000b2', 'a2600000-0000-0000-0000-0000000000c1', '2095-09-11 10:00+00', '2095-09-11 12:00+00') $$,
  '42501', null, 'Trainer bucht keinen Bus für Vereinstermin');
select throws_ok($$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000b2', 'a2600000-0000-0000-0000-0000000000e2', '2095-09-12 12:00+00', '2095-09-12 11:00+00') $$,
  '23514', null, 'Rückkehr vor Abfahrt abgelehnt');
update public.bus_trips set depart_at = '2095-09-10 08:00+00' where id = 'a2600000-0000-0000-0000-0000000000d1';
select is((select depart_at from public.bus_trips where id = 'a2600000-0000-0000-0000-0000000000d1'), '2095-09-10 11:30+00'::timestamptz,
  'Trainer B ändert keine fremde Fahrt');

set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok($$ insert into public.bus_trips (bus_id, club_event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000b1', 'a2600000-0000-0000-0000-0000000000c1', '2095-09-10 07:00+00', '2095-09-10 12:00+00') $$,
  'P0001', 'Bus ist in dieser Zeit schon unterwegs', 'Admin: Vereinstermin-Bus kollidiert mit Mannschaftsfahrt');
select lives_ok($$ insert into public.bus_trips (id, bus_id, club_event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000d3', 'a2600000-0000-0000-0000-0000000000b1', 'a2600000-0000-0000-0000-0000000000c1', '2095-09-10 06:00+00', '2095-09-10 11:30+00') $$,
  'Admin: Vereinstermin-Bus davor passt');
select throws_ok($$ update public.bus_trips set return_at = '2095-09-10 12:00+00' where id = 'a2600000-0000-0000-0000-0000000000d3' $$,
  'P0001', 'Bus ist in dieser Zeit schon unterwegs', 'Verlängern in eine andere Fahrt hinein abgelehnt');
select throws_ok($$ insert into public.bus_trips (bus_id, club_event_id, depart_at, return_at)
  values ('a2600000-0000-0000-0000-0000000000b1', 'a2600000-0000-0000-0000-0000000000c1', '2095-09-20 06:00+00', '2095-09-20 07:00+00') $$,
  '23505', null, 'Derselbe Bus nicht zweimal für denselben Vereinstermin');

-- ===== Feld =====
set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind, event_id)
  values ('a2600000-0000-0000-0000-0000000000a1', 'a2600000-0000-0000-0000-0000000000f1', '2095-09-06', '17:00', '18:30', 'a2600000-0000-0000-0000-000000000011', 'training', 'a2600000-0000-0000-0000-0000000000e3') $$,
  'Trainer A bucht Training in geöffneter Woche');
set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000002","role":"authenticated"}';
select lives_ok($$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000a9', 'a2600000-0000-0000-0000-0000000000f1', '2095-09-06', '18:00', '19:00', 'a2600000-0000-0000-0000-000000000012', 'training') $$,
  'Trainer B: überlappend erlaubt (geteilt, mit Hinweis in der App)');
delete from public.field_bookings where id = 'a2600000-0000-0000-0000-0000000000a9';
select lives_ok($$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind, is_request)
  values ('a2600000-0000-0000-0000-0000000000a8', 'a2600000-0000-0000-0000-0000000000f2', '2095-09-14', '17:00', '18:00', 'a2600000-0000-0000-0000-000000000012', 'training', true) $$,
  'Trainer B: Wunsch in geschlossener Woche');
select lives_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f1', '2095-09-06', '18:45', '20:00', 'a2600000-0000-0000-0000-000000000012', 'training') $$,
  'Trainer B: direkt danach (mit Puffer) erlaubt');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f2', '2095-09-06', '17:00', '18:00', 'a2600000-0000-0000-0000-000000000011', 'training') $$,
  '42501', null, 'Trainer B bucht nicht für fremde Mannschaft');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f2', '2095-09-13', '17:00', '18:00', 'a2600000-0000-0000-0000-000000000012', 'training') $$,
  'P0001', 'Die Feldbuchung für diesen Zeitraum ist noch nicht freigegeben – bitte als Wunsch eintragen', 'Trainer: feste Buchung in geschlossener Woche abgelehnt');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f2', '2095-09-06', '17:00', '18:00', 'a2600000-0000-0000-0000-000000000012', 'sonstiges') $$,
  'P0001', 'Trainer können nur Trainings und Spiele buchen – anderes bitte als Wunsch eintragen', 'Trainer bucht Sonstiges nicht fest');
delete from public.field_bookings where id = 'a2600000-0000-0000-0000-0000000000a1';
select is((select count(*)::int from public.field_bookings where id = 'a2600000-0000-0000-0000-0000000000a1'), 1,
  'Trainer B löscht keine fremde Buchung');

set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f1', '2095-09-06', '17:00', '18:30', 'a2600000-0000-0000-0000-000000000013', 'training') $$,
  'Admin: zweite Mannschaft auf demselben Platz (geteilt)');
select lives_ok($$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind, with_buffer, note)
  values ('a2600000-0000-0000-0000-0000000000a5', 'a2600000-0000-0000-0000-0000000000f1', '2095-09-06', '17:00', '18:00', null, 'sonstiges', false, 'Camp') $$,
  'Admin: dritte Belegung (Sonstiges) noch erlaubt');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f1', '2095-09-06', '17:30', '18:00', 'a2600000-0000-0000-0000-000000000014', 'training') $$,
  'P0001', 'Platz ist bereits von drei Mannschaften belegt', 'Admin: vierte Belegung abgelehnt');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f1', '2095-09-06', '17:30', '18:00', null, 'sperre') $$,
  'P0001', 'Platz ist in dieser Zeit gesperrt oder belegt', 'Sperre auf belegtem Platz abgelehnt');
insert into public.field_unavailable (field_id, date) values ('a2600000-0000-0000-0000-0000000000f2', '2095-09-07');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f2', '2095-09-07', '17:00', '18:00', 'a2600000-0000-0000-0000-000000000013', 'training') $$,
  'P0001', null, 'Nicht bespielbarer Platz: auch Admin kann nicht buchen');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind, event_id)
  values ('a2600000-0000-0000-0000-0000000000f2', '2095-09-08', '17:00', '18:00', 'a2600000-0000-0000-0000-000000000013', 'training', 'a2600000-0000-0000-0000-0000000000e1') $$,
  'P0001', 'Der Termin gehört nicht zu dieser Mannschaft', 'Buchung mit fremdem Termin verknüpfen abgelehnt');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2600000-0000-0000-0000-0000000000f2', '2095-09-08', '18:00', '17:00', 'a2600000-0000-0000-0000-000000000013', 'training') $$,
  '23514', null, 'Ende vor Beginn abgelehnt');

-- ===== Termin verschieben: Platz und Bus ziehen mit =====
update public.events set starts_at = '2095-09-06 16:00+00', ends_at = '2095-09-06 17:30+00'
  where id = 'a2600000-0000-0000-0000-0000000000e3';
select is((select start_time::text || '-' || end_time::text from public.field_bookings where id = 'a2600000-0000-0000-0000-0000000000a1'),
  '18:00:00-19:30:00', 'Termin eine Stunde später → Platzbuchung zieht mit');
select is((select depart_at from public.bus_trips where id = 'a2600000-0000-0000-0000-0000000000d1'), '2095-09-10 11:30+00'::timestamptz,
  'Bus bleibt, solange sich der Termin nicht bewegt');
update public.events set starts_at = '2095-09-10 13:30+00'
  where id = 'a2600000-0000-0000-0000-0000000000e1';
select is((select depart_at from public.bus_trips where id = 'a2600000-0000-0000-0000-0000000000d1'), '2095-09-10 12:00+00'::timestamptz,
  'Spiel 30 Minuten später (Ende gleich) → Busabfahrt zieht mit, Rückkehr bleibt');
select throws_ok($$ update public.events set ends_at = '2095-09-10 15:30+00' where id = 'a2600000-0000-0000-0000-0000000000e1' $$,
  'P0001', 'Termin nicht verschoben: Bus ist in dieser Zeit schon unterwegs', 'Spätere Rückkehr kollidiert mit Anschlussfahrt → abgelehnt');
select throws_ok($$ update public.events set starts_at = '2095-09-10 10:00+00', ends_at = '2095-09-10 12:00+00'
  where id = 'a2600000-0000-0000-0000-0000000000e1' $$,
  'P0001', 'Termin nicht verschoben: Bus ist in dieser Zeit schon unterwegs', 'Verschieben in eine andere Busfahrt hinein wird abgelehnt');
select is((select starts_at from public.events where id = 'a2600000-0000-0000-0000-0000000000e1'), '2095-09-10 13:30+00'::timestamptz,
  'Abgelehntes Verschieben lässt den Termin unverändert');
-- Trainer A verschiebt sein Training auf den nächsten Tag (Woche offen, Platz frei)
set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ update public.events set starts_at = '2095-09-07 16:00+00', ends_at = '2095-09-07 17:30+00'
  where id = 'a2600000-0000-0000-0000-0000000000e3' $$, 'Trainer verschiebt eigenes Training auf einen anderen Tag');
select is((select date::text || ' ' || start_time::text from public.field_bookings where id = 'a2600000-0000-0000-0000-0000000000a1'),
  '2095-09-07 18:00:00', 'Buchung wandert auf den neuen Tag');
select lives_ok($$ update public.events set starts_at = '2095-09-06 16:00+00', ends_at = '2095-09-06 17:30+00'
  where id = 'a2600000-0000-0000-0000-0000000000e3' $$,
  'Zurück auf den belegten Platz: erlaubt (geteilt), höchstens drei Belegungen');
set local request.jwt.claims to '{"sub":"a2600000-0000-0000-0000-000000000003","role":"authenticated"}';

-- ===== Löschen mit Abhängigkeiten =====
delete from public.events where id = 'a2600000-0000-0000-0000-0000000000e1';
select is((select count(*)::int from public.bus_trips where event_id = 'a2600000-0000-0000-0000-0000000000e1'), 0, 'Spiel gelöscht → Busfahrt gelöscht');
delete from public.club_events where id = 'a2600000-0000-0000-0000-0000000000c1';
select is((select count(*)::int from public.bus_trips where id = 'a2600000-0000-0000-0000-0000000000d3'), 0, 'Vereinstermin gelöscht → Busfahrt gelöscht');
delete from public.teams where id = 'a2600000-0000-0000-0000-000000000011';
select is((select count(*)::int from public.field_bookings where team_id = 'a2600000-0000-0000-0000-000000000011'), 0, 'Mannschaft gelöscht → ihre Buchungen weg');

select * from finish();
rollback;
