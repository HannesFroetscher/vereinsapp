begin;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1000000-0000-0000-0000-000000000001', 't1@tu.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000003', 'ad@tu.test', '{"full_name":"Admin"}', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a1000000-0000-0000-0000-000000000003';

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into public.training_units (category, title) values ('spielformen', 'pgTAP-Einheit') $$,
  'Admin legt Einheit an');
select lives_ok(
  $$ insert into public.training_units (category, title, principles, players, material, procedure, coaching)
     values ('spielformen', 'pgTAP-Struktur', 'Pressing', '8–12', 'Hütchen, 4 Minitore', 'Ablauf …', 'Coaching …') $$,
  'Übung mit voller Struktur');
select throws_ok(
  $$ insert into public.training_units (category, title) values ('torwart', 'x') $$,
  '23514', null, 'Nur bekannte Kategorien');

set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select count(*)::int from public.training_units where title = 'pgTAP-Einheit'), 1, 'Trainer sieht Einheiten');
select throws_ok(
  $$ insert into public.training_units (category, title) values ('spielformen', 'Trainer') $$,
  '42501', null, 'Trainer darf keine Einheit anlegen');
reset role;
select ok(
  (select 'image/gif' = any(allowed_mime_types) from storage.buckets where id = 'dokumente'),
  'Bucket erlaubt GIFs');

select * from finish();
rollback;
