-- Benutzerverwaltung ohne E-Mail-Einladung: Admins legen Konten mit Benutzername und Passwort an
-- (Edge Function manage-user, Service-Role nur dort). Dazu Trainerdaten (Kontakt, Lizenzen,
-- Trainerhistorie), sichtbar nur für die Person selbst und Admins.

-- Benutzername: klein, 3–30 Zeichen a–z 0–9 . _ -; nur über die Edge Function änderbar
alter table public.profiles
  add column username text unique check (username ~ '^[a-z0-9._-]{3,30}$');

create or replace function public.protect_profile_role()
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
  if new.username is distinct from old.username
     and current_user in ('anon', 'authenticated') then
    raise exception 'Benutzername nur über die Benutzerverwaltung änderbar' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Neues Konto: Benutzername aus den Metadaten übernehmen (wenn die Function ihn mitgibt)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'username', '')
  );
  return new;
end;
$$;

-- Kontakt- und Stammdaten eines Trainers
create table public.trainer_details (
  profile_id uuid primary key references public.profiles on delete cascade,
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 254),
  birth_date date,
  address text check (char_length(address) <= 300),
  notes text check (char_length(notes) <= 2000),
  updated_at timestamptz not null default now()
);

-- Trainerlizenzen (z. B. UEFA C, B, Kindertrainer)
create table public.trainer_licenses (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  number text check (char_length(number) <= 60),
  issued_on date,
  valid_until date,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index trainer_licenses_profile on public.trainer_licenses (profile_id);

-- Trainerhistorie: Stationen (Zeitraum, Verein, Mannschaft, Funktion)
create table public.trainer_history (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  period text not null check (char_length(btrim(period)) between 1 and 40),
  club text check (char_length(club) <= 120),
  team text check (char_length(team) <= 120),
  function text check (char_length(function) <= 120),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index trainer_history_profile on public.trainer_history (profile_id);

alter table public.trainer_details enable row level security;
alter table public.trainer_licenses enable row level security;
alter table public.trainer_history enable row level security;

create policy trainer_details_self_or_admin on public.trainer_details for all to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()))
  with check (profile_id = (select auth.uid()) or (select public.is_admin()));
create policy trainer_licenses_self_or_admin on public.trainer_licenses for all to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()))
  with check (profile_id = (select auth.uid()) or (select public.is_admin()));
create policy trainer_history_self_or_admin on public.trainer_history for all to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_admin()))
  with check (profile_id = (select auth.uid()) or (select public.is_admin()));

grant select, insert, update, delete on public.trainer_details, public.trainer_licenses,
  public.trainer_history to authenticated, service_role;
