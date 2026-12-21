begin;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2400000-0000-0000-0000-000000000001', 't1@fb.test', '{"full_name":"T1"}', 'authenticated', 'authenticated'),
  ('a2400000-0000-0000-0000-000000000002', 't2@fb.test', '{"full_name":"T2"}', 'authenticated', 'authenticated'),
  ('a2400000-0000-0000-0000-000000000003', 'ad@fb.test', '{"full_name":"A"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a2400000-0000-0000-0000-000000000003';

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2400000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$ insert into public.feedback (user_id, message) values ('a2400000-0000-0000-0000-000000000001', 'pgTAP Lob') $$,
  'Trainer schickt Feedback mit Namen');
select lives_ok(
  $$ insert into public.feedback (message) values ('pgTAP anonym') $$,
  'Trainer schickt anonymes Feedback');
select throws_ok(
  $$ insert into public.feedback (user_id, message) values ('a2400000-0000-0000-0000-000000000002', 'fremd') $$,
  '42501', null, 'Nicht im Namen anderer');

set local request.jwt.claims to '{"sub":"a2400000-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.feedback where message like 'pgTAP%'), 0, 'Andere Trainer sehen nichts');
update public.feedback set done = true where message = 'pgTAP Lob';

set local request.jwt.claims to '{"sub":"a2400000-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.feedback where message like 'pgTAP%'), 2, 'Admin sieht alles');
select is((select count(*)::int from public.feedback where message like 'pgTAP%' and done), 0, 'Trainer kann nicht erledigen');
update public.feedback set done = true where message = 'pgTAP Lob';
select is((select done from public.feedback where message = 'pgTAP Lob'), true, 'Admin markiert erledigt');

set local request.jwt.claims to '{"sub":"a2400000-0000-0000-0000-000000000001","role":"authenticated"}';
delete from public.feedback where message = 'pgTAP Lob';
set local request.jwt.claims to '{"sub":"a2400000-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.feedback where message = 'pgTAP Lob'), 1, 'Trainer kann nicht löschen');
delete from public.feedback where message = 'pgTAP Lob';
select is((select count(*)::int from public.feedback where message = 'pgTAP Lob'), 0, 'Admin löscht Feedback');

select * from finish();
rollback;
