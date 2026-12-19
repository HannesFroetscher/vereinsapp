begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email, aud, role) values
  ('a1000000-0000-0000-0000-000000000001', 'sc-t@rls.test', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000002', 'sc-a@rls.test', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = 'a1000000-0000-0000-0000-000000000002';
update public.seasons set is_current = false;
insert into public.seasons (id, name, starts_on, ends_on, is_current) values
  ('b1000000-0000-0000-0000-000000000001', 'SC alt', '2040-07-01', '2041-06-30', true),
  ('b1000000-0000-0000-0000-000000000002', 'SC neu', '2041-07-01', '2042-06-30', false);

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok($$select public.set_current_season('b1000000-0000-0000-0000-000000000002')$$, '42501', null,
  'Trainer kann die aktuelle Saison nicht umschalten');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000002","role":"authenticated"}';
select lives_ok($$select public.set_current_season('b1000000-0000-0000-0000-000000000002')$$,
  'Admin schaltet die aktuelle Saison um');
reset role;

select is((select name from public.seasons where is_current), 'SC neu', 'Genau die neue Saison ist aktuell');
select is((select count(*) from public.seasons where is_current), 1::bigint, 'Nur eine aktuelle Saison');

select * from finish();
rollback;
