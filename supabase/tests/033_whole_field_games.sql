-- Spiele auf ganzem Feld durch Trainer: fest in freigegebener Woche, sonst Wunsch; Platzwechsel mit
-- ganzem Feld; gemeinsames Bestätigen/Ablehnen mit einer Mitteilung; Löschen eigener Spiele.
begin;
select plan(19);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a3300000-0000-0000-0000-000000000001', 'wt@wf.test', '{"full_name":"WT"}', 'authenticated', 'authenticated'),
  ('a3300000-0000-0000-0000-000000000009', 'wa@wf.test', '{"full_name":"WA"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a3300000-0000-0000-0000-000000000009';
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a3300000-0000-0000-0000-0000000000aa', 'pgTAP Ganzes Feld', '2093-07-01', '2094-06-30');
insert into public.teams (id, season_id, name, field_need) values
  ('a3300000-0000-0000-0000-000000000011', 'a3300000-0000-0000-0000-0000000000aa', 'WF A', 'ganz'),
  ('a3300000-0000-0000-0000-000000000012', 'a3300000-0000-0000-0000-0000000000aa', 'WF B', 'halb');
insert into public.team_trainers (team_id, profile_id) values
  ('a3300000-0000-0000-0000-000000000011', 'a3300000-0000-0000-0000-000000000001');
insert into public.venues (id, name, sort_order) values ('a3300000-0000-0000-0000-0000000000f0', 'WF Anlage', 94);
insert into public.fields (id, venue_id, name, short_name, surface, full_field_key, sort_order) values
  ('a3300000-0000-0000-0000-0000000000f1', 'a3300000-0000-0000-0000-0000000000f0', 'Nord', 'N', 'kunstrasen', 'wf-kr', 1),
  ('a3300000-0000-0000-0000-0000000000f2', 'a3300000-0000-0000-0000-0000000000f0', 'Süd', 'S', 'kunstrasen', 'wf-kr', 2),
  ('a3300000-0000-0000-0000-0000000000f3', 'a3300000-0000-0000-0000-0000000000f0', 'Haupt', 'H', 'naturrasen', null, 3);
-- Woche ab Mo 2093-09-07 offen, ab 2093-09-14 nicht
insert into public.field_open_weeks (week_start) values ('2093-09-07');
insert into public.events (id, team_id, type, starts_at, ends_at) values
  ('a3300000-0000-0000-0000-0000000000e1', 'a3300000-0000-0000-0000-000000000011', 'meisterschaft',
   '2093-09-09 15:00'::timestamp at time zone 'Europe/Rome', '2093-09-09 17:00'::timestamp at time zone 'Europe/Rome'),
  ('a3300000-0000-0000-0000-0000000000e2', 'a3300000-0000-0000-0000-000000000011', 'meisterschaft',
   '2093-09-16 15:00'::timestamp at time zone 'Europe/Rome', '2093-09-16 17:00'::timestamp at time zone 'Europe/Rome'),
  ('a3300000-0000-0000-0000-0000000000e3', 'a3300000-0000-0000-0000-000000000011', 'meisterschaft',
   '2093-09-17 15:00'::timestamp at time zone 'Europe/Rome', '2093-09-17 17:00'::timestamp at time zone 'Europe/Rome');
-- vom System/Admin vergebenes Spiel
insert into public.field_bookings (id, field_id, date, start_time, end_time, team_id, kind) values
  ('a3300000-0000-0000-0000-0000000000b9', 'a3300000-0000-0000-0000-0000000000f3', '2093-09-10', '15:00', '17:00', 'a3300000-0000-0000-0000-000000000011', 'spiel');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a3300000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind, event_id)
  select f.id, '2093-09-09', '15:00', '17:00', 'a3300000-0000-0000-0000-000000000011', 'spiel', 'a3300000-0000-0000-0000-0000000000e1'
  from public.fields f where f.full_field_key = 'wf-kr' $$, 'Offene Woche: Trainer bucht Spiel fest auf ganzem Feld');
select is((select count(*)::int from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e1' and not is_request), 2, 'beide Hälften fest');
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  select f.id, '2093-09-16', '15:00', '17:00', 'a3300000-0000-0000-0000-000000000011', 'spiel'
  from public.fields f where f.full_field_key = 'wf-kr' $$,
  'P0001', 'Die Feldbuchung für diesen Zeitraum ist noch nicht freigegeben – bitte als Wunsch eintragen', 'Geschlossene Woche: Spiel nicht fest');
delete from public.field_bookings where id = 'a3300000-0000-0000-0000-0000000000b9';
select is((select count(*)::int from public.field_bookings where id = 'a3300000-0000-0000-0000-0000000000b9'), 1, 'vom Admin vergebenes Spiel bleibt');

-- Platzwechsel über den Termin
select public.change_event_field('a3300000-0000-0000-0000-0000000000e1', 'a3300000-0000-0000-0000-0000000000f3', true);
select is((select string_agg(field_id::text, ',') from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e1'),
  'a3300000-0000-0000-0000-0000000000f3', 'Platz ohne zweite Hälfte: eine Buchung');
select public.change_event_field('a3300000-0000-0000-0000-0000000000e1', 'a3300000-0000-0000-0000-0000000000f2');
select is((select count(*)::int from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e1'), 1, 'Aufruf ohne Angabe (alte App): nur die Hälfte');
select public.change_event_field('a3300000-0000-0000-0000-0000000000e1', 'a3300000-0000-0000-0000-0000000000f2', true);
select is((select count(*)::int from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e1' and kind = 'spiel' and not is_request), 2, 'ganzes Feld: beide Hälften fest');
delete from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e1';
select is((select count(*)::int from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e1'), 0, 'Trainer löscht selbst gebuchtes Spiel');

-- geschlossene Woche: Wunsch auf ganzem Feld
select public.change_event_field('a3300000-0000-0000-0000-0000000000e2', 'a3300000-0000-0000-0000-0000000000f1', true);
select public.change_event_field('a3300000-0000-0000-0000-0000000000e3', 'a3300000-0000-0000-0000-0000000000f1', true);
select is((select count(*)::int from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e2' and is_request), 2, 'geschlossene Woche: zwei Wünsche');

-- Admin: eine Hälfte gesperrt → keine wird bestätigt
set local request.jwt.claims to '{"sub":"a3300000-0000-0000-0000-000000000009","role":"authenticated"}';
insert into public.field_bookings (id, field_id, date, start_time, end_time, kind) values
  ('a3300000-0000-0000-0000-0000000000b8', 'a3300000-0000-0000-0000-0000000000f2', '2093-09-16', '16:00', '18:00', 'sperre');
select throws_ok($$ update public.field_bookings set is_request = false where event_id = 'a3300000-0000-0000-0000-0000000000e2' $$,
  'P0001', 'Platz ist in dieser Zeit gesperrt oder belegt', 'eine Hälfte gesperrt → Bestätigen scheitert');
select is((select count(*)::int from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e2' and is_request), 2, 'beide bleiben Wunsch');
delete from public.field_bookings where id = 'a3300000-0000-0000-0000-0000000000b8';
select lives_ok($$ update public.field_bookings set is_request = false where event_id = 'a3300000-0000-0000-0000-0000000000e2' $$, 'Admin bestätigt ganzes Feld');
delete from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e3';
reset role;
select is((select count(*)::int from public.notifications where profile_id = 'a3300000-0000-0000-0000-000000000001' and kind = 'field_request_confirmed'), 1, 'eine Bestätigung');
select matches((select body from public.notifications where profile_id = 'a3300000-0000-0000-0000-000000000001' and kind = 'field_request_confirmed'),
  '^WF A: Mi., 16\.09\.2093, 15:00–17:00 · WF Anlage · (Nord \+ Süd|Süd \+ Nord)$', 'mit beiden Hälften');
select is((select count(*)::int from public.notifications where profile_id = 'a3300000-0000-0000-0000-000000000001' and kind = 'field_request_rejected'), 1, 'eine Ablehnung');
select matches((select body from public.notifications where profile_id = 'a3300000-0000-0000-0000-000000000001' and kind = 'field_request_rejected'),
  '17\.09\.2093.* · (Nord \+ Süd|Süd \+ Nord)$', 'Ablehnung mit beiden Hälften');

-- Rechte der neuen Funktion
select ok(not has_function_privilege('anon', 'public.change_event_field(uuid, uuid, boolean)', 'execute'), 'anon ruft change_event_field nicht auf');
set local role authenticated;
set local request.jwt.claims to '{"sub":"a3300000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok($$ insert into public.field_bookings (field_id, date, start_time, end_time, team_id, kind)
  values ('a3300000-0000-0000-0000-0000000000f1', '2093-09-09', '15:00', '17:00', 'a3300000-0000-0000-0000-000000000012', 'spiel') $$,
  '42501', null, 'kein Spiel für fremde Mannschaft');
select is((select count(*)::int from public.field_bookings where event_id = 'a3300000-0000-0000-0000-0000000000e2'), 2, 'bestätigtes ganzes Feld bleibt zusammen');

select * from finish();
rollback;
