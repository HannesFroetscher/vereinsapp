-- Busbuchung auch für Vereinstermine: Eine Busfahrt gehört entweder zu einem Mannschaftstermin
-- (event_id) oder zu einem Vereinstermin (club_event_id). Vereinstermine verwalten nur Admins,
-- daher buchen dort auch nur Admins den Bus.
alter table public.bus_trips
  alter column event_id drop not null,
  add column club_event_id uuid references public.club_events on delete cascade,
  add constraint bus_trips_one_target check (num_nonnulls(event_id, club_event_id) = 1),
  add constraint bus_trips_bus_club_event_key unique (bus_id, club_event_id);
create index bus_trips_club_event on public.bus_trips (club_event_id);

drop policy bus_trips_write on public.bus_trips;
create policy bus_trips_write on public.bus_trips for all to authenticated
  using (
    public.is_admin()
    or (event_id is not null
        and public.is_trainer_of((select e.team_id from public.events e where e.id = event_id)))
  )
  with check (
    public.is_admin()
    or (event_id is not null
        and public.is_trainer_of((select e.team_id from public.events e where e.id = event_id)))
  );
