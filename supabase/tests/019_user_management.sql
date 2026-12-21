begin;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1900000-0000-0000-0000-000000000001', 't1@um.test', '{"full_name":"Trainer Eins","username":"pgtap.eins"}', 'authenticated', 'authenticated'),
  ('a1900000-0000-0000-0000-000000000002', 't2@um.test', '{"full_name":"Trainer Zwei"}', 'authenticated', 'authenticated'),
  ('a1900000-0000-0000-0000-000000000003', 'ad@um.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a1900000-0000-0000-0000-000000000003';

select is((select username from public.profiles where id = 'a1900000-0000-0000-0000-000000000001'),
  'pgtap.eins', 'Benutzername kommt aus den Metadaten');
select throws_ok(
  $$ update public.profiles set username = 'A B' where id = 'a1900000-0000-0000-0000-000000000002' $$,
  '23514', null, 'Benutzername nur mit erlaubten Zeichen');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1900000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ update public.profiles set username = 'neu.name' where id = 'a1900000-0000-0000-0000-000000000001' $$,
  '42501', null, 'Trainer ändert Benutzernamen nicht selbst');
select lives_ok(
  $$ insert into public.trainer_licenses (profile_id, name) values ('a1900000-0000-0000-0000-000000000001', 'UEFA C') $$,
  'Trainer trägt eigene Lizenz ein');
select lives_ok(
  $$ insert into public.trainer_details (profile_id, phone) values ('a1900000-0000-0000-0000-000000000001', '+39 123') $$,
  'Trainer trägt eigene Kontaktdaten ein');
select throws_ok(
  $$ insert into public.trainer_history (profile_id, period) values ('a1900000-0000-0000-0000-000000000002', '2024') $$,
  '42501', null, 'Trainer schreibt nicht bei anderen');

set local request.jwt.claims to '{"sub":"a1900000-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.trainer_licenses where profile_id = 'a1900000-0000-0000-0000-000000000001'),
  0, 'Andere Trainer sehen fremde Lizenzen nicht');
select is((select count(*)::int from public.trainer_details where profile_id = 'a1900000-0000-0000-0000-000000000001'),
  0, 'Andere Trainer sehen fremde Kontaktdaten nicht');

set local request.jwt.claims to '{"sub":"a1900000-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.trainer_licenses where profile_id = 'a1900000-0000-0000-0000-000000000001'),
  1, 'Admin sieht alle Lizenzen');

select * from finish();
rollback;
