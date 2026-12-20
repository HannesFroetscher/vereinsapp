-- Vereinstermine: alle lesen, nur Admins schreiben
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('a4000000-0000-0000-0000-000000000001', 't1@club.test', '{"full_name":"Trainer"}', 'authenticated', 'authenticated'),
  ('a4000000-0000-0000-0000-000000000003', 'ad@club.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a4000000-0000-0000-0000-000000000003';

select ok((select relrowsecurity from pg_class where oid = 'public.club_events'::regclass), 'RLS aktiv');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a4000000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into public.club_events (id, title, kind, starts_at, important)
     values ('c4000000-0000-0000-0000-000000000001', 'Trainersitzung', 'sitzung', '2030-09-10 19:00+02', true) $$,
  'Admin trägt Vereinstermin ein');
select throws_ok(
  $$ insert into public.club_events (title, starts_at, ends_at) values ('X', '2030-09-10 19:00+02', '2030-09-10 18:00+02') $$,
  '23514', null, 'Ende nach Beginn');
select throws_ok(
  $$ insert into public.club_events (title, starts_at) values ('   ', '2030-09-10 19:00+02') $$,
  '23514', null, 'Titel nötig');

set local request.jwt.claims to '{"sub":"a4000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select title from public.club_events where id = 'c4000000-0000-0000-0000-000000000001'), 'Trainersitzung', 'Trainer liest');
select throws_ok(
  $$ insert into public.club_events (title, starts_at) values ('Fest', '2030-09-11 19:00+02') $$,
  '42501', null, 'Trainer trägt keinen Vereinstermin ein');
update public.club_events set important = false where id = 'c4000000-0000-0000-0000-000000000001';
select is((select important from public.club_events where id = 'c4000000-0000-0000-0000-000000000001'), true, 'Trainer ändert nichts');

select * from finish();
rollback;
