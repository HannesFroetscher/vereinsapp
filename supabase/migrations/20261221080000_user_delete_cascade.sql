-- Benutzer löschen: Beim Löschen eines Kontos setzt Postgres Verweise (created_by) auf NULL bzw.
-- löscht Zu-/Absagen. Einige Trigger stellten created_by wieder her oder schrieben einen
-- Protokolleintrag mit dem gelöschten Benutzer; das brach das Löschen ab. Jetzt: Ist das Profil
-- schon weg, bleibt NULL stehen bzw. wird nichts protokolliert.

create or replace function public.protect_event_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not (new.created_by is null
          and not exists (select 1 from public.profiles where id = old.created_by)) then
    new.created_by := old.created_by;
  end if;
  new.created_at := old.created_at;
  if new.team_id is distinct from old.team_id then
    raise exception 'Ein Termin kann nicht die Mannschaft wechseln';
  end if;
  return new;
end;
$$;

create or replace function public.touch_player_note()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if not (new.created_by is null
          and not exists (select 1 from public.profiles where id = old.created_by)) then
    new.created_by := old.created_by;
  end if;
  new.created_at := old.created_at;
  return new;
end;
$$;

create or replace function public.log_club_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    -- Konto wird gelöscht: kein Protokoll (der Eintrag würde auf den gelöschten Benutzer zeigen)
    if exists (select 1 from auth.users where id = old.user_id) then
      insert into public.club_event_response_log (event_id, user_id, old_status, new_status)
      values (old.event_id, old.user_id, old.status, null);
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.status = new.status then
    return new;
  end if;
  insert into public.club_event_response_log (event_id, user_id, old_status, new_status)
  values (new.event_id, new.user_id, case when tg_op = 'UPDATE' then old.status end, new.status);
  return new;
end;
$$;
