-- AP-2.1: Termine, Anwesenheit, Kaderrollen, Spielernotizen
-- Rechte: Angemeldete lesen Termine/Anwesenheit aller Mannschaften, schreiben nur eigene (is_trainer_of).
-- Notizen sind abweichend nur für Trainer der Mannschaft und Admins lesbar.

create type public.event_type as enum ('training', 'meisterschaft', 'freundschaftsspiel', 'turnier', 'hallentraining');
create type public.attendance_status as enum ('anwesend', 'entschuldigt', 'unentschuldigt');
create type public.squad_role as enum ('spieler', 'co_trainer', 'betreuer');

-- ---------- Kaderrolle ----------
alter table public.players
  add column squad_role public.squad_role not null default 'spieler',
  add constraint players_captain_only_spieler check (captain_role is null or squad_role = 'spieler');

-- ---------- Termine ----------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams on delete cascade,
  type public.event_type not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  opponent text,
  is_home boolean,
  note text,
  series_id uuid,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  constraint events_end_after_start check (ends_at is null or ends_at > starts_at)
);
create index events_team_starts_idx on public.events (team_id, starts_at);
create index events_series_idx on public.events (series_id) where series_id is not null;

-- ---------- Anwesenheit ----------
create table public.attendance (
  event_id uuid not null references public.events on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  status public.attendance_status not null,
  updated_by uuid references public.profiles on delete set null,
  updated_at timestamptz not null default now(),
  primary key (event_id, player_id)
);
create index attendance_player_idx on public.attendance (player_id);

-- ---------- Spielernotizen ----------
create table public.player_notes (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players on delete cascade,
  body text not null constraint player_notes_body_length check (length(btrim(body)) between 1 and 2000),
  created_by uuid default auth.uid() references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index player_notes_player_idx on public.player_notes (player_id, created_at desc);

-- ---------- Trigger ----------
-- Verfasser/Bearbeiter immer aus der Sitzung (bei Aufrufen mit Service-Rolle bleibt der Wert erhalten).
create function public.set_event_created_by()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_by := coalesce(auth.uid(), new.created_by);
  return new;
end;
$$;
create trigger events_set_created_by before insert on public.events
  for each row execute function public.set_event_created_by();

create function public.set_attendance_meta()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  new.updated_at := now();
  return new;
end;
$$;
create trigger attendance_set_meta before insert or update on public.attendance
  for each row execute function public.set_attendance_meta();

create function public.check_attendance_team()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select e.team_id from public.events e where e.id = new.event_id)
     is distinct from (select p.team_id from public.players p where p.id = new.player_id) then
    raise exception 'Spieler gehört nicht zur Mannschaft des Termins';
  end if;
  return new;
end;
$$;
create trigger attendance_check_team before insert or update on public.attendance
  for each row execute function public.check_attendance_team();

create function public.touch_player_note()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  return new;
end;
$$;
create trigger player_notes_touch before update on public.player_notes
  for each row execute function public.touch_player_note();

-- ---------- Hilfsfunktion: Mannschaft eines Spielers ----------
create function public.team_of_player(p_player_id uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select p.team_id from public.players p where p.id = p_player_id;
$$;
revoke execute on function public.team_of_player(uuid) from public, anon;
grant execute on function public.team_of_player(uuid) to authenticated, service_role;

-- ---------- RLS ----------
alter table public.events enable row level security;
alter table public.attendance enable row level security;
alter table public.player_notes enable row level security;

create policy "events_select" on public.events for select to authenticated using (true);
create policy "events_insert" on public.events for insert to authenticated
  with check (public.is_trainer_of(team_id));
create policy "events_update" on public.events for update to authenticated
  using (public.is_trainer_of(team_id)) with check (public.is_trainer_of(team_id));
create policy "events_delete" on public.events for delete to authenticated
  using (public.is_trainer_of(team_id));

create policy "attendance_select" on public.attendance for select to authenticated using (true);
create policy "attendance_insert" on public.attendance for insert to authenticated
  with check (public.is_trainer_of((select e.team_id from public.events e where e.id = event_id)));
create policy "attendance_update" on public.attendance for update to authenticated
  using (public.is_trainer_of((select e.team_id from public.events e where e.id = event_id)))
  with check (public.is_trainer_of((select e.team_id from public.events e where e.id = event_id)));
create policy "attendance_delete" on public.attendance for delete to authenticated
  using (public.is_trainer_of((select e.team_id from public.events e where e.id = event_id)));

create policy "player_notes_select" on public.player_notes for select to authenticated
  using (public.is_trainer_of(public.team_of_player(player_id)));
create policy "player_notes_insert" on public.player_notes for insert to authenticated
  with check (public.is_trainer_of(public.team_of_player(player_id)) and created_by = (select auth.uid()));
create policy "player_notes_update" on public.player_notes for update to authenticated
  using (public.is_trainer_of(public.team_of_player(player_id))
         and (created_by = (select auth.uid()) or (select public.is_admin())))
  with check (public.is_trainer_of(public.team_of_player(player_id)));
create policy "player_notes_delete" on public.player_notes for delete to authenticated
  using (public.is_trainer_of(public.team_of_player(player_id))
         and (created_by = (select auth.uid()) or (select public.is_admin())));

-- ---------- Statistik ----------
-- Je Kadermitglied und Saison: vergangene Termine der Mannschaft innerhalb der Saisondaten.
create view public.player_attendance_stats
with (security_invoker = true) as
select
  p.id as player_id,
  t.season_id,
  p.team_id,
  count(e.id) as events_total,
  count(a.event_id) filter (where a.status = 'anwesend') as present,
  count(a.event_id) filter (where a.status = 'entschuldigt') as excused,
  count(a.event_id) filter (where a.status = 'unentschuldigt') as unexcused,
  case when count(e.id) = 0 then 0.0
       else round(100.0 * count(a.event_id) filter (where a.status = 'anwesend') / count(e.id), 1)
  end as present_pct
from public.players p
join public.teams t on t.id = p.team_id
join public.seasons s on s.id = t.season_id
left join public.events e
  on e.team_id = p.team_id
  and e.starts_at <= now()
  and (e.starts_at at time zone 'Europe/Rome')::date between s.starts_on and s.ends_on
left join public.attendance a on a.event_id = e.id and a.player_id = p.id
group by p.id, t.season_id, p.team_id;

grant select on public.player_attendance_stats to authenticated;
revoke all on public.player_attendance_stats from anon;
