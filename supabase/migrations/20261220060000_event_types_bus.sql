-- Neue Terminarten für Mannschaften und Busbuchung durch die Trainer der Mannschaft.
alter type public.event_type add value if not exists 'mannschaftstag';
alter type public.event_type add value if not exists 'sonstiges';

-- Busfahrten: lesen alle; Admins und Trainer der Mannschaft des Termins dürfen buchen,
-- ändern und löschen (Überschneidungen verhindert weiterhin check_bus_trip).
drop policy bus_trips_admin on public.bus_trips;
create policy bus_trips_write on public.bus_trips for all to authenticated
  using (
    public.is_admin()
    or public.is_trainer_of((select e.team_id from public.events e where e.id = event_id))
  )
  with check (
    public.is_admin()
    or public.is_trainer_of((select e.team_id from public.events e where e.id = event_id))
  );
