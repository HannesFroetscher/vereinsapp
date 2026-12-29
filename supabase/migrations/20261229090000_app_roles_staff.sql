-- Weitere Rollen für Profile: Co-Trainer und Betreuer. Gleiche Rechte wie Trainer: Alle Regeln
-- prüfen nur is_admin() bzw. die Zuordnung zur Mannschaft (team_trainers), nicht die Rolle.
alter type public.app_role add value if not exists 'co_trainer';
alter type public.app_role add value if not exists 'betreuer';
