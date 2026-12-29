-- Feldwünsche: eintragen, mehrere Wünsche, bestätigen, ablehnen, Rechte.
begin;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2700000-0000-0000-0000-000000000001', 'ta@fr.test', '{"full_name":"TA"}', 'authenticated', 'authenticated'),
  ('a2700000-0000-0000-0000-000000000002', 'tb@fr.test', '{"full_name":"TB"}', 'authenticated', 'authenticated'),
  ('a2700000-0000-0000-0000-000000000003', 'ad@fr.test', '{"full_name":"AD"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a2700000-0000-0000-0000-000000000003';
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a2700000-0000-0000-0000-0000000000aa', 'pgTAP Wünsche', '2097-07-01', '2098-06-30');
insert into public.teams (id, season_id, name) values
  ('a2700000-0000-0000-0000-000000000011', 'a2700000-0000-0000-0000-0000000000aa', 'W A'),
  ('a2700000-0000-0000-0000-000000000012', 'a2700000-0000-0000-0000-0000000000aa', 'W B'),
  ('a2700000-0000-0000-0000-000000000013', 'a2700000-0000-0000-0000-0000000000aa', 'W C'),
  ('a2700000-0000-0000-0000-000000000014', 'a2700000-0000-0000-0000-0000000000aa', 'W D');
insert into public.team_trainers (team_id, profile_id) values
  ('a2700000-0000-0000-0000-000000000011', 'a2700000-0000-0000-0000-000000000001'),
  ('a2700000-0000-0000-0000-000000000012', 'a2700000-0000-0000-0000-000000000002');
insert into public.venues (id, name, sort_order) values ('a2700000-0000-0000-0000-0000000000f0', 'W Anlage', 98);
insert into public.fields (id, venue_id, name, short_name, surface, sort_order) values
  ('a2700000-0000-0000-0000-0000000000f1', 'a2700000-0000-0000-0000-0000000000f0', 'W Feld', 'WF', 'kunstrasen', 1);
-- drei feste Belegungen 17–18:30 am 2097-09-03 (Woche nicht freigegeben)
insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind, with_buffer, note) values
  ('a2700000-0000-0000-0000-0000000000f1', '2097-09-03', '17:00', '18:30', 'a2700000-0000-0000-0000-000000000013', 'training', true, null),
  ('a2700000-0000-0000-0000-0000000000f1', '2097-09-03', '17:00', '18:30', 'a2700000-0000-0000-0000-000000000014', 'training', true, null);

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2700000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, is_request)
  values ('a2700000-0000-0000-0000-0000000000a1', 'a2700000-0000-0000-0000-0000000000f1', '2097-09-03', '17:00', '18:30', 'a2700000-0000-0000-0000-000000000011', true) $$,
  'Trainer A: Wunsch in nicht freigegebener Woche');
select ok((select is_request from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a1'), 'Gespeichert als Wunsch');
update public.field_bookings set is_request = false where id = 'a2700000-0000-0000-0000-0000000000a1';
select ok((select is_request from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a1'), 'Trainer bestätigt sich nicht selbst');
set local request.jwt.claims to '{"sub":"a2700000-0000-0000-0000-000000000002","role":"authenticated"}';
select lives_ok($$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, is_request)
  values ('a2700000-0000-0000-0000-0000000000a2', 'a2700000-0000-0000-0000-0000000000f1', '2097-09-03', '17:30', '19:00', 'a2700000-0000-0000-0000-000000000012', true) $$,
  'Trainer B: zweiter Wunsch für denselben Platz erlaubt');
delete from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a1';
select is((select count(*)::int from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a1'), 1, 'Trainer B löscht fremden Wunsch nicht');

set local request.jwt.claims to '{"sub":"a2700000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a2700000-0000-0000-0000-0000000000f1', '2097-09-03', '16:00', '17:00', 'a2700000-0000-0000-0000-000000000014', 'training') $$,
  'Wünsche zählen nicht: Admin legt dritte feste Belegung an');
select lives_ok($$ update public.field_bookings set is_request = false where id = 'a2700000-0000-0000-0000-0000000000a2' $$,
  'Admin bestätigt Wunsch B (ab 18:00 wieder Platz)');
select throws_ok($$ update public.field_bookings set is_request = false where id = 'a2700000-0000-0000-0000-0000000000a1' $$,
  'P0001', 'Platz ist bereits von drei Mannschaften belegt', 'Bestätigen scheitert, wenn der Platz voll ist');
select ok((select is_request from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a1'), 'Wunsch A bleibt Wunsch');

set local request.jwt.claims to '{"sub":"a2700000-0000-0000-0000-000000000001","role":"authenticated"}';
delete from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a1';
select is((select count(*)::int from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a1'), 0, 'Trainer A zieht eigenen Wunsch zurück');
select lives_ok($$ insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind, is_request)
  values ('a2700000-0000-0000-0000-0000000000a5', 'a2700000-0000-0000-0000-0000000000f1', '2097-09-04', '17:00', '18:00', 'a2700000-0000-0000-0000-000000000011', 'spiel', true) $$,
  'Spiel-Wunsch eines Trainers ist erlaubt');
delete from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a5';
select is((select count(*)::int from public.field_bookings where id = 'a2700000-0000-0000-0000-0000000000a5'), 0, 'Trainer zieht Spiel-Wunsch zurück');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind, is_request)
  values ('a2700000-0000-0000-0000-0000000000f1', '2097-09-04', '17:00', '18:00', 'a2700000-0000-0000-0000-000000000011', 'sperre', true) $$,
  'P0001', 'Trainer können nur Trainings und Spiele buchen – anderes bitte als Wunsch eintragen', 'Trainer sperrt keinen Platz');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, is_request)
  values ('a2700000-0000-0000-0000-0000000000f1', '2097-09-04', '17:00', '18:00', 'a2700000-0000-0000-0000-000000000012', true) $$,
  '42501', null, 'Kein Wunsch für fremde Mannschaft');

select * from finish();
rollback;
