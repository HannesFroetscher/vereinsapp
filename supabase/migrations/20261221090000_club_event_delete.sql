-- Vereinstermin löschen: Die Zu-/Absagen werden per Cascade mitgelöscht. Der Protokoll-Trigger
-- schrieb dabei einen Eintrag zum gerade gelöschten Termin und brach das Löschen ab. Jetzt wird
-- beim Löschen nur protokolliert, wenn Termin und Benutzer noch existieren (also eine echte
-- Rücknahme der Rückmeldung).
create or replace function public.log_club_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from auth.users where id = old.user_id)
       and exists (select 1 from public.club_events where id = old.event_id) then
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
