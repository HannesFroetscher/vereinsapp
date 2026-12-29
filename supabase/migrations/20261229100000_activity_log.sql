-- Logbuch für Admins: wer hat wann was angelegt, geändert oder gelöscht, und Anmeldungen.
-- Befüllt nur über Trigger (und die Edge Function manage-user für Konten); niemand kann über die
-- API Einträge schreiben, ändern oder löschen. Einträge werden nach 12 Monaten entfernt.
-- Nicht protokolliert werden Inhalte von Notizen, Feedback und Trainerdaten (nur, dass sich etwas
-- geändert hat), anonymes Feedback gar nicht.

create table public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp(),
  user_id uuid references auth.users on delete set null,
  user_name text not null default '', -- Name zum Zeitpunkt der Aktion, bleibt nach dem Löschen
  area text not null,
  action text not null check (action in ('insert', 'update', 'delete', 'login')),
  summary text not null,
  details jsonb not null default '[]', -- [{ "label", "old", "new" }]
  ref_id uuid,
  search text generated always as (user_name || ' ' || summary || ' ' || details::text) stored
);
create index activity_log_at on public.activity_log (at desc);
create index activity_log_user on public.activity_log (user_id, at desc);

alter table public.activity_log enable row level security;
create policy activity_log_admin on public.activity_log
  for select to authenticated using ((select public.is_admin()));
revoke all on public.activity_log from anon, authenticated;
grant select on public.activity_log to authenticated;
grant select, insert, update, delete on public.activity_log to service_role;

-- ---------- Texte ----------
create function public.activity_time(ts timestamptz)
returns text language sql stable set search_path = '' as $$
  select to_char(ts at time zone 'Europe/Rome', 'DD.MM.YYYY HH24:MI');
$$;

create function public.activity_event(p_event uuid)
returns text language sql stable set search_path = '' as $$
  select initcap(e.type::text) || ' ' || t.name || coalesce(' gegen ' || nullif(e.opponent, ''), '')
    || ', ' || public.activity_time(e.starts_at)
  from public.events e join public.teams t on t.id = e.team_id where e.id = p_event;
$$;

create function public.activity_player(p_player uuid)
returns text language sql stable set search_path = '' as $$
  select p.last_name || ' ' || p.first_name || ' (' || t.name || ')'
  from public.players p join public.teams t on t.id = p.team_id where p.id = p_player;
$$;

create function public.activity_field(p_field uuid)
returns text language sql stable set search_path = '' as $$
  select v.name || ' · ' || f.name
  from public.fields f join public.venues v on v.id = f.venue_id where f.id = p_field;
$$;

create function public.activity_profile(p_profile uuid)
returns text language sql stable set search_path = '' as $$
  select coalesce(nullif(full_name, ''), username, 'Ohne Namen') from public.profiles where id = p_profile;
$$;

-- Bezeichnung einer Zeile, z. B. „Training U11, 14.09.2026 17:00“
create function public.activity_label(tbl text, r jsonb)
returns text language plpgsql stable set search_path = '' as $$
declare
  v_team text := (select name from public.teams where id = (r ->> 'team_id')::uuid);
  v_day text := to_char((r ->> 'date')::date, 'DD.MM.YYYY');
begin
  return case tbl
    when 'events' then initcap(r ->> 'type') || ' ' || coalesce(v_team, '')
      || coalesce(' gegen ' || nullif(r ->> 'opponent', ''), '')
      || ', ' || public.activity_time((r ->> 'starts_at')::timestamptz)
    when 'players' then (r ->> 'last_name') || ' ' || (r ->> 'first_name') || coalesce(' (' || v_team || ')', '')
    when 'player_notes' then public.activity_player((r ->> 'player_id')::uuid)
    when 'field_bookings' then concat_ws(', ',
      coalesce(v_team, nullif(r ->> 'note', ''), initcap(r ->> 'kind')),
      public.activity_field((r ->> 'field_id')::uuid),
      v_day || ' ' || left(r ->> 'start_time', 5) || '–' || left(r ->> 'end_time', 5))
    when 'field_open_weeks' then 'ab ' || to_char((r ->> 'week_start')::date, 'DD.MM.YYYY')
    when 'field_unavailable' then public.activity_field((r ->> 'field_id')::uuid) || ', ' || v_day
    when 'team_training_slots' then concat_ws(' ', v_team,
      (array['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'])[(r ->> 'weekday')::int],
      left(r ->> 'start_time', 5) || '–' || left(r ->> 'end_time', 5))
    when 'bus_trips' then concat_ws(', ',
      (select name from public.buses where id = (r ->> 'bus_id')::uuid),
      coalesce(public.activity_event((r ->> 'event_id')::uuid),
        (select title from public.club_events where id = (r ->> 'club_event_id')::uuid)))
    when 'camera_reservations' then public.activity_event((r ->> 'event_id')::uuid)
    when 'club_events' then (r ->> 'title') || ', ' || public.activity_time((r ->> 'starts_at')::timestamptz)
    when 'club_event_responses' then
      (select title from public.club_events where id = (r ->> 'event_id')::uuid)
      || ' (' || initcap(r ->> 'status') || ')'
    when 'team_trainers' then public.activity_profile((r ->> 'profile_id')::uuid) || ' – ' || coalesce(v_team, '')
    when 'profiles' then coalesce(nullif(r ->> 'full_name', ''), r ->> 'username', 'Ohne Namen')
    when 'trainer_details' then public.activity_profile((r ->> 'profile_id')::uuid)
    when 'trainer_history' then public.activity_profile((r ->> 'profile_id')::uuid)
    when 'trainer_licenses' then public.activity_profile((r ->> 'profile_id')::uuid)
    when 'feedback' then ''
    else coalesce(r ->> 'name', r ->> 'title', '')
  end;
end;
$$;

-- Lesbarer Wert eines Feldes; lange Texte werden nicht übernommen (null = nur „geändert“ zeigen)
create function public.activity_value(key text, v text)
returns text language plpgsql stable set search_path = '' as $$
begin
  if v is null or v = '' then return '–'; end if;
  return case
    when v in ('true', 'false') then case v when 'true' then 'ja' else 'nein' end
    when key in ('starts_at', 'ends_at', 'depart_at', 'return_at') then public.activity_time(v::timestamptz)
    when key in ('date', 'birth_date', 'starts_on', 'ends_on') then to_char(v::date, 'DD.MM.YYYY')
    when key in ('start_time', 'end_time') then left(v, 5)
    when key = 'field_id' then public.activity_field(v::uuid)
    when key = 'team_id' then (select name from public.teams where id = v::uuid)
    when key = 'venue_id' then (select name from public.venues where id = v::uuid)
    when key = 'bus_id' then (select name from public.buses where id = v::uuid)
    when key = 'weekday' then (array['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'])[v::int]
    when key in ('role', 'squad_role') then
      case v when 'co_trainer' then 'Co-Trainer' else initcap(v) end
    when key in ('type', 'kind', 'status') then initcap(v)
    else v
  end;
end;
$$;

-- Geänderte Felder zwischen zwei Fassungen einer Zeile
create function public.activity_diff(tbl text, o jsonb, n jsonb)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(
    case
      -- vertrauliche oder lange Inhalte: nur festhalten, dass sich das Feld geändert hat
      when tbl in ('player_notes', 'trainer_details', 'trainer_licenses', 'trainer_history')
        or e.key in ('file_path', 'event_id', 'club_event_id')
        or greatest(length(o ->> e.key), length(n ->> e.key)) > 120
      then jsonb_build_object('label', l.label, 'new', 'geändert')
      else jsonb_build_object('label', l.label,
        'old', public.activity_value(e.key, o ->> e.key),
        'new', public.activity_value(e.key, n ->> e.key))
    end order by l.label), '[]')
  from jsonb_object_keys(n) as e(key)
  cross join lateral (select coalesce('{
      "type": "Art", "kind": "Art", "starts_at": "Beginn", "ends_at": "Ende", "location": "Ort",
      "opponent": "Gegner", "is_home": "Heimspiel", "note": "Notiz", "goals_for": "Eigene Tore",
      "goals_against": "Gegentore", "report": "Spielbericht", "first_name": "Vorname",
      "last_name": "Nachname", "birth_date": "Geburtsdatum", "captain_role": "Kapitän",
      "is_active": "Aktiv", "squad_role": "Rolle", "home_club": "Stammverein", "body": "Text",
      "field_id": "Platz", "date": "Datum", "start_time": "Von", "end_time": "Bis",
      "team_id": "Mannschaft", "cabin": "Kabine", "cabin_guest": "Gästekabine",
      "with_buffer": "Kabinen-Kästchen davor", "is_request": "Wunsch", "event_id": "Termin",
      "club_event_id": "Vereinstermin", "bus_id": "Bus", "depart_at": "Abfahrt",
      "return_at": "Rückkehr", "title": "Titel", "important": "Wichtig", "status": "Rückmeldung",
      "weekday": "Wochentag", "venue_id": "Anlage", "name": "Name", "sort_order": "Reihenfolge",
      "color": "Farbe", "field_need": "Feldbedarf", "starts_on": "Beginn", "ends_on": "Ende",
      "is_current": "Aktuelle Saison", "full_name": "Name", "role": "Rolle",
      "username": "Benutzername", "phone": "Telefon", "email": "E-Mail", "address": "Adresse",
      "notes": "Bemerkungen", "number": "Nummer", "issued_on": "Ausgestellt am",
      "valid_until": "Gültig bis", "period": "Zeitraum", "club": "Verein", "team": "Mannschaft",
      "function": "Funktion", "category": "Kategorie", "procedure": "Ablauf",
      "principles": "Prinzipien", "players": "Spieler", "material": "Material",
      "coaching": "Coaching", "file_path": "Datei", "seats": "Sitzplätze", "done": "Erledigt",
      "cabin_auto": "Kabine automatisch"
    }'::jsonb ->> e.key, e.key) as label) l
  where (o -> e.key) is distinct from (n -> e.key)
    and e.key not in ('id', 'created_by', 'created_at', 'updated_by', 'updated_at', 'opened_by',
      'opened_at', 'report_updated_by', 'report_updated_at', 'series_id', 'file_type');
$$;

-- ---------- Schreiben ----------
create function public.write_activity(
  p_user uuid, p_area text, p_action text, p_summary text, p_details jsonb default '[]', p_ref uuid default null
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activity_log (user_id, user_name, area, action, summary, details, ref_id)
  values (p_user, coalesce(public.activity_profile(p_user), ''), p_area, p_action, p_summary,
    coalesce(p_details, '[]'), p_ref);
  delete from public.activity_log where at < now() - interval '12 months';
end;
$$;

-- Ein Eintrag je Anweisung. Argumente: Bereich, Bezeichnung.
-- Nur Aktionen angemeldeter Personen; Folgeänderungen (Cascade, andere Trigger) nicht.
-- Ein Fehler beim Protokollieren darf die eigentliche Aktion nie verhindern.
create function public.log_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_tbl text := tg_table_name;
  v_op text := lower(tg_op);
  v_noun text := tg_argv[1];
  v_verb text;
  v_rows jsonb; -- [{ "label", "diff", "row" }]
  v_first jsonb;
  v_n int;
  v_details jsonb;
begin
  if auth.uid() is null or pg_trigger_depth() > 1 then return null; end if;

  if tg_op = 'INSERT' then
    select jsonb_agg(jsonb_build_object('label', public.activity_label(v_tbl, to_jsonb(r)), 'row', to_jsonb(r)))
      into v_rows from new_rows r;
  elsif tg_op = 'DELETE' then
    select jsonb_agg(jsonb_build_object('label', public.activity_label(v_tbl, to_jsonb(r)), 'row', to_jsonb(r)))
      into v_rows from old_rows r;
  else
    with o as (select to_jsonb(r) as j from old_rows r),
      n as (select to_jsonb(r) as j from new_rows r),
      d as (
        select n.j, o.j as oj, public.activity_diff(v_tbl, o.j, n.j) as diff
        from n join o on coalesce(n.j ->> 'id', concat_ws('|', n.j ->> 'event_id', n.j ->> 'user_id', n.j ->> 'profile_id', n.j ->> 'field_id', n.j ->> 'date'))
          = coalesce(o.j ->> 'id', concat_ws('|', o.j ->> 'event_id', o.j ->> 'user_id', o.j ->> 'profile_id', o.j ->> 'field_id', o.j ->> 'date'))
      )
    select jsonb_agg(jsonb_build_object('label', public.activity_label(v_tbl, d.j), 'row', d.j,
        'old', d.oj, 'diff', d.diff))
      into v_rows from d where d.diff <> '[]';
  end if;

  -- anonymes Feedback: keine Spur, wer es geschrieben hat
  if v_tbl = 'feedback' and tg_op = 'INSERT' then
    select jsonb_agg(x) into v_rows from jsonb_array_elements(v_rows) x where x #>> '{row,user_id}' is not null;
  end if;

  v_n := coalesce(jsonb_array_length(v_rows), 0);
  if v_n = 0 then return null; end if;
  v_first := v_rows -> 0;

  v_verb := case tg_op when 'INSERT' then 'angelegt' when 'DELETE' then 'gelöscht' else 'geändert' end;
  if v_tbl = 'field_bookings' then
    if tg_op = 'UPDATE' and (v_first #>> '{old,is_request}')::boolean and not (v_first #>> '{row,is_request}')::boolean then
      v_noun := 'Feldwunsch';
      v_verb := 'bestätigt';
    elsif (v_first #>> '{row,is_request}')::boolean then
      v_noun := 'Feldwunsch';
    end if;
  elsif v_tbl = 'field_open_weeks' then
    v_verb := case tg_op when 'INSERT' then 'für Trainer geöffnet' else 'für Trainer geschlossen' end;
  elsif v_tbl = 'field_unavailable' then
    v_verb := case tg_op when 'INSERT' then 'nicht bespielbar' when 'DELETE' then 'wieder bespielbar' else v_verb end;
  elsif v_tbl = 'camera_reservations' then
    v_verb := case tg_op when 'INSERT' then 'reserviert' when 'DELETE' then 'freigegeben' else v_verb end;
  elsif v_tbl = 'team_trainers' then
    v_verb := case tg_op when 'INSERT' then 'zugeordnet' else 'entfernt' end;
  elsif v_tbl = 'club_event_responses' then
    v_verb := case tg_op when 'INSERT' then 'abgegeben' when 'DELETE' then 'zurückgenommen' else v_verb end;
  elsif v_tbl = 'feedback' and tg_op = 'INSERT' then
    v_verb := 'gesendet';
  end if;

  if v_n = 1 then
    v_details := coalesce(v_first -> 'diff', '[]');
  else
    -- mehrere Zeilen auf einmal (Serie, Import): ein Eintrag mit Liste (höchstens 100)
    select jsonb_agg(jsonb_build_object('label', x ->> 'label', 'new',
        (select string_agg((f ->> 'label') || ': ' || coalesce((f ->> 'old') || ' → ', '') || (f ->> 'new'), '; ')
         from jsonb_array_elements(x -> 'diff') f)))
      into v_details
      from (select e.x from jsonb_array_elements(v_rows) with ordinality as e(x, i) where e.i <= 100 order by e.i) s;
  end if;

  perform public.write_activity(auth.uid(), tg_argv[0], v_op,
    case when v_n > 1 then v_n || ' × ' else '' end || v_noun || ' ' || v_verb
      || coalesce(': ' || nullif(v_first ->> 'label', ''), '') || case when v_n > 1 then ' u. a.' else '' end,
    v_details);
  return null;
exception when others then
  raise warning 'Logbuch: % (%)', sqlerrm, tg_table_name;
  return null;
end;
$$;

-- Präsenz: viele einzelne Klicks. Änderungen derselben Person am selben Termin innerhalb von
-- 30 Minuten werden zu einem Eintrag zusammengefasst (je Spieler: erster alter, letzter neuer Wert).
create function public.log_attendance_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  c record;
  v_id bigint;
  v_old jsonb;
  v_all jsonb;
  v_summary text;
begin
  if auth.uid() is null or pg_trigger_depth() > 1 then return null; end if;

  for c in execute 'select event_id, jsonb_agg(jsonb_build_object(''key'', player_id,
        ''label'', public.activity_player(player_id),
        ''old'', coalesce(initcap(o), ''–''), ''new'', coalesce(initcap(n), ''–''))) as items from (' ||
      case tg_op
        when 'INSERT' then 'select event_id, player_id, null::text as o, status::text as n from new_rows'
        when 'DELETE' then 'select event_id, player_id, status::text as o, null::text as n from old_rows'
        else 'select n.event_id, n.player_id, o.status::text as o, n.status::text as n
              from new_rows n join old_rows o using (event_id, player_id) where n.status <> o.status'
      end || ') x group by event_id'
  loop
    select id, details into v_id, v_old from public.activity_log
      where user_id = auth.uid() and area = 'praesenz' and ref_id = c.event_id
        and at > now() - interval '30 minutes'
      order by at desc limit 1 for update;
    select coalesce(jsonb_agg(jsonb_build_object('key', k, 'label', lbl, 'old', o, 'new', n) order by lbl), '[]')
      into v_all
      from (
        select coalesce(a.x ->> 'key', b.x ->> 'key') as k, coalesce(b.x ->> 'label', a.x ->> 'label') as lbl,
          coalesce(a.x ->> 'old', b.x ->> 'old') as o, coalesce(b.x ->> 'new', a.x ->> 'new') as n
        from jsonb_array_elements(coalesce(v_old, '[]')) as a(x)
        full join jsonb_array_elements(c.items) as b(x) on a.x ->> 'key' = b.x ->> 'key'
      ) m where o <> n;

    v_summary := 'Präsenz eingetragen: ' || coalesce(public.activity_event(c.event_id), 'Termin')
      || ' (' || jsonb_array_length(v_all) || case jsonb_array_length(v_all) when 1 then ' Person)' else ' Personen)' end;
    if v_id is null then
      perform public.write_activity(auth.uid(), 'praesenz', 'update', v_summary, v_all, c.event_id);
    elsif v_all = '[]' then
      delete from public.activity_log where id = v_id; -- alles wieder rückgängig gemacht
    else
      update public.activity_log set at = clock_timestamp(), summary = v_summary, details = v_all where id = v_id;
    end if;
  end loop;
  return null;
exception when others then
  raise warning 'Logbuch: % (attendance)', sqlerrm;
  return null;
end;
$$;

-- Anmeldungen: Supabase Auth setzt last_sign_in_at bei jeder Anmeldung
create function public.log_sign_in()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_activity(new.id, 'anmeldung', 'login', 'Angemeldet');
  return null;
exception when others then
  raise warning 'Logbuch: % (Anmeldung)', sqlerrm;
  return null;
end;
$$;
create trigger activity_sign_in after update of last_sign_in_at on auth.users
  for each row when (new.last_sign_in_at is distinct from old.last_sign_in_at)
  execute function public.log_sign_in();

-- Nur intern benutzt, nicht über die API aufrufbar
revoke execute on function
  public.activity_time(timestamptz), public.activity_event(uuid), public.activity_player(uuid),
  public.activity_field(uuid), public.activity_profile(uuid), public.activity_label(text, jsonb),
  public.activity_value(text, text), public.activity_diff(text, jsonb, jsonb),
  public.write_activity(uuid, text, text, text, jsonb, uuid),
  public.log_activity(), public.log_attendance_activity(), public.log_sign_in()
from public, anon, authenticated;
grant execute on function public.write_activity(uuid, text, text, text, jsonb, uuid) to service_role;

-- ---------- Trigger je Tabelle ----------
do $$
declare
  t record;
begin
  for t in select * from (values
    ('events', 'termine', 'Termin'),
    ('players', 'kader', 'Person im Kader'),
    ('player_notes', 'kader', 'Notiz'),
    ('field_bookings', 'feldplan', 'Feldbuchung'),
    ('field_open_weeks', 'feldplan', 'Woche'),
    ('field_unavailable', 'feldplan', 'Platz'),
    ('team_training_slots', 'feldplan', 'Trainingszeit'),
    ('bus_trips', 'busse', 'Busfahrt'),
    ('buses', 'busse', 'Bus'),
    ('camera_reservations', 'busse', 'Veo-Kamera'),
    ('club_events', 'vereinstermine', 'Vereinstermin'),
    ('club_event_responses', 'vereinstermine', 'Rückmeldung'),
    ('teams', 'verwaltung', 'Mannschaft'),
    ('seasons', 'verwaltung', 'Saison'),
    ('profiles', 'benutzer', 'Profil'),
    ('team_trainers', 'benutzer', 'Mannschaft'),
    ('trainer_details', 'benutzer', 'Trainerdaten'),
    ('trainer_licenses', 'benutzer', 'Lizenz'),
    ('trainer_history', 'benutzer', 'Trainerhistorie'),
    ('training_units', 'training', 'Trainingsübung'),
    ('club_documents', 'dokumente', 'Dokument'),
    ('feedback', 'feedback', 'Feedback')
  ) as v(tbl, area, noun)
  loop
    execute format('create trigger activity_insert after insert on public.%I referencing new table as new_rows
      for each statement execute function public.log_activity(%L, %L)', t.tbl, t.area, t.noun);
    execute format('create trigger activity_update after update on public.%I
      referencing old table as old_rows new table as new_rows
      for each statement execute function public.log_activity(%L, %L)', t.tbl, t.area, t.noun);
    execute format('create trigger activity_delete after delete on public.%I referencing old table as old_rows
      for each statement execute function public.log_activity(%L, %L)', t.tbl, t.area, t.noun);
  end loop;
end;
$$;
create trigger activity_insert after insert on public.attendance referencing new table as new_rows
  for each statement execute function public.log_attendance_activity();
create trigger activity_update after update on public.attendance
  referencing old table as old_rows new table as new_rows
  for each statement execute function public.log_attendance_activity();
create trigger activity_delete after delete on public.attendance referencing old table as old_rows
  for each statement execute function public.log_attendance_activity();

-- ---------- Profile löschen ----------
-- Beim Löschen eines Kontos setzt Postgres report_updated_by auf NULL; der Trigger stellte den
-- alten Wert wieder her, der dann auf ein gelöschtes Konto zeigte.
create or replace function public.set_report_meta()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.goals_for is not null or new.goals_against is not null or new.report is not null)
     and new.type not in ('meisterschaft', 'freundschaftsspiel', 'turnier') then
    raise exception 'Ergebnis und Spielbericht gibt es nur bei Spielen';
  end if;
  if tg_op = 'INSERT'
     or new.goals_for is distinct from old.goals_for
     or new.goals_against is distinct from old.goals_against
     or new.report is distinct from old.report then
    if new.goals_for is not null or new.goals_against is not null or new.report is not null then
      new.report_updated_at := now();
      new.report_updated_by := auth.uid();
    end if;
  else
    new.report_updated_at := old.report_updated_at;
    if not (new.report_updated_by is null
            and not exists (select 1 from public.profiles where id = old.report_updated_by)) then
      new.report_updated_by := old.report_updated_by;
    end if;
  end if;
  return new;
end;
$$;
