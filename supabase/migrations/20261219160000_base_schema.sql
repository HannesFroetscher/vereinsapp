-- AP-1.3: Basis-Schema (Saisonen, Mannschaften, Profile, Trainer-Zuordnung, Spieler) mit RLS.
-- Grundregel: Angemeldete lesen alles; schreiben nur in ihren Mannschaften; Admins alles; anon nichts.

create type public.app_role as enum ('trainer', 'admin');

-- ---------- Tabellen ----------
create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  constraint seasons_dates_check check (ends_on > starts_on)
);
create unique index seasons_one_current on public.seasons (is_current) where is_current;

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons on delete cascade,
  name text not null,
  sort_order int not null default 0,
  unique (season_id, name)
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  role public.app_role not null default 'trainer',
  created_at timestamptz not null default now()
);

create table public.team_trainers (
  team_id uuid not null references public.teams on delete cascade,
  profile_id uuid not null references public.profiles on delete cascade,
  primary key (team_id, profile_id)
);
create index team_trainers_profile_idx on public.team_trainers (profile_id);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams on delete cascade,
  first_name text not null,
  last_name text not null,
  birth_date date,
  captain_role text check (captain_role in ('C', 'VC')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index players_team_idx on public.players (team_id);
-- Höchstens ein Kapitän (C) und ein Vizekapitän (VC) je Mannschaft.
create unique index players_one_captain_role on public.players (team_id, captain_role)
  where captain_role is not null;

-- ---------- Hilfsfunktionen für Rechte ----------
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create function public.is_trainer_of(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.team_trainers tt
    where tt.team_id = p_team_id and tt.profile_id = auth.uid()
  );
$$;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_trainer_of(uuid) from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_trainer_of(uuid) to authenticated, service_role;

-- ---------- Profil automatisch anlegen ----------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Rollenänderung nur durch Admins ----------
-- Gilt für Anfragen über die API (Rollen anon/authenticated); service_role und postgres sind ausgenommen.
create function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user in ('anon', 'authenticated')
     and not public.is_admin() then
    raise exception 'Nur Admins dürfen Rollen ändern' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------- Row Level Security ----------
alter table public.seasons enable row level security;
alter table public.teams enable row level security;
alter table public.profiles enable row level security;
alter table public.team_trainers enable row level security;
alter table public.players enable row level security;

-- Lesen: alle Angemeldeten
create policy "seasons_select" on public.seasons for select to authenticated using (true);
create policy "teams_select" on public.teams for select to authenticated using (true);
create policy "profiles_select" on public.profiles for select to authenticated using (true);
create policy "team_trainers_select" on public.team_trainers for select to authenticated using (true);
create policy "players_select" on public.players for select to authenticated using (true);

-- Saisonen, Mannschaften, Zuordnungen: nur Admins schreiben
create policy "seasons_admin_write" on public.seasons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "teams_admin_write" on public.teams for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "team_trainers_admin_write" on public.team_trainers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Profile: eigenes Profil ändern (Rolle schützt der Trigger), Admin alles
create policy "profiles_update_own_or_admin" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles_admin_delete" on public.profiles for delete to authenticated
  using ((select public.is_admin()));

-- Spieler: Trainer der Mannschaft oder Admin
create policy "players_insert" on public.players for insert to authenticated
  with check (public.is_trainer_of(team_id));
create policy "players_update" on public.players for update to authenticated
  using (public.is_trainer_of(team_id)) with check (public.is_trainer_of(team_id));
create policy "players_delete" on public.players for delete to authenticated
  using (public.is_trainer_of(team_id));
