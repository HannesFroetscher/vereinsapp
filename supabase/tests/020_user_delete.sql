begin;
select plan(5);

-- Trainer mit Termin, Notiz, Präsenz und Zu-/Absage; dann wird das Konto gelöscht
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2000000-0000-0000-0000-000000000001', 'weg@ud.test', '{"full_name":"Geht Weg"}', 'authenticated', 'authenticated');
insert into public.seasons (id, name, starts_on, ends_on, is_current)
  values ('b2000000-0000-0000-0000-000000000001', 'pgTAP 2099', '2099-07-01', '2100-06-30', false);
insert into public.teams (id, season_id, name)
  values ('c2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001', 'pgTAP Löschen');
insert into public.players (id, team_id, first_name, last_name)
  values ('d2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', 'P', 'T');
insert into public.events (id, team_id, type, starts_at, created_by)
  values ('e2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', 'training',
          '2099-09-01 18:00+02', 'a2000000-0000-0000-0000-000000000001');
update public.events set created_by = 'a2000000-0000-0000-0000-000000000001'
  where id = 'e2000000-0000-0000-0000-000000000001';
insert into public.player_notes (player_id, body, created_by)
  values ('d2000000-0000-0000-0000-000000000001', 'Notiz', 'a2000000-0000-0000-0000-000000000001');
insert into public.attendance (event_id, player_id, status, updated_by)
  values ('e2000000-0000-0000-0000-000000000001', 'd2000000-0000-0000-0000-000000000001', 'anwesend',
          'a2000000-0000-0000-0000-000000000001');
insert into public.club_events (id, title, starts_at)
  values ('f2000000-0000-0000-0000-000000000001', 'pgTAP Fest', '2099-09-10 19:00+02');
insert into public.club_event_responses (event_id, user_id, status)
  values ('f2000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'zusage');

select lives_ok(
  $$ delete from auth.users where id = 'a2000000-0000-0000-0000-000000000001' $$,
  'Konto mit Termin, Notiz, Präsenz und Zusage lässt sich löschen');
select is((select count(*)::int from public.profiles where id = 'a2000000-0000-0000-0000-000000000001'), 0, 'Profil ist weg');
select is((select count(*)::int from public.events where id = 'e2000000-0000-0000-0000-000000000001' and created_by is null), 1, 'Termin bleibt, ohne Ersteller');
select is((select count(*)::int from public.attendance where event_id = 'e2000000-0000-0000-0000-000000000001'), 1, 'Präsenz bleibt');
select is((select count(*)::int from public.club_event_responses where event_id = 'f2000000-0000-0000-0000-000000000001'), 0, 'Zusage ist weg');

select * from finish();
rollback;
