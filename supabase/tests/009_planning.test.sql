-- AP-3b.1: Planung – Platzbelag/Priorität, nicht bespielbare Plätze, Trainingszeiten, Busse
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('a3000000-0000-0000-0000-000000000001', 't1@plan.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a3000000-0000-0000-0000-000000000003', 'ad@plan.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a3000000-0000-0000-0000-000000000003';
insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('b3000000-0000-0000-0000-000000000001', 'Plan-Test', '2030-07-01', '2031-06-30', false);
insert into public.teams (id, season_id, name)
values ('c3000000-0000-0000-0000-00000000000a', 'b3000000-0000-0000-0000-000000000001', 'Team A');
insert into public.team_trainers (team_id, profile_id)
values ('c3000000-0000-0000-0000-00000000000a', 'a3000000-0000-0000-0000-000000000001');
insert into public.venues (id, name) values ('f5000000-0000-0000-0000-000000000001', 'Planungsanlage');
insert into public.fields (id, venue_id, name, short_name)
values ('f6000000-0000-0000-0000-000000000001', 'f5000000-0000-0000-0000-000000000001', 'Kunstrasen Test', 'KR Test');
insert into public.field_open_weeks (week_start) values ('2030-10-07');
insert into public.events (id, team_id, type, starts_at)
values
  ('e3000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-00000000000a', 'meisterschaft', '2030-10-12 15:00+02'),
  ('e3000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-00000000000a', 'meisterschaft', '2030-10-12 16:00+02');
insert into public.teams (id, season_id, name)
values ('c3000000-0000-0000-0000-00000000000f', 'b3000000-0000-0000-0000-000000000001', 'Fremd');
insert into public.events (id, team_id, type, starts_at)
values ('e3000000-0000-0000-0000-00000000000f', 'c3000000-0000-0000-0000-00000000000f', 'meisterschaft', '2030-10-12 15:00+02');

select ok(
  (select bool_and(relrowsecurity) from pg_class
    where relnamespace = 'public'::regnamespace
      and relname in ('field_unavailable', 'team_training_slots', 'buses', 'bus_trips')),
  'RLS auf allen neuen Tabellen');
select is((select surface from public.fields where id = '51000000-0000-0000-0000-000000000003'), 'kunstrasen', 'Kunstrasen Nord hat Belag Kunstrasen');
select is(
  (select array_agg(name order by priority) from public.fields where venue_id = '50000000-0000-0000-0000-000000000001'),
  array['Kunstrasen Nord', 'Kunstrasen Süd', 'Naturrasen Süd', 'Naturrasen Nord'],
  'Mortin: Prioritäten KR Nord, KR Süd, NR Süd, NR Nord');
select is((select surface from public.fields where id = 'f6000000-0000-0000-0000-000000000001'), 'kunstrasen', 'Neuer Platz: Belag aus dem Namen');
select is((select count(*)::int from public.buses), 3, 'Drei Busse angelegt');

-- ---------- Trainer ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ insert into public.field_unavailable (field_id, date) values ('f6000000-0000-0000-0000-000000000001', '2030-10-08') $$,
  '42501', null, 'Trainer sperrt keinen Platz');
select throws_ok(
  $$ insert into public.team_training_slots (season_id, team_id, venue_id, weekday, start_time, end_time)
     values ('b3000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-00000000000a', 'f5000000-0000-0000-0000-000000000001', 2, '17:00', '18:30') $$,
  '42501', null, 'Trainer legt keine Trainingszeit an');
select throws_ok(
  $$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
     select id, 'e3000000-0000-0000-0000-00000000000f', '2030-10-12 12:00+02', '2030-10-12 19:00+02' from public.buses limit 1 $$,
  '42501', null, 'Trainer plant keinen Bus für eine fremde Mannschaft');
select is((select count(*)::int from public.buses), 3, 'Trainer liest Busse');
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, cabin, cabin_guest)
values ('f7000000-0000-0000-0000-000000000001', 'f6000000-0000-0000-0000-000000000001', '2030-10-07', '17:00', '18:30', 'c3000000-0000-0000-0000-00000000000a', '2', '4');
select is((select cabin_guest from public.field_bookings where id = 'f7000000-0000-0000-0000-000000000001'), null, 'Trainer setzt keine Gästekabine');

-- ---------- Admin ----------
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into public.field_unavailable (field_id, date, note) values ('f6000000-0000-0000-0000-000000000001', '2030-10-08', 'Schnee') $$,
  'Admin markiert Platz als nicht bespielbar');
select throws_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id)
     values ('f6000000-0000-0000-0000-000000000001', '2030-10-08', '17:00', '18:30', 'c3000000-0000-0000-0000-00000000000a') $$,
  'P0001', 'Platz ist an diesem Tag nicht bespielbar', 'Auch Admin bucht keinen gesperrten Platz');
insert into public.field_unavailable (field_id, date) values ('f6000000-0000-0000-0000-000000000001', '2030-10-07');
select lives_ok(
  $$ update public.field_bookings set cabin = '3' where id = 'f7000000-0000-0000-0000-000000000001' $$,
  'Kabine einer bestehenden Buchung auf gesperrtem Platz bleibt änderbar');
select throws_ok(
  $$ update public.field_bookings set date = '2030-10-08' where id = 'f7000000-0000-0000-0000-000000000001' $$,
  'P0001', 'Platz ist an diesem Tag nicht bespielbar', 'Verschieben auf gesperrten Tag abgelehnt');
select lives_ok(
  $$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind, cabin, cabin_guest)
     values ('f6000000-0000-0000-0000-000000000001', '2030-10-09', '15:00', '17:00', 'c3000000-0000-0000-0000-00000000000a', 'spiel', '2', '4') $$,
  'Heimspiel mit Gästekabine');
select lives_ok(
  $$ insert into public.team_training_slots (season_id, team_id, venue_id, weekday, start_time, end_time)
     values ('b3000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-00000000000a', 'f5000000-0000-0000-0000-000000000001', 2, '17:00', '18:30') $$,
  'Admin legt Trainingszeit an');
select throws_ok(
  $$ insert into public.team_training_slots (season_id, team_id, venue_id, weekday, start_time, end_time)
     values ('b3000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-00000000000a', 'f5000000-0000-0000-0000-000000000001', 8, '17:00', '18:30') $$,
  '23514', null, 'Wochentag nur 1–7');
select throws_ok(
  $$ insert into public.team_training_slots (season_id, team_id, venue_id, weekday, start_time, end_time)
     values ('b3000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-00000000000a', 'f5000000-0000-0000-0000-000000000001', 3, '18:30', '17:00') $$,
  '23514', null, 'Ende nach Beginn');
select lives_ok(
  $$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
     select id, 'e3000000-0000-0000-0000-000000000001', '2030-10-12 12:00+02', '2030-10-12 19:00+02' from public.buses order by sort_order limit 1 $$,
  'Admin plant Bus für Auswärtsspiel');
select throws_ok(
  $$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
     select id, 'e3000000-0000-0000-0000-000000000002', '2030-10-12 14:00+02', '2030-10-12 20:00+02' from public.buses order by sort_order limit 1 $$,
  'P0001', 'Bus ist in dieser Zeit schon unterwegs', 'Derselbe Bus nicht doppelt');
select lives_ok(
  $$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
     select id, 'e3000000-0000-0000-0000-000000000002', '2030-10-12 14:00+02', '2030-10-12 20:00+02' from public.buses order by sort_order offset 1 limit 1 $$,
  'Anderer Bus zur selben Zeit');
select lives_ok(
  $$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
     select id, 'e3000000-0000-0000-0000-000000000002', '2030-10-12 14:00+02', '2030-10-12 20:00+02' from public.buses order by sort_order offset 2 limit 1 $$,
  'Zweiter Bus für dasselbe Spiel');
select throws_ok(
  $$ update public.bus_trips set return_at = depart_at - interval '1 hour' where event_id = 'e3000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'Rückkehr nach Abfahrt');

select * from finish();
rollback;
