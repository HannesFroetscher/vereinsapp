-- Spiele und ganze Felder für Trainer:
-- 1. Trainer buchen Spiele in freigegebenen Wochen selbst (bisher nur als Wunsch); in nicht
--    freigegebenen Wochen bleibt es beim Wunsch. Sonstiges bleibt immer Wunsch, Sperren nur Admin.
-- 2. Selbst eingetragene Spiele dürfen Trainer auch wieder löschen (vom Admin vergebene nicht).
-- 3. change_event_field kann ein ganzes Feld (alle Plätze mit gleichem full_field_key) buchen.
-- 4. Beide Hälften gemeinsam bestätigt/abgelehnt → eine Mitteilung.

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
    -- Trainings und Spiele buchen Trainer selbst, Sonstiges nur als Wunsch, Sperren nie
    if new.kind = 'sperre' or (new.kind not in ('training', 'spiel') and not new.is_request) then
      raise exception 'Trainer können nur Trainings und Spiele buchen – anderes bitte als Wunsch eintragen';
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

drop policy field_bookings_delete on public.field_bookings;
create policy field_bookings_delete on public.field_bookings for delete to authenticated
  using (
    public.is_admin()
    or (
      (kind = 'training' or is_request or (kind = 'spiel' and created_by = (select auth.uid())))
      and public.is_trainer_of(team_id)
    )
  );

-- Neue Signatur: Aufrufe mit zwei Argumenten (ältere App-Versionen) funktionieren weiter
drop function public.change_event_field(uuid, uuid);
create function public.change_event_field(
  p_event_id uuid,
  p_field_id uuid,
  p_whole_field boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text := 'Europe/Rome';
  e public.events;
  old_b public.field_bookings;
  v_admin boolean := public.is_admin();
  v_date date;
  v_start time;
  v_end time;
  v_kind public.booking_kind;
  v_request boolean;
begin
  select * into e from public.events where id = p_event_id;
  if not found then
    raise exception 'Termin nicht gefunden';
  end if;
  if not public.is_trainer_of(e.team_id) then
    raise exception 'Nur Trainer der Mannschaft oder der Admin ändern den Platz';
  end if;

  select * into old_b from public.field_bookings
    where event_id = e.id order by created_at limit 1;

  v_date := (e.starts_at at time zone v_tz)::date;
  v_start := (e.starts_at at time zone v_tz)::time;
  v_end := coalesce((e.ends_at at time zone v_tz)::time, v_start + interval '90 minutes');
  v_kind := case
    when e.type in ('meisterschaft', 'freundschaftsspiel', 'turnier') then 'spiel'
    when e.type in ('training', 'hallentraining') then 'training'
    else 'sonstiges' end::public.booking_kind;
  v_request := not v_admin and (
    v_kind not in ('training', 'spiel') or not exists (
      select 1 from public.field_open_weeks ow
      where ow.week_start = v_date - (extract(isodow from v_date)::int - 1)
    )
  );

  -- alte Buchungen entfernen, ohne „Wunsch abgelehnt“-Mitteilung
  perform set_config('app.field_change', 'on', true);
  delete from public.field_bookings where event_id = e.id;
  perform set_config('app.field_change', 'off', true);

  if p_field_id is not null then
    insert into public.field_bookings
      (field_id, date, start_time, end_time, team_id, kind, cabin, with_buffer, event_id, is_request)
    select f.id, v_date, v_start, v_end, e.team_id, v_kind, old_b.cabin,
           coalesce(old_b.with_buffer, true), e.id, v_request
    from public.fields f
    where f.id = p_field_id
      or (p_whole_field and f.full_field_key = (
        select x.full_field_key from public.fields x where x.id = p_field_id
      ))
    order by f.sort_order;
  end if;
end;
$$;

revoke all on function public.change_event_field(uuid, uuid, boolean) from public, anon;
grant execute on function public.change_event_field(uuid, uuid, boolean) to authenticated, service_role;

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
  v_prefix text;
  v_field text;
  v_pid uuid;
  v_before text;
  v_days text[] := array['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
begin
  if tg_op = 'UPDATE' then
    if not (old.is_request and not new.is_request)
      or coalesce(current_setting('app.booking_sync', true), '') = 'on' then
      return new;
    end if;
    b := new;
    v_kind := 'field_request_confirmed';
    v_title := 'Feldwunsch bestätigt';
  else
    if not old.is_request or not public.is_admin()
      or coalesce(current_setting('app.field_change', true), '') = 'on'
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
    || v.name || ' · ',
    f.name
  into v_prefix, v_field
  from public.fields f
  join public.venues v on v.id = f.venue_id
  left join public.teams t on t.id = b.team_id
  where f.id = b.field_id;

  for v_pid in
    select distinct r.pid
    from (
      select tt.profile_id as pid from public.team_trainers tt where tt.team_id = b.team_id
      union
      select b.created_by
    ) r
    where r.pid is not null
      and r.pid is distinct from auth.uid()
      and exists (select 1 from public.profiles p where p.id = r.pid)
  loop
    -- Ganzes Feld: beide Hälften werden gemeinsam (in einer Transaktion) bestätigt bzw. abgelehnt
    -- → eine Mitteilung mit beiden Plätzen statt zwei
    v_before := null;
    delete from public.notifications n
      where n.profile_id = v_pid and n.kind = v_kind and n.created_at = now()
        and starts_with(n.body, v_prefix)
      returning substr(n.body, length(v_prefix) + 1) into v_before;
    insert into public.notifications (profile_id, kind, title, body, link)
    values (
      v_pid, v_kind, v_title,
      coalesce(v_prefix || coalesce(v_before || ' + ', '') || v_field, ''),
      '/felder?datum=' || b.date
    );
  end loop;

  if tg_op = 'UPDATE' then
    return new;
  end if;
  return old;
end;
$$;
