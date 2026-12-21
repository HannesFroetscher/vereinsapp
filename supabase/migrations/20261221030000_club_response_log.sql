-- Verlauf der Zu-/Absagen: jede neue, geänderte oder zurückgenommene Rückmeldung wird
-- festgehalten, damit Admins sehen, wer seine Entscheidung geändert hat. Nur Admins lesen.
create table public.club_event_response_log (
  id bigint generated always as identity primary key,
  event_id uuid not null references public.club_events on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  old_status text,
  new_status text,
  changed_at timestamptz not null default now()
);
create index club_event_response_log_event on public.club_event_response_log (event_id, changed_at);
alter table public.club_event_response_log enable row level security;
create policy club_event_response_log_admin on public.club_event_response_log
  for select to authenticated using (public.is_admin());
grant select on public.club_event_response_log to authenticated;
grant select, insert, update, delete on public.club_event_response_log to service_role;

create or replace function public.log_club_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    insert into public.club_event_response_log (event_id, user_id, old_status, new_status)
    values (old.event_id, old.user_id, old.status, null);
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

create trigger club_event_responses_log
  after insert or update or delete on public.club_event_responses
  for each row execute function public.log_club_response();
