-- Mannschaftsfarben wie in der Papiervorlage „Feldeinteilung“ des Vereins vergeben,
-- neue Mannschaften bekommen automatisch eine Farbe, Trainer dürfen die Farbe
-- ihrer eigenen Mannschaft ändern.

-- Farbe zu einem Mannschaftsnamen laut Vorlage (null = kein bekanntes Muster).
create function public.team_color_for_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_name ~* '^U ?12.*wei' then '#C6EFCE'
    when p_name ~* '^U ?6([^0-9]|$)' then '#4ED25A'
    when p_name ~* '^U ?7([^0-9]|$)' then '#45B3E1'
    when p_name ~* '^U ?8([^0-9]|$)' then '#FFFF00'
    when p_name ~* '^U ?9([^0-9]|$)' then '#FF0000'
    when p_name ~* '^U ?10([^0-9]|$)' then '#FF7C80'
    when p_name ~* '^U ?11([^0-9]|$)' then '#00B0F0'
    when p_name ~* '^U ?12([^0-9]|$)' then '#92D050'
    when p_name ~* '^U ?13([^0-9]|$)' then '#FFC000'
    when p_name ~* '^U ?14([^0-9]|$)' then '#FF66CC'
    when p_name ~* '^U ?15([^0-9]|$)' then '#00B050'
    when p_name ~* '^U ?1[67]([^0-9]|$)' then '#C00000'
    when p_name ~* '^B[- ]?Jug' then '#00B050'
    when p_name ~* '^A[- ]?Jug' then '#C00000'
    when p_name ~* '^Junior' then '#7030A0'
    when p_name ~* '^Erste' then '#002060'
    when p_name ~* '^(Zweite|Reserve|Amateur)' then '#2F5597'
    when p_name ~* 'bambini|minis' then '#62CCF6'
    when p_name ~* '^(KG|Kinderg)' then '#8DDA74'
    when p_name ~* '^(AH|Alte Herren|Altherren)' then '#F4C7AA'
    when p_name ~* 'damen|frauen|mädchen|maedchen' then '#E36C9A'
  end
$$;

-- Farbe für eine (neue) Mannschaft: laut Vorlage, sonst die erste Farbe der Ersatzliste,
-- die in der Saison noch nicht vergeben ist.
create function public.pick_team_color(p_name text, p_season_id uuid, p_team_id uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_color text := public.team_color_for_name(p_name);
  v_palette text[] := array[
    '#8064A2', '#F79646', '#4BACC6', '#9BBB59', '#C0504D', '#1F497D', '#FFD966', '#A9D18E',
    '#B4C7E7', '#F8CBAD', '#7F6000', '#548235', '#843C0C', '#D9D2E9', '#BF8F00', '#A6A6A6'
  ];
  v_c text;
begin
  if v_color is not null then
    return v_color;
  end if;
  foreach v_c in array v_palette loop
    if not exists (
      select 1 from public.teams t
      where t.season_id = p_season_id and upper(t.color) = v_c
        and t.id is distinct from p_team_id
    ) then
      return v_c;
    end if;
  end loop;
  return v_palette[1 + (abs(hashtext(p_name)) % array_length(v_palette, 1))];
end;
$$;

create function public.set_default_team_color()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.color is null then
    new.color := public.pick_team_color(new.name, new.season_id, new.id);
  end if;
  return new;
end;
$$;

create trigger teams_default_color
  before insert on public.teams
  for each row execute function public.set_default_team_color();

-- Einmalige Erstvergabe für alle bestehenden Mannschaften (erst bekannte Namen,
-- dann die übrigen nacheinander, damit die Ersatzfarben je Saison verschieden sind).
update public.teams set color = public.team_color_for_name(name)
where public.team_color_for_name(name) is not null;

do $$
declare
  r record;
begin
  update public.teams set color = null where public.team_color_for_name(name) is null;
  for r in
    select id, name, season_id from public.teams where color is null order by sort_order, name
  loop
    update public.teams set color = public.pick_team_color(r.name, r.season_id, r.id)
    where id = r.id;
  end loop;
end;
$$;

-- Trainer ändern die Farbe ihrer eigenen Mannschaft (Admins jede); sonst nichts an der Mannschaft.
create function public.set_team_color(p_team_id uuid, p_color text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin() or public.is_trainer_of(p_team_id)) then
    raise exception 'Nur Trainer der Mannschaft oder Admins dürfen die Farbe ändern'
      using errcode = '42501';
  end if;
  if p_color is null or p_color !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'Ungültige Farbe' using errcode = '22023';
  end if;
  update public.teams set color = upper(p_color) where id = p_team_id;
end;
$$;

revoke execute on function public.set_team_color(uuid, text) from public, anon;
grant execute on function public.set_team_color(uuid, text) to authenticated;
