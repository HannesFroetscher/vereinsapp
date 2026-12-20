-- Vereinstermine (Sitzungen, Fortbildungen, Veranstaltungen …) für alle, ohne Mannschaft.
-- Nur Admins tragen sie ein; „wichtig“ markierte erscheinen auf der Startseite unter „Demnächst“.
create type public.club_event_kind as enum ('sitzung', 'fortbildung', 'veranstaltung', 'sonstiges');

create table public.club_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  kind public.club_event_kind not null default 'sonstiges',
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text check (char_length(location) <= 120),
  note text check (char_length(note) <= 1000),
  important boolean not null default false,
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index club_events_starts on public.club_events (starts_at);
alter table public.club_events enable row level security;
create policy club_events_select on public.club_events for select to authenticated using (true);
create policy club_events_admin on public.club_events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.club_events to authenticated, service_role;
