-- Testdaten für die LOKALE Entwicklung. Nur erfundene Namen! Niemals echte Vereinsdaten hier eintragen.
-- Logins (Passwort jeweils test1234):
--   trainer1@example.test  -> U11
--   trainer2@example.test  -> U13
--   admin@example.test     -> Admin

-- ---------- Nutzer ----------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('test1234', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name), now(), now(),
  '', '', '', '', '', '', '', ''
from (values
  ('10000000-0000-0000-0000-000000000001'::uuid, 'trainer1@example.test', 'Toni Testtrainer'),
  ('10000000-0000-0000-0000-000000000002'::uuid, 'trainer2@example.test', 'Tina Testtrainerin'),
  ('10000000-0000-0000-0000-000000000003'::uuid, 'admin@example.test', 'Anton Admin')
) as u(id, email, full_name);

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u
where u.email like '%@example.test';

update public.profiles set role = 'admin' where id = '10000000-0000-0000-0000-000000000003';

-- ---------- Saison und Mannschaften ----------
insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('20000000-0000-0000-0000-000000000001', '2026/27', '2026-07-01', '2027-06-30', true);

insert into public.teams (id, season_id, name, sort_order) values
  ('30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000001', 'U11', 11),
  ('30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000001', 'U13', 13),
  ('30000000-0000-0000-0000-000000000099', '20000000-0000-0000-0000-000000000001', 'Erste M.', 99);

insert into public.team_trainers (team_id, profile_id) values
  ('30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000002');

-- ---------- Spieler (erfunden) ----------
insert into public.players (team_id, first_name, last_name, birth_date, captain_role) values
  ('30000000-0000-0000-0000-000000000011', 'Lukas', 'Ahorn', '2015-03-12', 'C'),
  ('30000000-0000-0000-0000-000000000011', 'Felix', 'Birke', '2015-06-01', 'VC'),
  ('30000000-0000-0000-0000-000000000011', 'Jonas', 'Eiche', '2015-09-23', null),
  ('30000000-0000-0000-0000-000000000011', 'Elias', 'Linde', '2016-01-07', null),
  ('30000000-0000-0000-0000-000000000011', 'Noah', 'Tanne', '2015-11-30', null),
  ('30000000-0000-0000-0000-000000000013', 'Paul', 'Berg', '2013-02-14', 'C'),
  ('30000000-0000-0000-0000-000000000013', 'Leon', 'Tal', '2013-05-05', null),
  ('30000000-0000-0000-0000-000000000013', 'Max', 'Wiese', '2013-08-19', null),
  ('30000000-0000-0000-0000-000000000013', 'Ben', 'Bach', '2014-01-02', null),
  ('30000000-0000-0000-0000-000000000013', 'Tim', 'Fels', '2013-10-10', 'VC');

-- ---------- Co-Trainer und Betreuer (U11) ----------
insert into public.players (team_id, first_name, last_name, squad_role) values
  ('30000000-0000-0000-0000-000000000011', 'Carla', 'Kiefer', 'co_trainer'),
  ('30000000-0000-0000-0000-000000000011', 'Bruno', 'Esche', 'betreuer');

-- ---------- Termine (relativ zu heute, damit es immer einen heutigen Termin gibt) ----------
-- Trainings Mo/Mi/Fr-ähnlich als Serie, dazu ein Meisterschaftsspiel; je Mannschaft 6 Termine.
insert into public.events (team_id, type, starts_at, ends_at, location, opponent, is_home, series_id)
select t.team_id, x.type::public.event_type,
  ((current_date + x.day_offset) + x.start_time) at time zone 'Europe/Rome',
  ((current_date + x.day_offset) + x.start_time + interval '90 minutes') at time zone 'Europe/Rome',
  x.location, x.opponent, x.is_home,
  case when x.type = 'training' then t.series_id end
from (values
  ('30000000-0000-0000-0000-000000000011'::uuid, '40000000-0000-0000-0000-000000000011'::uuid),
  ('30000000-0000-0000-0000-000000000013'::uuid, '40000000-0000-0000-0000-000000000013'::uuid)
) as t(team_id, series_id)
cross join (values
  ('training', -14, time '17:15', 'Moos', null, null),
  ('training', -10, time '17:15', 'Moos', null, null),
  ('meisterschaft', -6, time '10:30', 'St. Martin', 'SV Testdorf', true),
  ('training', -3, time '17:15', 'Moos', null, null),
  ('training', 0, time '17:15', 'Moos', null, null),
  ('training', 4, time '17:15', 'Moos', null, null)
) as x(type, day_offset, start_time, location, opponent, is_home);

-- Anwesenheit für die vergangenen Termine: meist anwesend, einzelne E/U (deterministisch)
insert into public.attendance (event_id, player_id, status)
select e.id, p.id,
  case
    when p.last_name in ('Eiche', 'Wiese') and e.starts_at < now() - interval '9 days' then 'entschuldigt'
    when p.last_name in ('Tanne', 'Bach') and e.type = 'meisterschaft' then 'unentschuldigt'
    else 'anwesend'
  end::public.attendance_status
from public.events e
join public.players p on p.team_id = e.team_id
where e.starts_at < current_date;

-- ---------- Phase 3: Plätze und Feldeinteilung ----------
update public.teams set color = '#00B0F0', field_need = 'halb' where id = '30000000-0000-0000-0000-000000000011';
update public.teams set color = '#FFC000', field_need = 'ganz' where id = '30000000-0000-0000-0000-000000000013';
update public.teams set color = '#002060', field_need = 'ganz' where id = '30000000-0000-0000-0000-000000000099';

-- Anlagen und Plätze legt die Migration 20261220000000_fields_data.sql an.

-- Training U11 heute und in 4 Tagen auf KR Nord (passt zu den Seed-Terminen 17:15),
-- U13 heute auf KR Süd, Erste M. heute auf NR Nord + NR Süd (ganzes Feld)
insert into public.field_bookings (field_id, date, start_time, end_time, team_id, cabin) values
  ('51000000-0000-0000-0000-000000000003', current_date, '17:15', '18:45', '30000000-0000-0000-0000-000000000011', '3'),
  ('51000000-0000-0000-0000-000000000003', current_date + 4, '17:15', '18:45', '30000000-0000-0000-0000-000000000011', '3'),
  ('51000000-0000-0000-0000-000000000004', current_date, '17:15', '18:45', '30000000-0000-0000-0000-000000000013', '2'),
  ('51000000-0000-0000-0000-000000000001', current_date, '19:30', '21:00', '30000000-0000-0000-0000-000000000099', '1'),
  ('51000000-0000-0000-0000-000000000002', current_date, '19:30', '21:00', '30000000-0000-0000-0000-000000000099', '1');

-- Diese und nächste Woche sind für Trainer zur Buchung geöffnet
insert into public.field_open_weeks (week_start)
select (current_date - (extract(isodow from current_date)::int - 1)) + w * 7 from generate_series(0, 1) as w;

-- ---------- Spielberichte ----------
update public.events set goals_for = 3, goals_against = 2,
  report = 'Starke erste Halbzeit, nach der Pause etwas nachgelassen. Gute Kombinationen über die rechte Seite, Torwart mit zwei starken Paraden.'
where team_id = '30000000-0000-0000-0000-000000000011' and type = 'meisterschaft';
update public.events set goals_for = 1, goals_against = 1,
  report = 'Ausgeglichenes Spiel bei Regen. Defensiv gut organisiert, im Abschluss zu ungenau.'
where team_id = '30000000-0000-0000-0000-000000000013' and type = 'meisterschaft';

-- ---------- Planung (Phase 3b): feste Trainingszeiten ----------
insert into public.team_training_slots (season_id, team_id, venue_id, weekday, start_time, end_time) values
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000011', '50000000-0000-0000-0000-000000000001', 2, '17:00', '18:30'),
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000011', '50000000-0000-0000-0000-000000000001', 4, '17:00', '18:30'),
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000013', '50000000-0000-0000-0000-000000000001', 2, '17:30', '19:00'),
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000013', '50000000-0000-0000-0000-000000000002', 4, '17:30', '19:00'),
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000099', '50000000-0000-0000-0000-000000000001', 1, '19:30', '21:00'),
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000099', '50000000-0000-0000-0000-000000000001', 3, '19:30', '21:00'),
  ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000099', '50000000-0000-0000-0000-000000000001', 5, '19:30', '21:00');

-- ---------- Vereinstermine ----------
insert into public.club_events (title, kind, starts_at, ends_at, location, important) values
  ('Trainersitzung', 'sitzung', ((current_date + 3)::timestamp + time '19:30') at time zone 'Europe/Rome',
   ((current_date + 3)::timestamp + time '21:00') at time zone 'Europe/Rome', 'Vereinsheim', true),
  ('Erste-Hilfe-Kurs', 'fortbildung', ((current_date + 10)::timestamp + time '09:00') at time zone 'Europe/Rome',
   null, 'Mortin', false);
