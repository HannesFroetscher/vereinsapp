-- Phase 3: Feldeinteilung. Plätze, Buchungen im 15-Minuten-Raster, Freigabefenster.

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0
);

create table public.fields (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues on delete cascade,
  name text not null,
  short_name text not null,
  -- Plätze mit gleichem Schlüssel bilden zusammen ein ganzes Feld (z. B. KR Nord + KR Süd).
  -- null = der Platz ist selbst ein ganzes Feld.
  full_field_key text,
  sort_order int not null default 0,
  unique (venue_id, name)
);

alter table public.teams
  add column color text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  add column field_need text not null default 'halb' check (field_need in ('halb', 'ganz'));

-- Vorbelegung bestehender Mannschaften: ab U12, Jugend, Junioren, Erwachsene ganzes Feld, sonst halbes; Farben wie im Excel-Gesamtplan
update public.teams
  set field_need = case when name ~* '^U ?(1[2-9]|2[0-9])([^0-9]|$)|jugend|junior|erste|zweite|damen|herren|reserve|kampf' then 'ganz' else 'halb' end;
update public.teams t set color = c.color
from (values
  ('^U ?7([^0-9]|$)', '#8EA9DB'), ('^U ?8([^0-9]|$)', '#FFFF00'), ('^U ?(9|10)([^0-9]|$)', '#FF0000'),
  ('^U ?11([^0-9]|$)', '#00B0F0'), ('^U ?12([^0-9]|$)', '#92D050'), ('^U ?13([^0-9]|$)', '#FFC000'),
  ('^B[- ]?Jug', '#00B050'), ('^A[- ]?Jug', '#C00000'), ('^Junior', '#7030A0'), ('^Erste', '#002060')
) as c(pattern, color)
where t.color is null and t.name ~* c.pattern;

create type public.booking_kind as enum ('training', 'spiel', 'sperre', 'sonstiges');

create table public.field_bookings (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  team_id uuid references public.teams on delete cascade,
  kind public.booking_kind not null default 'training',
  cabin text,
  -- graues Kästchen (15 min) vor der Einheit: Kabine und Aufbaupuffer, belegt den Platz mit
  with_buffer boolean not null default true,
  note text,
  event_id uuid references public.events on delete set null,
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  check (extract(minute from start_time)::int % 15 = 0 and extract(second from start_time) = 0),
  check (extract(minute from end_time)::int % 15 = 0 and extract(second from end_time) = 0),
  check (not with_buffer or start_time >= time '00:15'),
  check (team_id is not null or kind in ('sperre', 'sonstiges'))
);
create index field_bookings_day_idx on public.field_bookings (date, field_id);
create index field_bookings_team_idx on public.field_bookings (team_id, date);
create index field_bookings_event_idx on public.field_bookings (event_id);

create table public.field_windows (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  created_by uuid references auth.users on delete set null default auth.uid(),
  check (end_time > start_time),
  check (extract(minute from start_time)::int % 15 = 0),
  check (extract(minute from end_time)::int % 15 = 0)
);
create index field_windows_day_idx on public.field_windows (date, field_id);

-- Belegter Beginn einer Buchung (mit Puffer 15 Minuten früher).
create function public.booking_from(p_start time, p_buffer boolean)
returns time
language sql
immutable
set search_path = ''
as $$
  select case when p_buffer then p_start - interval '15 minutes' else p_start end;
$$;

-- Prüft Rechte und Belegung einer Buchung. Admins dürfen teilen (höchstens 2 gleichzeitig),
-- Trainer nur freie Kästchen innerhalb einer Freigabe für die eigene Mannschaft buchen.
create function public.check_field_booking()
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
    v_from := public.booking_from(new.start_time, true);
    if not exists (
      select 1 from public.field_windows w
      where w.field_id = new.field_id and w.date = new.date
        and w.start_time <= v_from and w.end_time >= new.end_time
    ) then
      raise exception 'Dieses Zeitfenster ist nicht zur Buchung freigegeben';
    end if;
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

create trigger check_field_booking
  before insert or update on public.field_bookings
  for each row execute function public.check_field_booking();

-- ---------- RLS ----------
alter table public.venues enable row level security;
alter table public.fields enable row level security;
alter table public.field_bookings enable row level security;
alter table public.field_windows enable row level security;

create policy venues_select on public.venues for select to authenticated using (true);
create policy venues_admin on public.venues for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy fields_select on public.fields for select to authenticated using (true);
create policy fields_admin on public.fields for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy field_windows_select on public.field_windows for select to authenticated using (true);
create policy field_windows_admin on public.field_windows for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy field_bookings_select on public.field_bookings for select to authenticated using (true);
create policy field_bookings_insert on public.field_bookings for insert to authenticated
  with check (public.is_admin() or public.is_trainer_of(team_id));
create policy field_bookings_update on public.field_bookings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- Trainer löschen nur Trainings der eigenen Mannschaft (Spiele und Sperren vergibt der Admin)
create policy field_bookings_delete on public.field_bookings for delete to authenticated
  using (public.is_admin() or (kind = 'training' and public.is_trainer_of(team_id)));

grant select, insert, update, delete on
  public.venues, public.fields, public.field_bookings, public.field_windows
to authenticated, service_role;
grant usage on type public.booking_kind to authenticated, service_role;
revoke execute on function public.check_field_booking() from public, anon;
