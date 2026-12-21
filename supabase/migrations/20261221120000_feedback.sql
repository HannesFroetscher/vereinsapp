-- Feedback an den Verein: Trainer schreiben eine Nachricht an die Admins (optional anonym).
-- Trainer sehen nur ihr eigenes, nicht anonymes Feedback; Admins sehen alles und markieren es
-- als erledigt. Bei anonymem Feedback wird kein Absender gespeichert.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  message text not null check (char_length(btrim(message)) between 1 and 4000),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index feedback_created on public.feedback (created_at desc);
alter table public.feedback enable row level security;

create policy feedback_insert on public.feedback for insert to authenticated
  with check (user_id is null or user_id = (select auth.uid()));
create policy feedback_select on public.feedback for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy feedback_admin_update on public.feedback for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy feedback_admin_delete on public.feedback for delete to authenticated
  using ((select public.is_admin()));
grant select, insert, update, delete on public.feedback to authenticated, service_role;
