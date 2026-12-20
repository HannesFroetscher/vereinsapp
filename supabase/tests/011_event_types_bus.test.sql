-- Neue Terminarten; Trainer buchen Busse für Termine ihrer Mannschaft
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('a5000000-0000-0000-0000-000000000001', 't1@bus.test', '{"full_name":"Trainer"}', 'authenticated', 'authenticated');
insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('b5000000-0000-0000-0000-000000000001', 'Bus-Test', '2031-07-01', '2032-06-30', false);
insert into public.teams (id, season_id, name)
values ('c5000000-0000-0000-0000-00000000000a', 'b5000000-0000-0000-0000-000000000001', 'Team A');
insert into public.team_trainers (team_id, profile_id)
values ('c5000000-0000-0000-0000-00000000000a', 'a5000000-0000-0000-0000-000000000001');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a5000000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$ insert into public.events (id, team_id, type, starts_at) values
     ('e5000000-0000-0000-0000-000000000001', 'c5000000-0000-0000-0000-00000000000a', 'mannschaftstag', '2031-09-06 09:00+02'),
     ('e5000000-0000-0000-0000-000000000002', 'c5000000-0000-0000-0000-00000000000a', 'sonstiges', '2031-09-07 09:00+02') $$,
  'Trainer legt Mannschaftstag und Sonstiges an');
select lives_ok(
  $$ insert into public.bus_trips (id, bus_id, event_id, depart_at, return_at)
     values ('d5000000-0000-0000-0000-000000000001', '52000000-0000-0000-0000-000000000001', 'e5000000-0000-0000-0000-000000000001', '2031-09-06 08:00+02', '2031-09-06 18:00+02') $$,
  'Trainer bucht Bus für eigenen Termin');
select throws_ok(
  $$ insert into public.bus_trips (bus_id, event_id, depart_at, return_at)
     values ('52000000-0000-0000-0000-000000000001', 'e5000000-0000-0000-0000-000000000002', '2031-09-06 10:00+02', '2031-09-06 12:00+02') $$,
  'P0001', 'Bus ist in dieser Zeit schon unterwegs', 'Belegter Bus bleibt gesperrt');
select lives_ok(
  $$ update public.bus_trips set note = 'Treffpunkt Platz' where id = 'd5000000-0000-0000-0000-000000000001' $$,
  'Trainer ändert eigene Fahrt');
delete from public.bus_trips where id = 'd5000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.bus_trips where id = 'd5000000-0000-0000-0000-000000000001'), 0, 'Trainer löscht eigene Fahrt');

select * from finish();
rollback;
