-- Feld und Termin bleiben verknüpft, egal wo geändert wird:
-- 1. Ändert der Admin eine Buchung im Feldplan (Tag/Zeit), zieht der verknüpfte Termin mit –
--    und mit ihm die anderen Buchungen des Termins (z. B. zweite Feldhälfte) und der Bus.
--    Wechselt der Platz, wird ein automatisch eingetragener Ort des Termins nachgeführt.
-- 2. Verschiebt ein Trainer einen Termin in eine nicht freigegebene Woche, wird die mitgezogene
--    feste Platzbuchung zum Feldwunsch (Trainer buchen dort nicht fest).
-- 3. Wird ein Termin gelöscht, verschwindet sein Feldwunsch ohne „abgelehnt“-Mitteilung.

-- 2. Termin verschoben → Buchungen ziehen mit (wie bisher), Trainer in geschlossener Woche → Wunsch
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
  -- Buchung, die den Termin gerade selbst verschoben hat (sync_booking_moves), bleibt wie sie ist
  v_skip text := coalesce(current_setting('app.moved_booking', true), '');
  v_admin boolean := auth.role() is null or auth.role() = 'service_role' or public.is_admin();
  b record;
  v_s timestamp;
  v_e timestamp;
  v_request boolean;
begin
  if new.starts_at = old.starts_at and new.ends_at is not distinct from old.ends_at then
    return new;
  end if;
  perform set_config('app.booking_sync', 'on', true);
  begin
    for b in select * from public.field_bookings where event_id = new.id and id::text <> v_skip loop
      v_s := b.date + b.start_time + v_start;
      v_e := b.date + b.end_time + v_end;
      if v_e <= v_s then
        v_e := v_s + (b.end_time - b.start_time);
      end if;
      if v_e::date <> v_s::date then
        raise exception 'Die Platzbuchung würde über Mitternacht gehen';
      end if;
      v_request := b.is_request or (
        not v_admin and not exists (
          select 1 from public.field_open_weeks ow
          where ow.week_start = v_s::date - (extract(isodow from v_s::date)::int - 1)
        )
      );
      update public.field_bookings
        set date = v_s::date, start_time = v_s::time, end_time = v_e::time,
            is_request = v_request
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

-- Bestätigen eines Wunsches während eines Termin-Verschiebens ist kein „Bestätigen“ durch den
-- Admin: check_field_booking lässt is_request true → true/false beim Sync zu (v_sync); der
-- Schritt false → true (Trainer verschiebt in geschlossene Woche) ist nur über den Sync möglich.
create or replace function public.guard_request_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not old.is_request and new.is_request
    and coalesce(current_setting('app.booking_sync', true), '') <> 'on'
    and not (auth.role() is null or auth.role() = 'service_role' or public.is_admin()) then
    raise exception 'Eine feste Buchung kann nicht zum Wunsch gemacht werden';
  end if;
  return new;
end;
$$;
create trigger field_bookings_guard_request before update of is_request on public.field_bookings
  for each row execute function public.guard_request_flag();

-- 1. Buchung im Feldplan geändert → Termin zieht mit
create or replace function public.sync_booking_moves()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text := 'Europe/Rome';
  v_ds interval;
  v_de interval;
  v_old_label text;
  v_new_label text;
begin
  if new.event_id is null
    or coalesce(current_setting('app.booking_sync', true), '') = 'on' then
    return new;
  end if;

  if new.date <> old.date or new.start_time <> old.start_time or new.end_time <> old.end_time then
    v_ds := (new.date + new.start_time) - (old.date + old.start_time);
    v_de := (new.date + new.end_time) - (old.date + old.end_time);
    perform set_config('app.moved_booking', new.id::text, true);
    begin
      update public.events
        set starts_at = ((starts_at at time zone v_tz) + v_ds) at time zone v_tz,
            ends_at = case when ends_at is null then null
                      else ((ends_at at time zone v_tz) + v_de) at time zone v_tz end
        where id = new.event_id;
    exception when others then
      perform set_config('app.moved_booking', '', true);
      raise exception 'Buchung nicht geändert: %', sqlerrm using errcode = 'P0001';
    end;
    perform set_config('app.moved_booking', '', true);
  end if;

  if new.field_id <> old.field_id then
    select v.name || ' · ' || f.name into v_old_label
      from public.fields f join public.venues v on v.id = f.venue_id where f.id = old.field_id;
    select v.name || ' · ' || f.name into v_new_label
      from public.fields f join public.venues v on v.id = f.venue_id where f.id = new.field_id;
    update public.events set location = v_new_label
      where id = new.event_id and location = v_old_label;
  end if;
  return new;
end;
$$;

create trigger field_bookings_sync_moves
  after update of date, start_time, end_time, field_id on public.field_bookings
  for each row execute function public.sync_booking_moves();

-- 3. „abgelehnt“ nur, wenn der Admin den Wunsch selbst löscht (nicht beim Löschen des Termins)
create or replace function public.notify_field_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.field_bookings;
  v_kind text;
  v_title text;
  v_body text;
  v_days text[] := array['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
begin
  if tg_op = 'UPDATE' then
    -- bestätigt = der Admin nimmt den Wunsch an (nicht: Termin-Verschieben)
    if not (old.is_request and not new.is_request)
      or coalesce(current_setting('app.booking_sync', true), '') = 'on' then
      return new;
    end if;
    b := new;
    v_kind := 'field_request_confirmed';
    v_title := 'Feldwunsch bestätigt';
  else
    if not old.is_request or not public.is_admin()
      or (old.event_id is not null
          and not exists (select 1 from public.events e where e.id = old.event_id)) then
      return old;
    end if;
    b := old;
    v_kind := 'field_request_rejected';
    v_title := 'Feldwunsch abgelehnt';
  end if;

  select coalesce(t.name || ': ', '')
    || v_days[extract(isodow from b.date)::int] || '., ' || to_char(b.date, 'DD.MM.YYYY') || ', '
    || to_char(b.start_time, 'HH24:MI') || '–' || to_char(b.end_time, 'HH24:MI') || ' · '
    || v.name || ' · ' || f.name
  into v_body
  from public.fields f
  join public.venues v on v.id = f.venue_id
  left join public.teams t on t.id = b.team_id
  where f.id = b.field_id;

  insert into public.notifications (profile_id, kind, title, body, link)
  select distinct r.pid, v_kind, v_title, coalesce(v_body, ''), '/felder?datum=' || b.date
  from (
    select tt.profile_id as pid from public.team_trainers tt where tt.team_id = b.team_id
    union
    select b.created_by
  ) r
  where r.pid is not null
    and r.pid is distinct from auth.uid()
    and exists (select 1 from public.profiles p where p.id = r.pid);

  if tg_op = 'UPDATE' then
    return new;
  end if;
  return old;
end;
$$;
