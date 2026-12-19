-- AP-2.fix1: Schutz von Termin-Metadaten
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a0000000-0000-0000-0000-000000000001', 't1@prot.test', '{"full_name":"T1"}', 'authenticated', 'authenticated'),
  ('a0000000-0000-0000-0000-000000000002', 't2@prot.test', '{"full_name":"T2"}', 'authenticated', 'authenticated');
insert into public.seasons (id, name, starts_on, ends_on, is_current)
values ('b0000000-0000-0000-0000-000000000001', 'Prot-Test', '2030-07-01', '2031-06-30', false);
insert into public.teams (id, season_id, name) values
  ('c0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000001', 'A'),
  ('c0000000-0000-0000-0000-00000000000b', 'b0000000-0000-0000-0000-000000000001', 'B');
insert into public.team_trainers (team_id, profile_id) values
  ('c0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-000000000001');
insert into public.events (id, team_id, type, starts_at, created_by)
values ('e0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-00000000000a', 'training', '2030-09-01 17:00+02', 'a0000000-0000-0000-0000-000000000001');

set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}';
update public.events set created_by = 'a0000000-0000-0000-0000-000000000002', note = 'x'
  where id = 'e0000000-0000-0000-0000-00000000000a';
select is((select created_by from public.events where id = 'e0000000-0000-0000-0000-00000000000a'),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'created_by bleibt beim Update erhalten');
select is((select note from public.events where id = 'e0000000-0000-0000-0000-00000000000a'),
  'x', 'übrige Felder werden geändert');
select throws_ok(
  $$update public.events set team_id = 'c0000000-0000-0000-0000-00000000000b' where id = 'e0000000-0000-0000-0000-00000000000a'$$,
  'P0001', 'Ein Termin kann nicht die Mannschaft wechseln', 'Mannschaftswechsel eines Termins wird abgelehnt');
reset role;
select * from finish();
rollback;
