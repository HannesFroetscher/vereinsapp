-- Mitteilungen: Feldwunsch bestätigt/abgelehnt erreicht die Trainer, Rechte.
begin;
select plan(10);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2800000-0000-0000-0000-000000000001', 'na@nt.test', '{"full_name":"NA"}', 'authenticated', 'authenticated'),
  ('a2800000-0000-0000-0000-000000000002', 'nb@nt.test', '{"full_name":"NB"}', 'authenticated', 'authenticated'),
  ('a2800000-0000-0000-0000-000000000003', 'nc@nt.test', '{"full_name":"NC"}', 'authenticated', 'authenticated'),
  ('a2800000-0000-0000-0000-000000000009', 'nad@nt.test', '{"full_name":"NAD"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a2800000-0000-0000-0000-000000000009';
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a2800000-0000-0000-0000-0000000000aa', 'pgTAP Mitteilungen', '2096-07-01', '2097-06-30');
insert into public.teams (id, season_id, name) values
  ('a2800000-0000-0000-0000-000000000011', 'a2800000-0000-0000-0000-0000000000aa', 'N A');
-- zwei Trainer für N A; NC trainiert nicht
insert into public.team_trainers (team_id, profile_id) values
  ('a2800000-0000-0000-0000-000000000011', 'a2800000-0000-0000-0000-000000000001'),
  ('a2800000-0000-0000-0000-000000000011', 'a2800000-0000-0000-0000-000000000002');
insert into public.venues (id, name, sort_order) values ('a2800000-0000-0000-0000-0000000000f0', 'N Anlage', 97);
insert into public.fields (id, venue_id, name, short_name, surface, sort_order) values
  ('a2800000-0000-0000-0000-0000000000f1', 'a2800000-0000-0000-0000-0000000000f0', 'N Feld', 'NF', 'kunstrasen', 1);

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2800000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, is_request) values
  ('a2800000-0000-0000-0000-0000000000b1', 'a2800000-0000-0000-0000-0000000000f1', '2097-03-03', '17:00', '18:30', 'a2800000-0000-0000-0000-000000000011', true),
  ('a2800000-0000-0000-0000-0000000000b2', 'a2800000-0000-0000-0000-0000000000f1', '2097-03-04', '17:00', '18:30', 'a2800000-0000-0000-0000-000000000011', true),
  ('a2800000-0000-0000-0000-0000000000b3', 'a2800000-0000-0000-0000-0000000000f1', '2097-03-05', '17:00', '18:30', 'a2800000-0000-0000-0000-000000000011', true);
-- Trainer zieht einen eigenen Wunsch zurück: keine Mitteilung
delete from public.field_bookings where id = 'a2800000-0000-0000-0000-0000000000b3';

set local request.jwt.claims to '{"sub":"a2800000-0000-0000-0000-000000000009","role":"authenticated"}';
update public.field_bookings set is_request = false where id = 'a2800000-0000-0000-0000-0000000000b1';
delete from public.field_bookings where id = 'a2800000-0000-0000-0000-0000000000b2';
select is((select count(*)::int from public.notifications), 0, 'Admin sieht keine fremden Mitteilungen');

reset role;
select is((select count(*)::int from public.notifications where kind = 'field_request_confirmed'), 2, 'Bestätigt: beide Trainer der Mannschaft');
select is((select count(*)::int from public.notifications where kind = 'field_request_rejected'), 2, 'Abgelehnt: beide Trainer der Mannschaft');
select is((select count(*)::int from public.notifications), 4, 'Zurückziehen erzeugt keine Mitteilung');
select is((select body from public.notifications where kind = 'field_request_confirmed' limit 1),
  'N A: So., 03.03.2097, 17:00–18:30 · N Anlage · N Feld', 'Text mit Tag, Zeit und Platz');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2800000-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select count(*)::int from public.notifications), 2, 'Trainer sieht nur eigene');
update public.notifications set read_at = now();
select is((select count(*)::int from public.notifications where read_at is not null), 2, 'Trainer markiert als gelesen');
select throws_ok($$ update public.notifications set title = 'x' $$, 'P0001',
  'Mitteilungen können nur als gelesen markiert werden', 'Text bleibt unverändert');
select throws_ok($$ insert into public.notifications (profile_id, kind, title, body)
  values ('a2800000-0000-0000-0000-000000000001', 'field_request_confirmed', 'x', 'y') $$,
  '42501', null, 'Niemand legt Mitteilungen direkt an');
set local request.jwt.claims to '{"sub":"a2800000-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.notifications), 0, 'Andere Trainer sehen nichts');

select * from finish();
rollback;
