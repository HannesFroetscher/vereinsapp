begin;
select plan(3);

-- Testdaten ohne Benutzer-JWT (Admin-/Seed-Pfad)
insert into public.events (id, team_id, type, starts_at, ends_at)
select 'e9000000-0000-0000-0000-000000000001', t.id, 'training', '2030-10-01 16:00+00', '2030-10-01 17:30+00'
from public.teams t order by t.name limit 1;
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, event_id)
select 'b9000000-0000-0000-0000-000000000001', (select id from public.fields order by priority limit 1),
  '2030-10-01', '18:00', '19:30', e.team_id, e.id
from public.events e where e.id = 'e9000000-0000-0000-0000-000000000001';

select is((select count(*)::int from public.field_bookings where id = 'b9000000-0000-0000-0000-000000000001'), 1, 'Buchung mit Termin angelegt');
delete from public.events where id = 'e9000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.field_bookings where id = 'b9000000-0000-0000-0000-000000000001'), 0, 'Termin gelöscht → Platzbuchung gelöscht');
select is(
  (select confdeltype::text from pg_constraint where conname = 'field_bookings_event_id_fkey'),
  'c', 'Fremdschlüssel löscht mit');

select * from finish();
rollback;
