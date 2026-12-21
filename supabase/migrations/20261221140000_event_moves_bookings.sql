-- Wird ein Termin verschoben (Datum/Uhrzeit), ziehen seine Platzbuchungen und Busfahrten mit.
-- Passt der neue Zeitraum nicht (Platz belegt, Bus unterwegs, Platz nicht bespielbar), wird die
-- Änderung des Termins mit einer verständlichen Meldung abgelehnt.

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
  -- Termin wurde verschoben und nimmt seine Buchung mit (sync_event_moves)
  v_sync boolean := coalesce(current_setting('app.booking_sync', true), '') = 'on';
  v_point time;
  v_count int;
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  end if;
  -- gleichzeitige Buchungen desselben Platzes und Tages nacheinander prüfen
  perform pg_advisory_xact_lock(hashtext(new.field_id::text || new.date::text));

  if not v_admin and not v_sync then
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
      if v_count >= 3 then
        raise exception 'Platz ist bereits von drei Mannschaften belegt';
      end if;
    end loop;
  end if;
  return new;
end;
$$;

create or replace function public.sync_event_moves()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text := 'Europe/Rome';
  v_start interval := (new.starts_at at time zone v_tz) - (old.starts_at at time zone v_tz);
  v_end interval := case
    when new.ends_at is not null and old.ends_at is not null
      then (new.ends_at at time zone v_tz) - (old.ends_at at time zone v_tz)
    else v_start end;
  b record;
  v_s timestamp;
  v_e timestamp;
begin
  if new.starts_at = old.starts_at and new.ends_at is not distinct from old.ends_at then
    return new;
  end if;
  perform set_config('app.booking_sync', 'on', true);
  begin
    for b in select * from public.field_bookings where event_id = new.id loop
      v_s := b.date + b.start_time + v_start;
      v_e := b.date + b.end_time + v_end;
      if v_e <= v_s then
        v_e := v_s + (b.end_time - b.start_time);
      end if;
      if v_e::date <> v_s::date then
        raise exception 'Die Platzbuchung würde über Mitternacht gehen';
      end if;
      update public.field_bookings
        set date = v_s::date, start_time = v_s::time, end_time = v_e::time
        where id = b.id;
    end loop;
    update public.bus_trips
      set depart_at = depart_at + (new.starts_at - old.starts_at),
          return_at = return_at + (coalesce(new.ends_at - old.ends_at, new.starts_at - old.starts_at))
      where event_id = new.id;
  exception when others then
    perform set_config('app.booking_sync', 'off', true);
    raise exception 'Termin nicht verschoben: %', sqlerrm using errcode = 'P0001';
  end;
  perform set_config('app.booking_sync', 'off', true);
  return new;
end;
$$;

create trigger events_sync_moves
  after update of starts_at, ends_at on public.events
  for each row execute function public.sync_event_moves();
