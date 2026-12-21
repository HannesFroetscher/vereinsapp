begin;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1000000-0000-0000-0000-000000000001', 't1@log.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000003', 'ad@log.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a1000000-0000-0000-0000-000000000003';
insert into public.club_events (id, title, starts_at)
values ('ce000000-0000-0000-0000-000000000002', 'Log-Test', '2030-11-02 18:00+00');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into public.club_event_responses (event_id, status) values ('ce000000-0000-0000-0000-000000000002', 'zusage');
update public.club_event_responses set status = 'absage' where event_id = 'ce000000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.club_event_response_log where event_id = 'ce000000-0000-0000-0000-000000000002'), 0, 'Trainer sieht den Verlauf nicht');

set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.club_event_response_log where event_id = 'ce000000-0000-0000-0000-000000000002'), 2, 'Admin sieht Zusage und Änderung');
select is(
  (select old_status || '>' || new_status from public.club_event_response_log
   where event_id = 'ce000000-0000-0000-0000-000000000002' and old_status is not null),
  'zusage>absage', 'Änderung festgehalten');

select * from finish();
rollback;
