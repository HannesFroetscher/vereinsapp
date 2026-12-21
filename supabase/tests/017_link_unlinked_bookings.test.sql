begin;
select plan(3);

-- Buchung ohne Termin (wie früher „Woche planen“)
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id)
select 'b9100000-0000-0000-0000-000000000001', (select id from public.fields order by priority limit 1),
  '2031-03-04', '16:00', '17:30', (select id from public.teams order by name limit 1);

select ok(public.link_unlinked_bookings() >= 1, 'Funktion verknüpft Buchungen');
select isnt((select event_id from public.field_bookings where id = 'b9100000-0000-0000-0000-000000000001'), null, 'Buchung hat jetzt einen Termin');
select is(
  (select e.type::text from public.events e join public.field_bookings b on b.event_id = e.id
   where b.id = 'b9100000-0000-0000-0000-000000000001'),
  'training', 'Neuer Termin ist ein Training');

select * from finish();
rollback;
