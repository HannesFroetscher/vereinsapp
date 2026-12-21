begin;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1800000-0000-0000-0000-000000000001', 't1@cd.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a1800000-0000-0000-0000-000000000003', 'ad@cd.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a1800000-0000-0000-0000-000000000003';

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1800000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into public.club_documents (title) values ('pgTAP-Dokument') $$,
  'Admin legt Dokument an');
select throws_ok(
  $$ insert into public.club_documents (title) values ('  ') $$,
  '23514', null, 'Titel darf nicht leer sein');

set local request.jwt.claims to '{"sub":"a1800000-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select count(*)::int from public.club_documents where title = 'pgTAP-Dokument'), 1, 'Trainer sieht Dokumente');
select throws_ok(
  $$ insert into public.club_documents (title) values ('Trainer') $$,
  '42501', null, 'Trainer darf kein Dokument anlegen');
reset role;
select ok(
  (select 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' = any(allowed_mime_types)
   from storage.buckets where id = 'dokumente'),
  'Bucket erlaubt Word-Dateien');

select * from finish();
rollback;
