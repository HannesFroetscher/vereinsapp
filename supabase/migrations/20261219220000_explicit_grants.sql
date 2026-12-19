-- Explizite Tabellenrechte für die Data API.
-- Neuere Supabase-Projekte vergeben für neue Tabellen im Schema public keine Standardrechte mehr
-- an anon/authenticated/service_role. Die Zeilenrechte regelt weiterhin RLS; hier geht es nur
-- darum, dass die Rollen die Tabellen überhaupt ansprechen dürfen. anon bekommt hier nichts;
-- ohne passende Policy sieht anon ohnehin keine Zeilen.
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.seasons,
  public.teams,
  public.profiles,
  public.team_trainers,
  public.players,
  public.events,
  public.attendance,
  public.player_notes
to authenticated, service_role;

grant select on public.player_attendance_stats to authenticated, service_role;


-- Künftige Tabellen/Views der Migrationen (Rolle postgres) bekommen dieselben Rechte.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;
