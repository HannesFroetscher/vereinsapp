-- Platzbuchung und Termin gehören zusammen: wird der Termin gelöscht (Kalender, Termine einer
-- Mannschaft, Serie), verschwinden auch seine Platzbuchungen (bisher blieb die Buchung ohne Termin
-- stehen). Die Gegenrichtung (Buchung löschen → Termin löschen) erledigt die App.
alter table public.field_bookings drop constraint field_bookings_event_id_fkey;
alter table public.field_bookings
  add constraint field_bookings_event_id_fkey
  foreign key (event_id) references public.events (id) on delete cascade;
