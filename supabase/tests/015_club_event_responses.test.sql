begin;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1000000-0000-0000-0000-000000000001', 't1@rsvp.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000002', 't2@rsvp.test', '{"full_name":"Trainer Zwei"}', 'authenticated', 'authenticated');
insert into public.club_events (id, title, starts_at)
values ('ce000000-0000-0000-0000-000000000001', 'Trainersitzung', '2030-11-01 18:00+00');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$ insert into public.club_event_responses (event_id, status) values ('ce000000-0000-0000-0000-000000000001', 'zusage') $$,
  'Trainer sagt zu');
select throws_ok(
  $$ insert into public.club_event_responses (event_id, user_id, status)
     values ('ce000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000002', 'absage') $$,
  '42501', null, 'Nicht für andere zu- oder absagen');

set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.club_event_responses where event_id = 'ce000000-0000-0000-0000-000000000001'), 1, 'Andere sehen die Zusage');
update public.club_event_responses set status = 'absage' where event_id = 'ce000000-0000-0000-0000-000000000001';
select is((select status from public.club_event_responses where event_id = 'ce000000-0000-0000-0000-000000000001'), 'zusage', 'Fremde Zusage nicht änderbar');

set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
update public.club_event_responses set status = 'absage' where event_id = 'ce000000-0000-0000-0000-000000000001';
select is((select status from public.club_event_responses where event_id = 'ce000000-0000-0000-0000-000000000001'), 'absage', 'Eigene Rückmeldung änderbar');

select * from finish();
rollback;
