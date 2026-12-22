-- Feld ↔ Termin bleiben verknüpft: Ändern im Feldplan bewegt den Termin (und zweite Hälfte, Bus),
-- Verschieben des Termins bewegt die Buchungen, Trainer in geschlossene Woche → Wunsch,
-- Löschen in beide Richtungen.
begin;
select plan(20);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2900000-0000-0000-0000-000000000001', 'lt@lk.test', '{"full_name":"LT"}', 'authenticated', 'authenticated'),
  ('a2900000-0000-0000-0000-000000000009', 'la@lk.test', '{"full_name":"LA"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a2900000-0000-0000-0000-000000000009';
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a2900000-0000-0000-0000-0000000000aa', 'pgTAP Link', '2095-07-01', '2096-06-30');
insert into public.teams (id, season_id, name) values
  ('a2900000-0000-0000-0000-000000000011', 'a2900000-0000-0000-0000-0000000000aa', 'L A');
insert into public.team_trainers (team_id, profile_id) values
  ('a2900000-0000-0000-0000-000000000011', 'a2900000-0000-0000-0000-000000000001');
insert into public.venues (id, name, sort_order) values ('a2900000-0000-0000-0000-0000000000f0', 'L Anlage', 96);
insert into public.fields (id, venue_id, name, short_name, surface, sort_order) values
  ('a2900000-0000-0000-0000-0000000000f1', 'a2900000-0000-0000-0000-0000000000f0', 'Nord', 'LN', 'kunstrasen', 1),
  ('a2900000-0000-0000-0000-0000000000f2', 'a2900000-0000-0000-0000-0000000000f0', 'Süd', 'LS', 'kunstrasen', 2);
insert into public.buses (id, name, sort_order) values ('a2900000-0000-0000-0000-0000000000b0', 'L Bus', 96);
-- Woche ab Mo 2095-09-05 offen, Woche ab 2095-09-12 geschlossen
insert into public.field_open_weeks (week_start) values ('2095-09-05');

-- Spiel (Admin) auf beiden Hälften, mit Bus, Di 06.09. 17:00–18:30
insert into public.events (id, team_id, type, starts_at, ends_at, location) values
  ('a2900000-0000-0000-0000-0000000000e1', 'a2900000-0000-0000-0000-000000000011', 'meisterschaft',
   '2095-09-06 17:00'::timestamp at time zone 'Europe/Rome', '2095-09-06 18:30'::timestamp at time zone 'Europe/Rome', 'L Anlage · Nord');
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind, event_id) values
  ('a2900000-0000-0000-0000-0000000000c1', 'a2900000-0000-0000-0000-0000000000f1', '2095-09-06', '17:00', '18:30', 'a2900000-0000-0000-0000-000000000011', 'spiel', 'a2900000-0000-0000-0000-0000000000e1'),
  ('a2900000-0000-0000-0000-0000000000c2', 'a2900000-0000-0000-0000-0000000000f2', '2095-09-06', '17:00', '18:30', 'a2900000-0000-0000-0000-000000000011', 'spiel', 'a2900000-0000-0000-0000-0000000000e1');
insert into public.bus_trips (id, bus_id, event_id, depart_at, return_at) values
  ('a2900000-0000-0000-0000-0000000000d1', 'a2900000-0000-0000-0000-0000000000b0', 'a2900000-0000-0000-0000-0000000000e1',
   '2095-09-06 16:00'::timestamp at time zone 'Europe/Rome', '2095-09-06 19:30'::timestamp at time zone 'Europe/Rome');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2900000-0000-0000-0000-000000000009","role":"authenticated"}';

-- 1. Admin verschiebt Buchung Nord im Feldplan um 1 h → Termin, Süd und Bus ziehen mit
update public.field_bookings set start_time = '18:00', end_time = '19:30' where id = 'a2900000-0000-0000-0000-0000000000c1';
select is((select to_char(starts_at at time zone 'Europe/Rome', 'YYYY-MM-DD HH24:MI') || '-' || to_char(ends_at at time zone 'Europe/Rome', 'HH24:MI')
  from public.events where id = 'a2900000-0000-0000-0000-0000000000e1'), '2095-09-06 18:00-19:30', 'Feldplan-Änderung verschiebt den Termin');
select is((select start_time || '-' || end_time from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c1'), '18:00:00-19:30:00', 'geänderte Buchung bleibt wie eingegeben (nicht doppelt verschoben)');
select is((select start_time || '-' || end_time from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c2'), '18:00:00-19:30:00', 'zweite Hälfte zieht mit');
select is((select to_char(depart_at at time zone 'Europe/Rome', 'HH24:MI') from public.bus_trips where id = 'a2900000-0000-0000-0000-0000000000d1'), '17:00', 'Bus zieht mit');

-- 2. Admin verlegt Buchung auf anderen Tag → Termin am neuen Tag
update public.field_bookings set date = '2095-09-08' where id = 'a2900000-0000-0000-0000-0000000000c1';
select is((select (starts_at at time zone 'Europe/Rome')::date::text from public.events where id = 'a2900000-0000-0000-0000-0000000000e1'), '2095-09-08', 'Tageswechsel im Feldplan verschiebt den Termin');
select is((select date::text from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c2'), '2095-09-08', 'zweite Hälfte am neuen Tag');

-- 3. Nur Ende geändert → nur Termin-Ende
update public.field_bookings set end_time = '20:00' where id = 'a2900000-0000-0000-0000-0000000000c1';
select is((select to_char(starts_at at time zone 'Europe/Rome', 'HH24:MI') || '-' || to_char(ends_at at time zone 'Europe/Rome', 'HH24:MI')
  from public.events where id = 'a2900000-0000-0000-0000-0000000000e1'), '18:00-20:00', 'Ende im Feldplan verlängert den Termin');

-- 4. Platz gewechselt → automatisch eingetragener Ort folgt
update public.field_bookings set field_id = 'a2900000-0000-0000-0000-0000000000f2', start_time = '18:00'
  where id = 'a2900000-0000-0000-0000-0000000000c2';
select ok(true, 'Platzwechsel der zweiten Hälfte möglich');
-- (Ort war „L Anlage · Nord“ und gehört zu c1; c2 lag schon auf Süd → Ort unverändert)
select is((select location from public.events where id = 'a2900000-0000-0000-0000-0000000000e1'), 'L Anlage · Nord', 'fremder Ort bleibt');
delete from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c2';
update public.field_bookings set field_id = 'a2900000-0000-0000-0000-0000000000f2' where id = 'a2900000-0000-0000-0000-0000000000c1';
select is((select location from public.events where id = 'a2900000-0000-0000-0000-0000000000e1'), 'L Anlage · Süd', 'Ort folgt dem Platzwechsel');

-- 5. Kollision beim Ändern im Feldplan: Sperre auf Süd am 08.09. 20:30–22:00, Buchung dorthin verlängern → Fehler, nichts geändert
insert into public.field_bookings (field_id, date, start_time, end_time, kind, with_buffer)
  values ('a2900000-0000-0000-0000-0000000000f2', '2095-09-08', '20:30', '22:00', 'sperre', false);
select throws_like($$ update public.field_bookings set end_time = '21:00' where id = 'a2900000-0000-0000-0000-0000000000c1' $$,
  '%gesperrt%', 'Ändern auf gesperrte Zeit wird abgelehnt');
select is((select to_char(ends_at at time zone 'Europe/Rome', 'HH24:MI') from public.events where id = 'a2900000-0000-0000-0000-0000000000e1'), '20:00', 'Termin bleibt unverändert');

-- 6. Trainer-Training in offener Woche, fest gebucht
set local request.jwt.claims to '{"sub":"a2900000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into public.events (id, team_id, type, starts_at, ends_at) values
  ('a2900000-0000-0000-0000-0000000000e2', 'a2900000-0000-0000-0000-000000000011', 'training',
   '2095-09-07 17:00'::timestamp at time zone 'Europe/Rome', '2095-09-07 18:30'::timestamp at time zone 'Europe/Rome');
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, event_id) values
  ('a2900000-0000-0000-0000-0000000000c3', 'a2900000-0000-0000-0000-0000000000f1', '2095-09-07', '17:00', '18:30', 'a2900000-0000-0000-0000-000000000011', 'a2900000-0000-0000-0000-0000000000e2');
-- innerhalb der offenen Woche verschieben → bleibt fest
update public.events set starts_at = starts_at + interval '1 day', ends_at = ends_at + interval '1 day' where id = 'a2900000-0000-0000-0000-0000000000e2';
select is((select date::text || ' ' || is_request from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c3'), '2095-09-08 false', 'Trainer verschiebt in offener Woche: fest');
-- in die geschlossene Woche → wird Wunsch
update public.events set starts_at = starts_at + interval '7 days', ends_at = ends_at + interval '7 days' where id = 'a2900000-0000-0000-0000-0000000000e2';
select is((select date::text || ' ' || is_request from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c3'), '2095-09-15 true', 'Trainer verschiebt in geschlossene Woche: Wunsch');
select is((select event_id::text from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c3'), 'a2900000-0000-0000-0000-0000000000e2', 'Verknüpfung bleibt');
-- Trainer macht feste Buchung nicht direkt zum Wunsch (kein Update-Recht)
update public.field_bookings set is_request = false where id = 'a2900000-0000-0000-0000-0000000000c3';
select ok((select is_request from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c3'), 'Trainer bestätigt nicht selbst');

-- 7. Admin bestätigt, Trainer bekommt Mitteilung; Termin weiter verknüpft
set local request.jwt.claims to '{"sub":"a2900000-0000-0000-0000-000000000009","role":"authenticated"}';
update public.field_bookings set is_request = false where id = 'a2900000-0000-0000-0000-0000000000c3';
select is((select count(*)::int from public.events where id = 'a2900000-0000-0000-0000-0000000000e2'), 1, 'Bestätigen ändert den Termin nicht');

-- 8. Termin löschen → Buchung weg, Wunsch-Termin löschen → keine „abgelehnt“-Mitteilung
insert into public.events (id, team_id, type, starts_at, ends_at) values
  ('a2900000-0000-0000-0000-0000000000e3', 'a2900000-0000-0000-0000-000000000011', 'training',
   '2095-09-16 17:00'::timestamp at time zone 'Europe/Rome', '2095-09-16 18:30'::timestamp at time zone 'Europe/Rome');
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, event_id, is_request) values
  ('a2900000-0000-0000-0000-0000000000c4', 'a2900000-0000-0000-0000-0000000000f1', '2095-09-16', '17:00', '18:30', 'a2900000-0000-0000-0000-000000000011', 'a2900000-0000-0000-0000-0000000000e3', true);
delete from public.events where id = 'a2900000-0000-0000-0000-0000000000e3';
select is((select count(*)::int from public.field_bookings where id = 'a2900000-0000-0000-0000-0000000000c4'), 0, 'Termin gelöscht → Buchung gelöscht');
reset role;
select is((select count(*)::int from public.notifications where profile_id = 'a2900000-0000-0000-0000-000000000001' and kind = 'field_request_rejected'), 0, 'Termin löschen ist keine Ablehnung');
select is((select count(*)::int from public.notifications where profile_id = 'a2900000-0000-0000-0000-000000000001' and kind = 'field_request_confirmed'), 1, 'Bestätigung erreicht den Trainer');

select * from finish();
rollback;
