-- Veo-Kamera: nur Spiele, keine Überschneidung, Verschieben geprüft, Rechte.
begin;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a3100000-0000-0000-0000-000000000001', 'va@veo.test', '{"full_name":"VA"}', 'authenticated', 'authenticated'),
  ('a3100000-0000-0000-0000-000000000002', 'vb@veo.test', '{"full_name":"VB"}', 'authenticated', 'authenticated');
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a3100000-0000-0000-0000-0000000000aa', 'pgTAP Veo', '2093-07-01', '2094-06-30');
insert into public.teams (id, season_id, name) values
  ('a3100000-0000-0000-0000-000000000011', 'a3100000-0000-0000-0000-0000000000aa', 'V A'),
  ('a3100000-0000-0000-0000-000000000012', 'a3100000-0000-0000-0000-0000000000aa', 'V B');
insert into public.team_trainers (team_id, profile_id) values
  ('a3100000-0000-0000-0000-000000000011', 'a3100000-0000-0000-0000-000000000001'),
  ('a3100000-0000-0000-0000-000000000012', 'a3100000-0000-0000-0000-000000000002');
insert into public.events (id, team_id, type, starts_at, ends_at) values
  ('a3100000-0000-0000-0000-0000000000e1', 'a3100000-0000-0000-0000-000000000011', 'meisterschaft', '2093-09-10 14:00+00', '2093-09-10 16:00+00'),
  ('a3100000-0000-0000-0000-0000000000e2', 'a3100000-0000-0000-0000-000000000012', 'meisterschaft', '2093-09-10 15:00+00', null),
  ('a3100000-0000-0000-0000-0000000000e3', 'a3100000-0000-0000-0000-000000000012', 'freundschaftsspiel', '2093-09-10 17:00+00', '2093-09-10 19:00+00'),
  ('a3100000-0000-0000-0000-0000000000e4', 'a3100000-0000-0000-0000-000000000011', 'training', '2093-09-11 17:00+00', null);

set local role authenticated;
set local request.jwt.claims to '{"sub":"a3100000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ insert into public.camera_reservations (event_id) values ('a3100000-0000-0000-0000-0000000000e1') $$, 'Trainer reserviert für eigenes Spiel');
select throws_ok($$ insert into public.camera_reservations (event_id) values ('a3100000-0000-0000-0000-0000000000e4') $$,
  'P0001', 'Die Veo-Kamera kann nur für Spiele reserviert werden', 'nicht für Trainings');
select throws_ok($$ insert into public.camera_reservations (event_id) values ('a3100000-0000-0000-0000-0000000000e3') $$,
  '42501', null, 'nicht für fremde Mannschaft');

set local request.jwt.claims to '{"sub":"a3100000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(public.camera_conflict('a3100000-0000-0000-0000-0000000000e2'), 'V A am 10.09. 16:00', 'Konflikt wird genannt');
select throws_like($$ insert into public.camera_reservations (event_id) values ('a3100000-0000-0000-0000-0000000000e2') $$,
  '%schon reserviert (V A%', 'überschneidendes Spiel abgelehnt');
select lives_ok($$ insert into public.camera_reservations (event_id) values ('a3100000-0000-0000-0000-0000000000e3') $$, 'anschließendes Spiel möglich');
-- Spiel e3 auf die Zeit von e1 verschieben → abgelehnt
select throws_like($$ update public.events set starts_at = '2093-09-10 15:00+00', ends_at = '2093-09-10 16:30+00' where id = 'a3100000-0000-0000-0000-0000000000e3' $$,
  '%Veo-Kamera ist zu der neuen Zeit%', 'Verschieben in reservierte Zeit abgelehnt');
-- freigeben
delete from public.camera_reservations where event_id = 'a3100000-0000-0000-0000-0000000000e3';
select is((select count(*)::int from public.camera_reservations), 1, 'Trainer gibt eigene Reservierung frei');
delete from public.camera_reservations where event_id = 'a3100000-0000-0000-0000-0000000000e1';
select is((select count(*)::int from public.camera_reservations), 1, 'fremde Reservierung bleibt');

select * from finish();
rollback;
