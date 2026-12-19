-- AP-2.1: Termine, Anwesenheit, Statistik-View, Kaderrollen
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

-- ---------- Testdaten (als postgres) ----------
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('a0000000-0000-0000-0000-000000000001', 't1@att.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000002', 't2@att.test', '{"full_name":"Trainer Zwei"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000003', 'ad@att.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000003';

insert into public.seasons (id, name, starts_on, ends_on, is_current)
values
  ('b0000000-0000-0000-0000-000000000001', 'Att-Test', '2030-07-01', '2031-06-30', false),
  ('b0000000-0000-0000-0000-000000000002', 'Stat-Test', '2020-07-01', '2021-06-30', false);
insert into public.teams (id, season_id, name)
values
  ('c0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000001', 'Team A'),
  ('c0000000-0000-0000-0000-00000000000b', 'b0000000-0000-0000-0000-000000000001', 'Team B'),
  ('c0000000-0000-0000-0000-00000000000c', 'b0000000-0000-0000-0000-000000000002', 'Team C');
insert into public.team_trainers (team_id, profile_id)
values
  ('c0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-000000000002');
insert into public.players (id, team_id, first_name, last_name)
values
  ('d0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-00000000000a', 'Anna', 'Alpha'),
  ('d0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000b', 'Bert', 'Beta'),
  ('d0000000-0000-0000-0000-00000000000c', 'c0000000-0000-0000-0000-00000000000c', 'Cora', 'Gamma');
insert into public.events (id, team_id, type, starts_at)
values ('e0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000b', 'training', '2030-09-01 17:00+02');
insert into public.attendance (event_id, player_id, status)
values ('e0000000-0000-0000-0000-00000000000b', 'd0000000-0000-0000-0000-00000000000b', 'anwesend');

select is(
  (select count(*) from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity
      and relname in ('events', 'attendance', 'player_notes')),
  3::bigint, 'RLS ist auf events, attendance und player_notes aktiv');
select is(
  (select squad_role::text from public.players where id = 'd0000000-0000-0000-0000-00000000000a'),
  'spieler', 'squad_role ist standardmäßig spieler');

-- ---------- anon ----------
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select is_empty('select * from public.events', 'anon sieht keine Termine');
select is_empty('select * from public.attendance', 'anon sieht keine Anwesenheit');
reset role;

-- ---------- Trainer 1 (Team A) ----------
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$insert into public.events (id, team_id, type, starts_at, ends_at, series_id)
    values ('e0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-00000000000a', 'training',
            '2030-09-01 17:00+02', '2030-09-01 18:30+02', 'f0000000-0000-0000-0000-000000000001')$$,
  'Trainer legt Termin für eigene Mannschaft an');
select is(
  (select created_by from public.events where id = 'e0000000-0000-0000-0000-00000000000a'),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'created_by wird auf den angemeldeten Nutzer gesetzt');
select throws_ok(
  $$insert into public.events (team_id, type, starts_at) values ('c0000000-0000-0000-0000-00000000000b', 'training', now())$$,
  '42501', null, 'Trainer kann keinen Termin für fremde Mannschaft anlegen');
select throws_ok(
  $$insert into public.events (team_id, type, starts_at, ends_at)
    values ('c0000000-0000-0000-0000-00000000000a', 'training', '2030-09-02 18:00+02', '2030-09-02 17:00+02')$$,
  '23514', null, 'Ende vor Beginn wird abgelehnt');
select lives_ok(
  $$insert into public.attendance (event_id, player_id, status)
    values ('e0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000a', 'anwesend')$$,
  'Trainer setzt Anwesenheit in eigener Mannschaft');
select is(
  (select updated_by from public.attendance where event_id = 'e0000000-0000-0000-0000-00000000000a'),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'updated_by wird gesetzt');
select lives_ok(
  $$insert into public.attendance (event_id, player_id, status)
    values ('e0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000a', 'entschuldigt')
    on conflict (event_id, player_id) do update set status = excluded.status$$,
  'Upsert ändert den Status');
select is(
  (select status::text from public.attendance where event_id = 'e0000000-0000-0000-0000-00000000000a'),
  'entschuldigt', 'Status ist nach Upsert geändert');
select throws_ok(
  $$insert into public.attendance (event_id, player_id, status)
    values ('e0000000-0000-0000-0000-00000000000b', 'd0000000-0000-0000-0000-00000000000b', 'unentschuldigt')
    on conflict (event_id, player_id) do update set status = excluded.status$$,
  '42501', null, 'Trainer kann Anwesenheit fremder Mannschaft nicht ändern');
select isnt_empty(
  $$select * from public.attendance where event_id = 'e0000000-0000-0000-0000-00000000000b'$$,
  'Trainer liest Anwesenheit fremder Mannschaft');
update public.events set note = 'gehackt' where id = 'e0000000-0000-0000-0000-00000000000b';
delete from public.events where id = 'e0000000-0000-0000-0000-00000000000b';
select lives_ok(
  $$update public.events set location = 'Platz 2'
    where series_id = 'f0000000-0000-0000-0000-000000000001' and starts_at >= '2030-09-01'$$,
  'Trainer ändert Serientermine der eigenen Mannschaft');
reset role;

select is(
  (select count(*) from public.events where id = 'e0000000-0000-0000-0000-00000000000b' and note is null),
  1::bigint, 'Update/Delete auf fremde Termine ändert nichts');

-- ---------- Datenregeln (als postgres) ----------
select throws_ok(
  $$insert into public.attendance (event_id, player_id, status)
    values ('e0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000b', 'anwesend')$$,
  'P0001', 'Spieler gehört nicht zur Mannschaft des Termins',
  'Anwesenheit nur für Spieler der Mannschaft des Termins');
select throws_ok(
  $$insert into public.players (team_id, first_name, last_name, squad_role, captain_role)
    values ('c0000000-0000-0000-0000-00000000000a', 'Bea', 'Treuer', 'betreuer', 'C')$$,
  '23514', null, 'Kapitän nur bei squad_role spieler');
select lives_ok(
  $$insert into public.players (team_id, first_name, last_name, squad_role)
    values ('c0000000-0000-0000-0000-00000000000a', 'Co', 'Trainer', 'co_trainer')$$,
  'Co-Trainer ohne Geburtsdatum anlegbar');

-- Statistik: 4 vergangene Termine, 3 anwesend, 1 unentschuldigt; ein Termin einer anderen Saison zählt nicht
insert into public.events (id, team_id, type, starts_at)
values
  ('e1000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-00000000000c', 'training', '2020-09-01 17:00+02'),
  ('e1000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-00000000000c', 'training', '2020-09-03 17:00+02'),
  ('e1000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-00000000000c', 'meisterschaft', '2020-09-05 15:00+02'),
  ('e1000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-00000000000c', 'training', '2020-09-08 17:00+02');
insert into public.attendance (event_id, player_id, status)
values
  ('e1000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-00000000000c', 'anwesend'),
  ('e1000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-00000000000c', 'anwesend'),
  ('e1000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-00000000000c', 'anwesend'),
  ('e1000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-00000000000c', 'unentschuldigt');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}';
select results_eq(
  $$select events_total, present, excused, unexcused, present_pct from public.player_attendance_stats
    where player_id = 'd0000000-0000-0000-0000-00000000000c'$$,
  $$values (4::bigint, 3::bigint, 0::bigint, 1::bigint, 75.0::numeric)$$,
  'Statistik: 4 Termine, 3 anwesend, 1 unentschuldigt = 75.0 %');
select is(
  (select present_pct from public.player_attendance_stats where player_id = 'd0000000-0000-0000-0000-00000000000a'),
  0.0::numeric, 'Ohne vergangene Termine ist die Quote 0');
reset role;

-- ---------- Löschen kaskadiert ----------
delete from public.events where id = 'e1000000-0000-0000-0000-000000000004';
select is(
  (select count(*) from public.attendance where event_id = 'e1000000-0000-0000-0000-000000000004'),
  0::bigint, 'Termin löschen löscht seine Anwesenheit');

select * from finish();
rollback;
