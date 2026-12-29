-- Platz eines Termins beim Bearbeiten ändern: fest/Wunsch je nach Rolle und Woche, Rechte,
-- Entfernen, keine „abgelehnt“-Mitteilung.
begin;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a3000000-0000-0000-0000-000000000001', 'ct@cf.test', '{"full_name":"CT"}', 'authenticated', 'authenticated'),
  ('a3000000-0000-0000-0000-000000000002', 'co@cf.test', '{"full_name":"CO"}', 'authenticated', 'authenticated'),
  ('a3000000-0000-0000-0000-000000000009', 'ca@cf.test', '{"full_name":"CA"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a3000000-0000-0000-0000-000000000009';
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a3000000-0000-0000-0000-0000000000aa', 'pgTAP Platzwechsel', '2094-07-01', '2095-06-30');
insert into public.teams (id, season_id, name) values
  ('a3000000-0000-0000-0000-000000000011', 'a3000000-0000-0000-0000-0000000000aa', 'C A');
insert into public.team_trainers (team_id, profile_id) values
  ('a3000000-0000-0000-0000-000000000011', 'a3000000-0000-0000-0000-000000000001');
insert into public.venues (id, name, sort_order) values ('a3000000-0000-0000-0000-0000000000f0', 'C Anlage', 95);
insert into public.fields (id, venue_id, name, short_name, surface, sort_order) values
  ('a3000000-0000-0000-0000-0000000000f1', 'a3000000-0000-0000-0000-0000000000f0', 'Eins', 'C1', 'kunstrasen', 1),
  ('a3000000-0000-0000-0000-0000000000f2', 'a3000000-0000-0000-0000-0000000000f0', 'Zwei', 'C2', 'kunstrasen', 2);
-- Woche ab Mo 2094-09-06 offen, ab 2094-09-13 nicht
insert into public.field_open_weeks (week_start) values ('2094-09-06');
insert into public.events (id, team_id, type, starts_at, ends_at) values
  ('a3000000-0000-0000-0000-0000000000e1', 'a3000000-0000-0000-0000-000000000011', 'training',
   '2094-09-07 17:00'::timestamp at time zone 'Europe/Rome', '2094-09-07 18:30'::timestamp at time zone 'Europe/Rome'),
  ('a3000000-0000-0000-0000-0000000000e2', 'a3000000-0000-0000-0000-000000000011', 'training',
   '2094-09-14 17:00'::timestamp at time zone 'Europe/Rome', '2094-09-14 18:30'::timestamp at time zone 'Europe/Rome'),
  ('a3000000-0000-0000-0000-0000000000e3', 'a3000000-0000-0000-0000-000000000011', 'meisterschaft',
   '2094-09-08 15:00'::timestamp at time zone 'Europe/Rome', '2094-09-08 17:00'::timestamp at time zone 'Europe/Rome');
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind, cabin, event_id, is_request) values
  ('a3000000-0000-0000-0000-0000000000b1', 'a3000000-0000-0000-0000-0000000000f1', '2094-09-07', '17:00', '18:30', 'a3000000-0000-0000-0000-000000000011', 'training', '3', 'a3000000-0000-0000-0000-0000000000e1', false),
  ('a3000000-0000-0000-0000-0000000000b2', 'a3000000-0000-0000-0000-0000000000f1', '2094-09-14', '17:00', '18:30', 'a3000000-0000-0000-0000-000000000011', 'training', null, 'a3000000-0000-0000-0000-0000000000e2', true);

set local role authenticated;
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000001","role":"authenticated"}';
-- offene Woche: Trainer wechselt Platz → fest auf Zwei, Kabine bleibt
select lives_ok($$ select public.change_event_field('a3000000-0000-0000-0000-0000000000e1', 'a3000000-0000-0000-0000-0000000000f2') $$, 'Trainer ändert Platz (offene Woche)');
select is((select field_id::text || ' ' || is_request || ' ' || cabin from public.field_bookings where event_id = 'a3000000-0000-0000-0000-0000000000e1'),
  'a3000000-0000-0000-0000-0000000000f2 false 3', 'fest auf neuem Platz, Kabine bleibt');
select is((select count(*)::int from public.field_bookings where event_id = 'a3000000-0000-0000-0000-0000000000e1'), 1, 'nur eine Buchung');
-- geschlossene Woche: Wunsch ändern → bleibt Wunsch
select lives_ok($$ select public.change_event_field('a3000000-0000-0000-0000-0000000000e2', 'a3000000-0000-0000-0000-0000000000f2') $$, 'Trainer ändert Wunsch-Platz');
select is((select field_id::text || ' ' || is_request from public.field_bookings where event_id = 'a3000000-0000-0000-0000-0000000000e2'),
  'a3000000-0000-0000-0000-0000000000f2 true', 'Wunsch auf neuem Platz');
-- Spiel ohne Platz, offene Woche: Trainer bucht fest (kind spiel)
select lives_ok($$ select public.change_event_field('a3000000-0000-0000-0000-0000000000e3', 'a3000000-0000-0000-0000-0000000000f1') $$, 'Trainer gibt Spiel einen Platz');
select is((select kind::text || ' ' || is_request from public.field_bookings where event_id = 'a3000000-0000-0000-0000-0000000000e3'), 'spiel false', 'Spiel-Platz fest');
-- Platz entfernen
select public.change_event_field('a3000000-0000-0000-0000-0000000000e3', null);
select is((select count(*)::int from public.field_bookings where event_id = 'a3000000-0000-0000-0000-0000000000e3'), 0, 'Platz entfernt');
-- fremder Trainer darf nicht
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok($$ select public.change_event_field('a3000000-0000-0000-0000-0000000000e1', 'a3000000-0000-0000-0000-0000000000f1') $$,
  'P0001', 'Nur Trainer der Mannschaft oder der Admin ändern den Platz', 'fremder Trainer abgelehnt');
-- Admin verschiebt Wunsch auf anderen Platz → fest, keine „abgelehnt“-Mitteilung
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000009","role":"authenticated"}';
select public.change_event_field('a3000000-0000-0000-0000-0000000000e2', 'a3000000-0000-0000-0000-0000000000f1');
select is((select field_id::text || ' ' || is_request from public.field_bookings where event_id = 'a3000000-0000-0000-0000-0000000000e2'),
  'a3000000-0000-0000-0000-0000000000f1 false', 'Admin: fest');
reset role;
select is((select count(*)::int from public.notifications where profile_id = 'a3000000-0000-0000-0000-000000000001' and kind = 'field_request_rejected'), 0, 'keine Ablehnungs-Mitteilung');

select * from finish();
rollback;
