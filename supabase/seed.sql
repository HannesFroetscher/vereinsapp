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
