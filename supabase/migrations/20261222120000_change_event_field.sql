-- Platz eines bestehenden Termins ändern („Termin bearbeiten“): ersetzt die Platzbuchungen des
-- Termins durch eine Buchung auf dem neuen Platz zur Zeit des Termins (oder entfernt sie bei
-- p_field_id null). Es gelten die üblichen Regeln von check_field_booking: Trainer buchen in
-- freigegebenen Wochen Trainings fest, sonst (geschlossene Woche, Spiele) als Wunsch; der Admin
-- bucht fest. Wer es aufrufen darf: Trainer der Mannschaft und Admin.

create or replace function public.change_event_field(p_event_id uuid, p_field_id uuid)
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
    v_kind <> 'training' or not exists (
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
    values
      (p_field_id, v_date, v_start, v_end, e.team_id, v_kind, old_b.cabin,
       coalesce(old_b.with_buffer, true), e.id, v_request);
  end if;
end;
$$;

revoke all on function public.change_event_field(uuid, uuid) from public, anon;
grant execute on function public.change_event_field(uuid, uuid) to authenticated, service_role;

-- notify_field_request: Platzwechsel über change_event_field ist keine Ablehnung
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
