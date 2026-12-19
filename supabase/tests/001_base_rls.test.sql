-- AP-1.3: Basis-Schema und Zugriffsregeln (RLS)
-- Regel: Angemeldete lesen alles, schreiben nur ihre Mannschaften; Admins alles; anon nichts.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- ---------- Testdaten (als postgres) ----------
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('a0000000-0000-0000-0000-000000000001', 't1@rls.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000002', 't2@rls.test', '{"full_name":"Trainer Zwei"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000003', 'ad@rls.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');

select is(
  (select role::text from public.profiles where id = 'a0000000-0000-0000-0000-000000000001'),
  'trainer', 'Neuer Nutzer erhält automatisch ein Profil mit Rolle trainer');
select is(
  (select full_name from public.profiles where id = 'a0000000-0000-0000-0000-000000000001'),
  'Trainer Eins', 'full_name wird aus den Metadaten übernommen');

update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000003';

insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('b0000000-0000-0000-0000-000000000001', 'RLS-Test', '2030-07-01', '2031-06-30', false);
insert into public.teams (id, season_id, name)
values
  ('c0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000001', 'Team A'),
  ('c0000000-0000-0000-0000-00000000000b', 'b0000000-0000-0000-0000-000000000001', 'Team B');
insert into public.team_trainers (team_id, profile_id)
values
  ('c0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-000000000002');
insert into public.players (team_id, first_name, last_name, captain_role)
values
  ('c0000000-0000-0000-0000-00000000000a', 'Anna', 'Alpha', 'C'),
  ('c0000000-0000-0000-0000-00000000000b', 'Bert', 'Beta', null);

select is(
  (select count(*) from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity
      and relname in ('seasons', 'teams', 'profiles', 'team_trainers', 'players')),
  5::bigint, 'RLS ist auf allen fünf Basistabellen aktiv');

-- ---------- anon ----------
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select is_empty('select * from public.players', 'anon sieht keine Spieler');
select is_empty('select * from public.teams', 'anon sieht keine Mannschaften');
select throws_ok(
  $$insert into public.players (team_id, first_name, last_name) values ('c0000000-0000-0000-0000-00000000000a', 'X', 'Y')$$,
  '42501', null, 'anon kann keine Spieler anlegen');
reset role;

-- ---------- Trainer 1 (Team A) ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}';

select ok(public.is_trainer_of('c0000000-0000-0000-0000-00000000000a'), 'is_trainer_of: eigene Mannschaft = true');
select ok(not public.is_trainer_of('c0000000-0000-0000-0000-00000000000b'), 'is_trainer_of: fremde Mannschaft = false');
select ok(not public.is_admin(), 'is_admin: Trainer = false');
select isnt_empty(
  $$select * from public.players where team_id = 'c0000000-0000-0000-0000-00000000000b'$$,
  'Trainer liest Spieler fremder Mannschaften');
select lives_ok(
  $$insert into public.players (team_id, first_name, last_name) values ('c0000000-0000-0000-0000-00000000000a', 'Neu', 'Spieler')$$,
  'Trainer legt Spieler in eigener Mannschaft an');
select throws_ok(
  $$insert into public.players (team_id, first_name, last_name) values ('c0000000-0000-0000-0000-00000000000b', 'Neu', 'Spieler')$$,
  '42501', null, 'Trainer kann keine Spieler in fremder Mannschaft anlegen');
update public.players set first_name = 'Gehackt' where team_id = 'c0000000-0000-0000-0000-00000000000b';
select throws_ok(
  $$update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'Trainer kann sich nicht selbst zum Admin machen');
select lives_ok(
  $$update public.profiles set full_name = 'Trainer Eins Neu' where id = 'a0000000-0000-0000-0000-000000000001'$$,
  'Trainer ändert eigenen Namen');
select throws_ok(
  $$insert into public.teams (season_id, name) values ('b0000000-0000-0000-0000-000000000001', 'Team X')$$,
  '42501', null, 'Trainer kann keine Mannschaft anlegen');
select throws_ok(
  $$insert into public.team_trainers (team_id, profile_id) values ('c0000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'Trainer kann sich keiner Mannschaft zuordnen');
reset role;

select is(
  (select count(*) from public.players where first_name = 'Gehackt'),
  0::bigint, 'Update auf fremde Spieler ändert nichts');

-- ---------- Admin ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$insert into public.teams (season_id, name) values ('b0000000-0000-0000-0000-000000000001', 'Team Admin')$$,
  'Admin legt Mannschaft an');
update public.players set first_name = 'Bertram' where team_id = 'c0000000-0000-0000-0000-00000000000b';
select lives_ok(
  $$update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000002'$$,
  'Admin ändert die Rolle eines anderen Profils');
reset role;

select is(
  (select first_name from public.players where team_id = 'c0000000-0000-0000-0000-00000000000b' and last_name = 'Beta'),
  'Bertram', 'Admin ändert Spieler jeder Mannschaft');

-- ---------- Datenregeln ----------
select throws_ok(
  $$insert into public.players (team_id, first_name, last_name, captain_role) values ('c0000000-0000-0000-0000-00000000000a', 'Zweiter', 'Kapitän', 'C')$$,
  '23505', null, 'Höchstens ein Kapitän je Mannschaft');

select * from finish();
rollback;
