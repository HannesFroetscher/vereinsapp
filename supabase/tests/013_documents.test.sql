begin;
select plan(4);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1000000-0000-0000-0000-000000000001', 't1@doc.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000003', 'ad@doc.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a1000000-0000-0000-0000-000000000003';

select is((select public from storage.buckets where id = 'dokumente'), false, 'Bucket dokumente ist privat');

-- Trainer: lesen ja, hochladen nein
set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('dokumente', 'trainingsphilosophie.pdf') $$,
  '42501', null, 'Trainer darf nicht hochladen');

-- Admin darf hochladen
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('dokumente', 'trainingsphilosophie.pdf') $$,
  'Admin lädt hoch');

set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select count(*)::int from storage.objects where bucket_id = 'dokumente'), 1, 'Trainer sieht das Dokument');

select * from finish();
rollback;
