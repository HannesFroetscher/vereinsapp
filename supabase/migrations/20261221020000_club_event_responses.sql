-- Zu- und Absagen der Trainer zu Vereinsterminen. Jeder sieht die Rückmeldungen (Namen aus
-- profiles), ändern darf jeder nur seine eigene.
create table public.club_event_responses (
  event_id uuid not null references public.club_events on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  status text not null check (status in ('zusage', 'absage')),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.club_event_responses enable row level security;
create policy club_event_responses_select on public.club_event_responses
  for select to authenticated using (true);
create policy club_event_responses_insert on public.club_event_responses
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy club_event_responses_update on public.club_event_responses
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy club_event_responses_delete on public.club_event_responses
  for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.club_event_responses to authenticated, service_role;
