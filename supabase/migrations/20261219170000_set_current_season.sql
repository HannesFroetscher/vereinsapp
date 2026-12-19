-- AP-1.fix1: Aktuelle Saison atomar umschalten (eine Transaktion statt zwei getrennter Updates).
-- security invoker: Die RLS-Regeln (nur Admins schreiben Saisonen) gelten weiterhin.
create function public.set_current_season(p_season_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Nur Admins dürfen die aktuelle Saison festlegen' using errcode = '42501';
  end if;
  if not exists (select 1 from public.seasons where id = p_season_id) then
    raise exception 'Saison nicht gefunden' using errcode = 'P0002';
  end if;
  update public.seasons set is_current = false where is_current and id <> p_season_id;
  update public.seasons set is_current = true where id = p_season_id;
end;
$$;

revoke execute on function public.set_current_season(uuid) from public, anon;
grant execute on function public.set_current_season(uuid) to authenticated;
