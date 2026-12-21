begin;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2200000-0000-0000-0000-000000000001', 't@bce.test', '{"full_name":"T"}', 'authenticated', 'authenticated'),
  ('a2200000-0000-0000-0000-000000000003', 'ad@bce.test', '{"full_name":"A"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a2200000-0000-0000-0000-000000000003';
insert into public.buses (id, name) values ('b2200000-0000-0000-0000-000000000001', 'pgTAP-Bus');
insert into public.club_events (id, title, starts_at)
  values ('f2200000-0000-0000-0000-000000000001', 'pgTAP Ausflug', '2099-09-10 09:00+02');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2200000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ insert into public.bus_trips (bus_id, club_event_id, depart_at, return_at)
     values ('b2200000-0000-0000-0000-000000000001', 'f2200000-0000-0000-0000-000000000001',
             '2099-09-10 08:00+02', '2099-09-10 18:00+02') $$,
  '42501', null, 'Trainer bucht keinen Bus für Vereinstermine');

set local request.jwt.claims to '{"sub":"a2200000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into public.bus_trips (bus_id, club_event_id, depart_at, return_at)
     values ('b2200000-0000-0000-0000-000000000001', 'f2200000-0000-0000-0000-000000000001',
             '2099-09-10 08:00+02', '2099-09-10 18:00+02') $$,
  'Admin bucht Bus für Vereinstermin');
select throws_ok(
  $$ insert into public.bus_trips (bus_id, depart_at, return_at)
     values ('b2200000-0000-0000-0000-000000000001', '2099-09-12 08:00+02', '2099-09-12 18:00+02') $$,
  '23514', null, 'Fahrt braucht genau einen Termin');
select throws_ok(
  $$ insert into public.bus_trips (bus_id, club_event_id, depart_at, return_at)
     values ('b2200000-0000-0000-0000-000000000001', 'f2200000-0000-0000-0000-000000000001',
             '2099-09-10 07:00+02', '2099-09-10 09:00+02') $$,
  null, null, 'Bus nicht doppelt');
reset role;
delete from public.club_events where id = 'f2200000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.bus_trips where bus_id = 'b2200000-0000-0000-0000-000000000001'), 0,
  'Fahrt verschwindet mit dem Vereinstermin');

select * from finish();
rollback;
