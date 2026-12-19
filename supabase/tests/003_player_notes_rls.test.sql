-- AP-2.1: Spielernotizen – nur Trainer der eigenen Mannschaft und Admins
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('a0000000-0000-0000-0000-000000000001', 't1@notes.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000002', 't2@notes.test', '{"full_name":"Trainer Zwei"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000004', 't4@notes.test', '{"full_name":"Trainer Vier"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000003', 'ad@notes.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000003';
insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('b0000000-0000-0000-0000-000000000001', 'Notes-Test', '2030-07-01', '2031-06-30', false);
insert into public.teams (id, season_id, name)
values
  ('c0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000001', 'Team A'),
  ('c0000000-0000-0000-0000-00000000000b', 'b0000000-0000-0000-0000-000000000001', 'Team B');
-- Team A hat zwei Trainer (1 und 4), Team B Trainer 2
insert into public.team_trainers (team_id, profile_id)
values
  ('c0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000004'),
  ('c0000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-000000000002');
insert into public.players (id, team_id, first_name, last_name)
values
  ('d0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-00000000000a', 'Anna', 'Alpha'),
  ('d0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000b', 'Bert', 'Beta');
insert into public.player_notes (id, player_id, body, created_by)
values ('90000000-0000-0000-0000-00000000000b', 'd0000000-0000-0000-0000-00000000000b', 'Notiz zu Bert', 'a0000000-0000-0000-0000-000000000002');

-- ---------- Trainer 1 (Team A) ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$insert into public.player_notes (id, player_id, body)
    values ('90000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000a', 'Starker linker Fuß')$$,
  'Trainer legt Notiz zu eigenem Spieler an');
select is(
  (select created_by from public.player_notes where id = '90000000-0000-0000-0000-00000000000a'),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'created_by ist der Verfasser');
select is_empty(
  $$select * from public.player_notes where player_id = 'd0000000-0000-0000-0000-00000000000b'$$,
  'Trainer liest keine Notizen fremder Mannschaften');
select throws_ok(
  $$insert into public.player_notes (player_id, body) values ('d0000000-0000-0000-0000-00000000000b', 'x')$$,
  '42501', null, 'Trainer kann keine Notiz zu fremdem Spieler anlegen');
select throws_ok(
  $$insert into public.player_notes (player_id, body, created_by)
    values ('d0000000-0000-0000-0000-00000000000a', 'x', 'a0000000-0000-0000-0000-000000000004')$$,
  '42501', null, 'Verfasser kann nicht gefälscht werden');
select throws_ok(
  $$insert into public.player_notes (player_id, body) values ('d0000000-0000-0000-0000-00000000000a', '')$$,
  '23514', null, 'Leere Notiz wird abgelehnt');
reset role;

-- ---------- Trainer 4 (auch Team A) ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000004","role":"authenticated"}';
select isnt_empty(
  $$select * from public.player_notes where id = '90000000-0000-0000-0000-00000000000a'$$,
  'Mittrainer derselben Mannschaft liest die Notiz');
update public.player_notes set body = 'überschrieben' where id = '90000000-0000-0000-0000-00000000000a';
delete from public.player_notes where id = '90000000-0000-0000-0000-00000000000a';
reset role;
select is(
  (select body from public.player_notes where id = '90000000-0000-0000-0000-00000000000a'),
  'Starker linker Fuß', 'Fremde Notizen kann ein Mittrainer weder ändern noch löschen');

-- ---------- Trainer 1 ändert eigene Notiz ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}';
update public.player_notes set body = 'Sehr starker linker Fuß' where id = '90000000-0000-0000-0000-00000000000a';
reset role;
select is(
  (select body from public.player_notes where id = '90000000-0000-0000-0000-00000000000a'),
  'Sehr starker linker Fuß', 'Verfasser ändert eigene Notiz');

-- ---------- Admin ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000003","role":"authenticated"}';
select is(
  (select count(*) from public.player_notes), 2::bigint, 'Admin liest alle Notizen');
delete from public.player_notes where id = '90000000-0000-0000-0000-00000000000b';
reset role;
select is(
  (select count(*) from public.player_notes where id = '90000000-0000-0000-0000-00000000000b'),
  0::bigint, 'Admin löscht fremde Notiz');

select * from finish();
rollback;
