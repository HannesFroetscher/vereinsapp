begin;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2100000-0000-0000-0000-000000000001', 't@ced.test', '{"full_name":"T"}', 'authenticated', 'authenticated');
insert into public.club_events (id, title, starts_at)
  values ('f2100000-0000-0000-0000-000000000001', 'pgTAP Löschfest', '2099-09-10 19:00+02');
insert into public.club_event_responses (event_id, user_id, status)
  values ('f2100000-0000-0000-0000-000000000001', 'a2100000-0000-0000-0000-000000000001', 'zusage');

select lives_ok(
  $$ delete from public.club_events where id = 'f2100000-0000-0000-0000-000000000001' $$,
  'Vereinstermin mit Zusage lässt sich löschen');
select is((select count(*)::int from public.club_event_responses where event_id = 'f2100000-0000-0000-0000-000000000001'), 0, 'Zusagen sind weg');
select is((select count(*)::int from public.club_event_response_log where event_id = 'f2100000-0000-0000-0000-000000000001'), 0, 'Protokoll ist weg');

select * from finish();
rollback;
