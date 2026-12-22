-- Feldwünsche: Trainer tragen in nicht freigegebenen Wochen einen Wunsch ein (is_request),
-- der Admin bestätigt ihn mit einem Klick (is_request → false). Wünsche blockieren nichts und
-- dürfen sich überschneiden. In freigegebenen Wochen dürfen Trainer auch belegte Plätze buchen
-- (höchstens drei Belegungen gleichzeitig, wie beim Admin); die App weist auf die Belegung hin.

alter table public.field_bookings
  add column is_request boolean not null default false;
create index field_bookings_requests on public.field_bookings (date) where is_request;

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
  -- Nur der Admin bestätigt Wünsche (Trainer dürfen ohnehin nicht ändern, RLS)
  if tg_op = 'UPDATE' and old.is_request and not new.is_request and not v_admin then
    raise exception 'Nur der Admin bestätigt Feldwünsche';
  end if;
  -- gleichzeitige Buchungen desselben Platzes und Tages nacheinander prüfen
  perform pg_advisory_xact_lock(hashtext(new.field_id::text || new.date::text));

  if not v_admin and not v_sync then
    -- Spiele und Sonstiges vergibt der Admin: Trainer tragen sie nur als Wunsch ein
    if new.kind = 'sperre' or (new.kind <> 'training' and not new.is_request) then
      raise exception 'Trainer können nur Trainings buchen – Spiele bitte als Wunsch eintragen';
    end if;
    -- graues Kästchen (Aufbaupuffer) ist für Trainer Pflicht; Notizen pflegt nur der Admin
    new.with_buffer := true;
    new.note := null;
    new.cabin_guest := null;
    v_from := public.booking_from(new.start_time, true);
    if not new.is_request and not exists (
      select 1 from public.field_open_weeks ow
      where ow.week_start = new.date - (extract(isodow from new.date)::int - 1)
    ) then
      raise exception 'Die Feldbuchung für diesen Zeitraum ist noch nicht freigegeben – bitte als Wunsch eintragen';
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

  -- Wünsche belegen nichts: keine Prüfung auf Überschneidung
  if new.is_request then
    return new;
  end if;

  -- Sperren vertragen keine andere Belegung
  if exists (
    select 1 from public.field_bookings b
    where b.field_id = new.field_id and b.date = new.date and b.id <> new.id and not b.is_request
      and public.booking_from(b.start_time, b.with_buffer) < new.end_time
      and b.end_time > v_from
      and (b.kind = 'sperre' or new.kind = 'sperre')
  ) then
    raise exception 'Platz ist in dieser Zeit gesperrt oder belegt';
  end if;

  -- höchste Zahl gleichzeitiger Buchungen im neuen Zeitraum (Prüfpunkte: alle Beginne),
  -- für Admin und Trainer gleich
  for v_point in
    select v_from
    union
    select public.booking_from(b.start_time, b.with_buffer)
    from public.field_bookings b
    where b.field_id = new.field_id and b.date = new.date and b.id <> new.id and not b.is_request
      and public.booking_from(b.start_time, b.with_buffer) > v_from
      and public.booking_from(b.start_time, b.with_buffer) < new.end_time
  loop
    select count(*) into v_count
    from public.field_bookings b
    where b.field_id = new.field_id and b.date = new.date and b.id <> new.id and not b.is_request
      and public.booking_from(b.start_time, b.with_buffer) <= v_point
      and b.end_time > v_point;
    if v_count >= 3 then
      raise exception 'Platz ist bereits von drei Mannschaften belegt';
    end if;
  end loop;
  return new;
end;
$$;

-- Trainer ziehen eigene Wünsche zurück (auch Spiel-Wünsche); feste Buchungen wie bisher nur Trainings
drop policy field_bookings_delete on public.field_bookings;
create policy field_bookings_delete on public.field_bookings for delete to authenticated
  using (
    public.is_admin()
    or ((kind = 'training' or is_request) and public.is_trainer_of(team_id))
  );
