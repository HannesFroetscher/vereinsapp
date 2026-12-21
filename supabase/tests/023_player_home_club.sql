begin;
select plan(3);

select is(
  (select count(*)::int from public.players where home_club is null or btrim(home_club) = ''),
  0, 'Jeder Spieler hat einen Stammverein');
insert into public.seasons (id, name, starts_on, ends_on, is_current)
  values ('b2300000-0000-0000-0000-000000000001', 'pgTAP 2098', '2098-07-01', '2099-06-30', false);
insert into public.teams (id, season_id, name)
  values ('c2300000-0000-0000-0000-000000000001', 'b2300000-0000-0000-0000-000000000001', 'pgTAP Stamm');
insert into public.players (id, team_id, first_name, last_name, home_club)
  values ('d2300000-0000-0000-0000-000000000001', 'c2300000-0000-0000-0000-000000000001', 'A', 'B', 'SV Gast');
select is((select home_club from public.players where id = 'd2300000-0000-0000-0000-000000000001'),
  'SV Gast', 'Stammverein wird gespeichert');
select throws_ok(
  $$ update public.players set home_club = ' ' where id = 'd2300000-0000-0000-0000-000000000001' $$,
  '23514', null, 'Stammverein darf nicht leer sein');

select * from finish();
rollback;
