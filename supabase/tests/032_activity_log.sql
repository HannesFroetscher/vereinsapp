-- Logbuch: Einträge je Aktion, Zusammenfassen, Datenschutz, Rechte; Rollen Co-Trainer/Betreuer;
-- Konto mit allen Verknüpfungen löschen.
begin;
select plan(35);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a3200000-0000-0000-0000-000000000001', 'co@al.test', '{"full_name":"Cora Co"}', 'authenticated', 'authenticated'),
  ('a3200000-0000-0000-0000-000000000002', 'be@al.test', '{"full_name":"Bert Betreuer"}', 'authenticated', 'authenticated'),
  ('a3200000-0000-0000-0000-000000000009', 'ad@al.test', '{"full_name":"Ada Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a3200000-0000-0000-0000-000000000009';
update public.profiles set role = 'co_trainer' where id = 'a3200000-0000-0000-0000-000000000001';
update public.profiles set role = 'betreuer' where id = 'a3200000-0000-0000-0000-000000000002';
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a3200000-0000-0000-0000-0000000000aa', 'pgTAP Logbuch', '2093-07-01', '2094-06-30');
insert into public.teams (id, season_id, name) values
  ('a3200000-0000-0000-0000-000000000011', 'a3200000-0000-0000-0000-0000000000aa', 'L A'),
  ('a3200000-0000-0000-0000-000000000012', 'a3200000-0000-0000-0000-0000000000aa', 'L B');
insert into public.team_trainers (team_id, profile_id) values
  ('a3200000-0000-0000-0000-000000000011', 'a3200000-0000-0000-0000-000000000001'),
  ('a3200000-0000-0000-0000-000000000011', 'a3200000-0000-0000-0000-000000000002');
insert into public.players (id, team_id, first_name, last_name) values
  ('a3200000-0000-0000-0000-0000000000c1', 'a3200000-0000-0000-0000-000000000011', 'Max', 'Muster'),
  ('a3200000-0000-0000-0000-0000000000c2', 'a3200000-0000-0000-0000-000000000011', 'Moritz', 'Muster');
insert into public.venues (id, name, sort_order) values ('a3200000-0000-0000-0000-0000000000f0', 'L Anlage', 95);
insert into public.fields (id, venue_id, name, short_name, surface, sort_order) values
  ('a3200000-0000-0000-0000-0000000000f1', 'a3200000-0000-0000-0000-0000000000f0', 'Eins', 'L1', 'kunstrasen', 1);
insert into public.buses (id, name, seats) values ('a3200000-0000-0000-0000-0000000000b0', 'L Bus', 9);
insert into public.club_events (id, title, starts_at) values
  ('a3200000-0000-0000-0000-0000000000d1', 'L Fest', '2093-09-10 19:00+02');
select is((select count(*)::int from public.activity_log where summary like '%L A%' or user_id::text like 'a3200000%'),
  0, 'ohne angemeldete Person (System) kein Eintrag');

-- letzter Eintrag einer Person
create function pg_temp.last_entry(p uuid) returns public.activity_log language sql security definer as
  $$ select * from public.activity_log where user_id = p order by at desc, id desc limit 1 $$;
create function pg_temp.n(p uuid) returns int language sql security definer as
  $$ select count(*)::int from public.activity_log where user_id = p $$;

set local role authenticated;
set local request.jwt.claims to '{"sub":"a3200000-0000-0000-0000-000000000001","role":"authenticated"}';

-- ---------- Co-Trainerin: gleiche Rechte wie Trainer, Aktionen im Logbuch ----------
select lives_ok($$ insert into public.events (id, team_id, type, starts_at, ends_at, opponent, is_home) values
  ('a3200000-0000-0000-0000-0000000000e1', 'a3200000-0000-0000-0000-000000000011', 'meisterschaft',
   '2093-09-08 15:00+02', '2093-09-08 17:00+02', 'FC X', false) $$, 'Co-Trainer legt Termin der eigenen Mannschaft an');
select throws_ok($$ insert into public.events (team_id, type, starts_at) values
  ('a3200000-0000-0000-0000-000000000012', 'training', '2093-09-08 15:00+02') $$, '42501', null, 'fremde Mannschaft nicht');
select throws_ok($$ update public.profiles set role = 'admin' where id = 'a3200000-0000-0000-0000-000000000001' $$,
  '42501', null, 'Co-Trainer macht sich nicht zum Admin');
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary,
  'Termin angelegt: Meisterschaft L A gegen FC X, 08.09.2093 15:00', 'Termin im Logbuch');
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).user_name, 'Cora Co', 'mit Name');
update public.events set starts_at = '2093-09-08 15:30+02' where id = 'a3200000-0000-0000-0000-0000000000e1';
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).details,
  '[{"label": "Beginn", "old": "08.09.2093 15:00", "new": "08.09.2093 15:30"}]'::jsonb, 'Änderung mit altem und neuem Wert');
select is(pg_temp.n('a3200000-0000-0000-0000-000000000001'), 2, 'zwei Einträge');
update public.events set starts_at = starts_at where id = 'a3200000-0000-0000-0000-0000000000e1';
select is(pg_temp.n('a3200000-0000-0000-0000-000000000001'), 2, 'Speichern ohne Änderung: kein Eintrag');

-- Serie: ein Eintrag
insert into public.events (team_id, type, starts_at)
  select 'a3200000-0000-0000-0000-000000000011', 'training', '2093-10-01 17:00+02'::timestamptz + g * interval '7 days' from generate_series(0, 4) g;
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary,
  '5 × Termin angelegt: Training L A, 01.10.2093 17:00 u. a.', 'Serie ergibt einen Eintrag');
select is(jsonb_array_length((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).details), 5, 'mit allen Terminen');

-- Präsenz: zusammengefasst
insert into public.attendance (event_id, player_id, status) values
  ('a3200000-0000-0000-0000-0000000000e1', 'a3200000-0000-0000-0000-0000000000c1', 'anwesend');
insert into public.attendance (event_id, player_id, status) values
  ('a3200000-0000-0000-0000-0000000000e1', 'a3200000-0000-0000-0000-0000000000c1', 'entschuldigt'),
  ('a3200000-0000-0000-0000-0000000000e1', 'a3200000-0000-0000-0000-0000000000c2', 'anwesend')
  on conflict (event_id, player_id) do update set status = excluded.status;
select is(pg_temp.n('a3200000-0000-0000-0000-000000000001'), 4, 'Präsenz-Klicks: ein Eintrag');
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary,
  'Präsenz eingetragen: Meisterschaft L A gegen FC X, 08.09.2093 15:30 (2 Personen)', 'Präsenz-Text');
select is((select x ->> 'new' from jsonb_array_elements((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).details) x
  where x ->> 'label' like 'Muster Max%'), 'Entschuldigt', 'letzter Stand je Person');

-- Vertrauliches: Inhalt nicht im Logbuch
insert into public.player_notes (id, player_id, body) values
  ('a3200000-0000-0000-0000-0000000000a1', 'a3200000-0000-0000-0000-0000000000c1', 'Geheimsache');
update public.player_notes set body = 'Geheimsache zwei' where id = 'a3200000-0000-0000-0000-0000000000a1';
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary,
  'Notiz geändert: Muster Max (L A)', 'Notiz im Logbuch');
insert into public.feedback (message, user_id) values ('Geheimsache drei', 'a3200000-0000-0000-0000-000000000001');
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary, 'Feedback gesendet', 'Feedback ohne Inhalt');
select is(pg_temp.n('a3200000-0000-0000-0000-000000000001'), 7, 'sieben Einträge');
insert into public.feedback (message, user_id) values ('anonym', null);
select is(pg_temp.n('a3200000-0000-0000-0000-000000000001'), 7, 'anonymes Feedback hinterlässt keine Spur');

-- Rechte am Logbuch
select is((select count(*)::int from public.activity_log), 0, 'Nicht-Admins sehen nichts');
select throws_ok($$ insert into public.activity_log (area, action, summary) values ('x', 'insert', 'x') $$, '42501', null, 'niemand schreibt direkt');
select throws_ok($$ select public.write_activity(null, 'x', 'insert', 'x') $$, '42501', null, 'auch nicht über die Funktion');

-- ---------- Verknüpfungen für das Löschen ----------
update public.events set goals_for = 2, goals_against = 1, report = 'Gut' where id = 'a3200000-0000-0000-0000-0000000000e1';
insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind, is_request) values
  ('a3200000-0000-0000-0000-0000000000f1', '2093-10-01', '17:00', '18:30', 'a3200000-0000-0000-0000-000000000011', 'training', true);
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary,
  'Feldwunsch angelegt: L A, L Anlage · Eins, 01.10.2093 17:00–18:30', 'Feldwunsch im Logbuch');
insert into public.bus_trips (bus_id, event_id, depart_at, return_at) values
  ('a3200000-0000-0000-0000-0000000000b0', 'a3200000-0000-0000-0000-0000000000e1', '2093-09-08 13:00+02', '2093-09-08 19:00+02');
insert into public.camera_reservations (event_id) values ('a3200000-0000-0000-0000-0000000000e1');
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary,
  'Veo-Kamera reserviert: Meisterschaft L A gegen FC X, 08.09.2093 15:30', 'Kamera im Logbuch');
insert into public.club_event_responses (event_id, user_id, status) values
  ('a3200000-0000-0000-0000-0000000000d1', 'a3200000-0000-0000-0000-000000000001', 'zusage');
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000001')).summary,
  'Rückmeldung abgegeben: L Fest (Zusage)', 'Zusage im Logbuch');

-- ---------- Betreuer ----------
set local request.jwt.claims to '{"sub":"a3200000-0000-0000-0000-000000000002","role":"authenticated"}';
select lives_ok($$ insert into public.players (team_id, first_name, last_name) values
  ('a3200000-0000-0000-0000-000000000011', 'Neu', 'Person') $$, 'Betreuer bearbeitet den Kader der eigenen Mannschaft');

-- ---------- Admin ----------
set local request.jwt.claims to '{"sub":"a3200000-0000-0000-0000-000000000009","role":"authenticated"}';
select is((select count(*)::int from public.activity_log where search ilike '%geheimsache%'), 0, 'Inhalte von Notiz und Feedback stehen nirgends');
select ok((select count(*) from public.activity_log where user_id = 'a3200000-0000-0000-0000-000000000001') > 7, 'Admin liest das Logbuch');
select throws_ok($$ delete from public.activity_log $$, '42501', null, 'auch Admins löschen keine Einträge');
update public.profiles set role = 'trainer' where id = 'a3200000-0000-0000-0000-000000000002';
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000009')).details,
  '[{"label": "Rolle", "old": "Betreuer", "new": "Trainer"}]'::jsonb, 'Rollenwechsel im Logbuch');

-- ---------- Anmeldung ----------
reset role;
set local request.jwt.claims to '';
update auth.users set last_sign_in_at = now() where id = 'a3200000-0000-0000-0000-000000000002';
select is((pg_temp.last_entry('a3200000-0000-0000-0000-000000000002')).action, 'login', 'Anmeldung im Logbuch');

-- ---------- Konto löschen ----------
select lives_ok($$ delete from auth.users where id = 'a3200000-0000-0000-0000-000000000001' $$, 'Konto mit allen Verknüpfungen löschen');
select is((select count(*)::int from public.profiles where id = 'a3200000-0000-0000-0000-000000000001'), 0, 'Profil ist weg');
select is((select coalesce(created_by, report_updated_by)::text || report from public.events where id = 'a3200000-0000-0000-0000-0000000000e1'),
  null, 'Spielbericht zeigt nicht mehr auf das gelöschte Konto');
select is((select report from public.events where id = 'a3200000-0000-0000-0000-0000000000e1'), 'Gut', 'Spielbericht bleibt');
select ok((select count(*) > 7 and bool_and(user_id is null) from public.activity_log where user_name = 'Cora Co'), 'Logbuch behält Einträge und Namen');

select * from finish();
rollback;
