-- Admins dürfen einen Platz mit bis zu drei Mannschaften gleichzeitig belegen (bisher zwei).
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
      if v_count >= 3 then
        raise exception 'Platz ist bereits von drei Mannschaften belegt';
      end if;
    end loop;
  end if;
  return new;
end;
$$;
