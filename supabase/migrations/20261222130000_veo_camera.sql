-- Veo-Kamera (eine im Verein) für Spiele reservieren. Eine Reservierung je Spiel; zwei Spiele,
-- die sich zeitlich überschneiden (Termin-Ende, sonst Beginn + 2 h), können die Kamera nicht
-- gleichzeitig haben. Reservieren/freigeben: Trainer der Mannschaft und Admin.

create table public.camera_reservations (
  event_id uuid primary key references public.events on delete cascade,
  note text check (char_length(note) <= 200),
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

alter table public.camera_reservations enable row level security;
create policy camera_reservations_select on public.camera_reservations for select to authenticated
  using (true);
create policy camera_reservations_write on public.camera_reservations for all to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and public.is_trainer_of(e.team_id)))
  with check (exists (select 1 from public.events e where e.id = event_id and public.is_trainer_of(e.team_id)));
grant select, insert, update, delete on public.camera_reservations to authenticated;
grant all on public.camera_reservations to service_role;

-- Zeitraum eines Termins für die Kamera
create or replace function public.camera_range(p_event_id uuid)
returns tstzrange
language sql
stable
security definer
set search_path = ''
as $$
  select tstzrange(e.starts_at, coalesce(e.ends_at, e.starts_at + interval '2 hours'))
  from public.events e where e.id = p_event_id;
$$;

-- Welches andere Spiel hat die Kamera im Zeitraum von p_event_id? (null = frei)
create or replace function public.camera_conflict(p_event_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(t.name, 'Mannschaft') || ' am ' || to_char(e.starts_at at time zone 'Europe/Rome', 'DD.MM. HH24:MI')
  from public.camera_reservations r
  join public.events e on e.id = r.event_id
  left join public.teams t on t.id = e.team_id
  where r.event_id <> p_event_id
    and public.camera_range(r.event_id) && public.camera_range(p_event_id)
  order by e.starts_at
  limit 1;
$$;
grant execute on function public.camera_conflict(uuid) to authenticated;

create or replace function public.check_camera_reservation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type public.event_type;
  v_other text;
begin
  -- gleichzeitige Reservierungen nacheinander prüfen
  perform pg_advisory_xact_lock(hashtext('veo-camera'));
  select type into v_type from public.events where id = new.event_id;
  if v_type not in ('meisterschaft', 'freundschaftsspiel', 'turnier') then
    raise exception 'Die Veo-Kamera kann nur für Spiele reserviert werden';
  end if;
  v_other := public.camera_conflict(new.event_id);
  if v_other is not null then
    raise exception 'Die Veo-Kamera ist zu dieser Zeit schon reserviert (%)', v_other;
  end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger camera_reservations_check before insert or update on public.camera_reservations
  for each row execute function public.check_camera_reservation();

-- Spiel mit Kamera verschoben → darf nicht mit einer anderen Reservierung kollidieren
create or replace function public.check_camera_on_event_move()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_other text;
begin
  if exists (select 1 from public.camera_reservations r where r.event_id = new.id) then
    if new.type not in ('meisterschaft', 'freundschaftsspiel', 'turnier') then
      delete from public.camera_reservations where event_id = new.id;
      return new;
    end if;
    perform pg_advisory_xact_lock(hashtext('veo-camera'));
    v_other := public.camera_conflict(new.id);
    if v_other is not null then
      raise exception 'Termin nicht verschoben: Die Veo-Kamera ist zu der neuen Zeit schon reserviert (%)', v_other;
    end if;
  end if;
  return new;
end;
$$;
create trigger events_camera_move after update of starts_at, ends_at, type on public.events
  for each row execute function public.check_camera_on_event_move();
