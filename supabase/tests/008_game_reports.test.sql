-- Spielergebnis und Spielbericht
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('a2000000-0000-0000-0000-000000000001', 't1@rep.test', '{"full_name":"Trainer Eins"}', 'authenticated', 'authenticated'),
  ('a2000000-0000-0000-0000-000000000002', 't2@rep.test', '{"full_name":"Trainer Zwei"}', 'authenticated', 'authenticated');
insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('b2000000-0000-0000-0000-000000000001', 'Rep-Test', '2030-07-01', '2031-06-30', false);
insert into public.teams (id, season_id, name)
values ('c2000000-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000001', 'Team A');
insert into public.team_trainers (team_id, profile_id)
values ('c2000000-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001');
insert into public.events (id, team_id, type, starts_at) values
  ('e2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-00000000000a', 'meisterschaft', '2030-09-05 10:00+02'),
  ('e2000000-0000-0000-0000-000000000002', 'c2000000-0000-0000-0000-00000000000a', 'training', '2030-09-03 17:00+02');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2000000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$ update public.events set goals_for = 3, goals_against = 1, report = 'Gutes Spiel.' where id = 'e2000000-0000-0000-0000-000000000001' $$,
  'Trainer trägt Ergebnis und Bericht ein');
select is((select report_updated_by from public.events where id = 'e2000000-0000-0000-0000-000000000001'),
  'a2000000-0000-0000-0000-000000000001'::uuid, 'Verfasser wird gesetzt');
select throws_ok(
  $$ update public.events set report = 'x' where id = 'e2000000-0000-0000-0000-000000000002' $$,
  'P0001', 'Ergebnis und Spielbericht gibt es nur bei Spielen', 'Kein Bericht bei Training');
select throws_ok(
  $$ update public.events set goals_for = 120 where id = 'e2000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'Ergebnis plausibel');
select throws_ok(
  $$ insert into public.game_report_summaries (week_start, summary, model) values ('2030-09-02', 'x', 'm') $$,
  '42501', null, 'Trainer schreibt keine Zusammenfassung');

set local request.jwt.claims to '{"sub":"a2000000-0000-0000-0000-000000000002","role":"authenticated"}';
update public.events set report = 'fremd' where id = 'e2000000-0000-0000-0000-000000000001';
select is((select report from public.events where id = 'e2000000-0000-0000-0000-000000000001'), 'Gutes Spiel.', 'Fremder Trainer ändert keinen Bericht');
select is((select count(*)::int from public.game_report_summaries), 0, 'Zusammenfassungen lesbar (leer)');

select * from finish();
rollback;
