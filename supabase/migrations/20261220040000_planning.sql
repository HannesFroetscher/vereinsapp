-- Phase 3b: Planungsassistent für den Admin
-- Belag und Priorität der Plätze, nicht bespielbare Plätze, feste Trainingszeiten,
-- Gästekabine bei Heimspielen, Busse und Busfahrten.

-- ---------- Plätze: Belag und Priorität ----------
alter table public.fields
  add column surface text not null default 'naturrasen' check (surface in ('naturrasen', 'kunstrasen')),
  add column priority int not null default 100;

-- Belag aus dem Namen ableiten, wenn nichts angegeben ist
create or replace function public.set_field_surface()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.name ilike '%kunstrasen%' then
    new.surface := 'kunstrasen';
  end if;
  return new;
end;
$$;
create trigger fields_surface before insert on public.fields
  for each row execute function public.set_field_surface();

update public.fields set surface = 'kunstrasen' where name ilike '%kunstrasen%';
-- Reihenfolge laut Verein: KR Nord, KR Süd, NR Süd, NR Nord, Moos
update public.fields set priority = case id
  when '51000000-0000-0000-0000-000000000003' then 10
  when '51000000-0000-0000-0000-000000000004' then 20
  when '51000000-0000-0000-0000-000000000002' then 30
  when '51000000-0000-0000-0000-000000000001' then 40
  when '51000000-0000-0000-0000-000000000006' then 50
  when '51000000-0000-0000-0000-000000000005' then 60
  else priority end;

-- ---------- Nicht bespielbare Plätze (je Tag) ----------
create table public.field_unavailable (
  field_id uuid not null references public.fields on delete cascade,
  date date not null,
  note text check (char_length(note) <= 200),
  primary key (field_id, date)
);
alter table public.field_unavailable enable row level security;
create policy field_unavailable_select on public.field_unavailable for select to authenticated using (true);
create policy field_unavailable_admin on public.field_unavailable for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.field_unavailable to authenticated, service_role;

-- ---------- Feste Trainingszeiten je Mannschaft ----------
create table public.team_training_slots (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons on delete cascade,
  team_id uuid not null references public.teams on delete cascade,
  venue_id uuid not null references public.venues on delete cascade,
  weekday int not null check (weekday between 1 and 7),
  start_time time not null check (extract(minute from start_time)::int % 15 = 0),
  end_time time not null check (extract(minute from end_time)::int % 15 = 0),
  cabin_auto boolean not null default true,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index team_training_slots_season on public.team_training_slots (season_id, weekday);
alter table public.team_training_slots enable row level security;
create policy team_training_slots_select on public.team_training_slots for select to authenticated using (true);
create policy team_training_slots_admin on public.team_training_slots for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.team_training_slots to authenticated, service_role;

-- ---------- Gästekabine ----------
alter table public.field_bookings add column cabin_guest text check (char_length(cabin_guest) <= 10);

-- ---------- Busse ----------
create table public.buses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 60),
  seats int check (seats between 1 and 99),
  sort_order int not null default 0
);
alter table public.buses enable row level security;
create policy buses_select on public.buses for select to authenticated using (true);
create policy buses_admin on public.buses for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.buses to authenticated, service_role;

insert into public.buses (id, name, seats, sort_order) values
  ('52000000-0000-0000-0000-000000000001', 'Bus 1', null, 10),
  ('52000000-0000-0000-0000-000000000002', 'Bus 2', null, 20),
  ('52000000-0000-0000-0000-000000000003', 'Bus 3', null, 30)
on conflict do nothing;

create table public.bus_trips (
  id uuid primary key default gen_random_uuid(),
  bus_id uuid not null references public.buses on delete cascade,
  event_id uuid not null references public.events on delete cascade,
  depart_at timestamptz not null,
  return_at timestamptz not null,
  note text check (char_length(note) <= 300),
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (bus_id, event_id),
  check (return_at > depart_at)
);
create index bus_trips_event on public.bus_trips (event_id);
create index bus_trips_time on public.bus_trips (bus_id, depart_at);
alter table public.bus_trips enable row level security;
create policy bus_trips_select on public.bus_trips for select to authenticated using (true);
create policy bus_trips_admin on public.bus_trips for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.bus_trips to authenticated, service_role;

-- Ein Bus kann nicht gleichzeitig zwei Fahrten machen
create or replace function public.check_bus_trip()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('bus' || new.bus_id::text));
  if exists (
    select 1 from public.bus_trips t
    where t.bus_id = new.bus_id and t.id <> new.id
      and t.depart_at < new.return_at and t.return_at > new.depart_at
  ) then
    raise exception 'Bus ist in dieser Zeit schon unterwegs';
  end if;
  return new;
end;
$$;
create trigger bus_trips_check before insert or update on public.bus_trips
  for each row execute function public.check_bus_trip();

-- Buchungen auf nicht bespielbaren Plätzen ablehnen
create or replace function public.check_field_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Admin oder Systemzugriff (Seed, service_role) ohne Benutzer-JWT
  v_admin boolean := auth.role() is null or auth.role() = 'service_role' or public.is_admin();
  v_from time := public.booking_from(new.start_time, new.with_buffer);
  v_point time;
  v_count int;
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  end if;
  -- gleichzeitige Buchungen desselben Platzes und Tages nacheinander prüfen
  perform pg_advisory_xact_lock(hashtext(new.field_id::text || new.date::text));

  if not v_admin then
    if new.kind <> 'training' then
      raise exception 'Trainer können nur Trainings buchen';
    end if;
    -- graues Kästchen (Aufbaupuffer) ist für Trainer Pflicht; Notizen pflegt nur der Admin
    new.with_buffer := true;
    new.note := null;
    new.cabin_guest := null;
    v_from := public.booking_from(new.start_time, true);
    if not exists (
      select 1 from public.field_open_weeks ow
      where ow.week_start = new.date - (extract(isodow from new.date)::int - 1)
    ) then
      raise exception 'Diese Woche ist nicht zur Buchung geöffnet';
    end if;
  end if;

  -- Nicht bespielbare Plätze sind für alle gesperrt (auch für den Admin)
  -- (bei Änderungen nur, wenn Platz oder Tag wechseln: Notiz/Kabine bleiben änderbar)
  if (tg_op = 'INSERT' or new.field_id <> old.field_id or new.date <> old.date) and exists (
    select 1 from public.field_unavailable u where u.field_id = new.field_id and u.date = new.date
  ) then
    raise exception 'Platz ist an diesem Tag nicht bespielbar';
  end if;

  -- Verknüpfter Termin muss zur selben Mannschaft gehören
  if new.event_id is not null and not exists (
    select 1 from public.events e where e.id = new.event_id and e.team_id = new.team_id
  ) then
    raise exception 'Der Termin gehört nicht zu dieser Mannschaft';
  end if;

  -- Sperren vertragen keine andere Belegung
  if exists (
    select 1 from public.field_bookings b
    where b.field_id = new.field_id and b.date = new.date and b.id <> new.id
      and public.booking_from(b.start_time, b.with_buffer) < new.end_time
      and b.end_time > v_from
      and (b.kind = 'sperre' or new.kind = 'sperre')
  ) then
    raise exception 'Platz ist in dieser Zeit gesperrt oder belegt';
  end if;

  if not v_admin then
    if exists (
      select 1 from public.field_bookings b
      where b.field_id = new.field_id and b.date = new.date and b.id <> new.id
        and public.booking_from(b.start_time, b.with_buffer) < new.end_time
        and b.end_time > v_from
    ) then
      raise exception 'Platz bereits belegt';
    end if;
  else
    -- höchste Zahl gleichzeitiger Buchungen im neuen Zeitraum (Prüfpunkte: alle Beginne)
    for v_point in
      select v_from
      union
      select public.booking_from(b.start_time, b.with_buffer)
      from public.field_bookings b
      where b.field_id = new.field_id and b.date = new.date and b.id <> new.id
        and public.booking_from(b.start_time, b.with_buffer) > v_from
        and public.booking_from(b.start_time, b.with_buffer) < new.end_time
    loop
      select count(*) into v_count
      from public.field_bookings b
      where b.field_id = new.field_id and b.date = new.date and b.id <> new.id
        and public.booking_from(b.start_time, b.with_buffer) <= v_point
        and b.end_time > v_point;
      if v_count >= 2 then
        raise exception 'Platz ist bereits von zwei Mannschaften belegt';
      end if;
    end loop;
  end if;
  return new;
end;
$$;

