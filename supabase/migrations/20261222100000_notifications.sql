-- Mitteilungen in der App (keine Push-/E-Mail-Nachrichten): zuerst für Feldwünsche.
-- Bestätigt oder lehnt der Admin einen Feldwunsch ab, bekommen die Trainer der Mannschaft
-- (und wer den Wunsch eingetragen hat) eine Mitteilung auf der Startseite.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('field_request_confirmed', 'field_request_rejected')),
  title text not null,
  body text not null,
  link text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_unread on public.notifications (profile_id, created_at desc)
  where read_at is null;

alter table public.notifications enable row level security;
-- jeder sieht, liest (read_at) und löscht nur die eigenen; angelegt wird nur per Trigger
create policy notifications_select on public.notifications for select to authenticated
  using (profile_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create policy notifications_delete on public.notifications for delete to authenticated
  using (profile_id = (select auth.uid()));
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;

-- Nur read_at darf geändert werden
create or replace function public.notifications_only_read()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.profile_id <> old.profile_id or new.kind <> old.kind or new.title <> old.title
    or new.body <> old.body or new.link is distinct from old.link
    or new.created_at <> old.created_at then
    raise exception 'Mitteilungen können nur als gelesen markiert werden';
  end if;
  return new;
end;
$$;
create trigger notifications_only_read before update on public.notifications
  for each row execute function public.notifications_only_read();

-- Mitteilung an Trainer der Mannschaft und Ersteller des Wunsches (ohne den Handelnden)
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
    if not (old.is_request and not new.is_request) then
      return new;
    end if;
    b := new;
    v_kind := 'field_request_confirmed';
    v_title := 'Feldwunsch bestätigt';
  else
    -- abgelehnt = der Admin löscht einen Wunsch (nicht: Trainer zieht eigenen zurück)
    if not old.is_request or not public.is_admin() then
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

create trigger field_bookings_notify_confirm after update of is_request on public.field_bookings
  for each row execute function public.notify_field_request();
create trigger field_bookings_notify_reject after delete on public.field_bookings
  for each row execute function public.notify_field_request();
