begin;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2500000-0000-0000-0000-000000000001', 't@tc.test', '{"full_name":"T"}', 'authenticated', 'authenticated');
insert into public.seasons (id, name, starts_on, ends_on) values
  ('a2500000-0000-0000-0000-0000000000aa', 'pgTAP Farben', '2090-07-01', '2091-06-30');
insert into public.teams (id, season_id, name) values
  ('a2500000-0000-0000-0000-000000000011', 'a2500000-0000-0000-0000-0000000000aa', 'U8'),
  ('a2500000-0000-0000-0000-000000000012', 'a2500000-0000-0000-0000-0000000000aa', 'Bambini'),
  ('a2500000-0000-0000-0000-000000000013', 'a2500000-0000-0000-0000-0000000000aa', 'Fantasie A'),
  ('a2500000-0000-0000-0000-000000000014', 'a2500000-0000-0000-0000-0000000000aa', 'Fantasie B');
insert into public.team_trainers (team_id, profile_id) values
  ('a2500000-0000-0000-0000-000000000011', 'a2500000-0000-0000-0000-000000000001');

select is((select color from public.teams where name = 'U8' and season_id = 'a2500000-0000-0000-0000-0000000000aa'), '#FFFF00', 'U8 gelb wie in der Vorlage');
select is((select color from public.teams where name = 'Bambini' and season_id = 'a2500000-0000-0000-0000-0000000000aa'), '#62CCF6', 'Bambini hellblau');
select isnt(
  (select color from public.teams where id = 'a2500000-0000-0000-0000-000000000013'),
  (select color from public.teams where id = 'a2500000-0000-0000-0000-000000000014'),
  'Unbekannte Namen bekommen verschiedene Farben');
select ok((select color is not null from public.teams where id = 'a2500000-0000-0000-0000-000000000014'), 'Jede neue Mannschaft hat eine Farbe');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2500000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ select public.set_team_color('a2500000-0000-0000-0000-000000000011', '#123abc') $$, 'Trainer ändert Farbe der eigenen Mannschaft');
select throws_ok($$ select public.set_team_color('a2500000-0000-0000-0000-000000000012', '#123abc') $$, '42501', null, 'Nicht bei fremder Mannschaft');
select throws_ok($$ select public.set_team_color('a2500000-0000-0000-0000-000000000011', 'rot') $$, '22023', null, 'Ungültige Farbe abgelehnt');
reset role;
select is((select color from public.teams where id = 'a2500000-0000-0000-0000-000000000011'), '#123ABC', 'Farbe gespeichert');

select * from finish();
rollback;
