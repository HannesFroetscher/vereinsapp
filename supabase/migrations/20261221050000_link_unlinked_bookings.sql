-- Platzbuchungen von Mannschaften, die (z. B. über „Woche planen“ oder „Woche kopieren“) ohne
-- Termin angelegt wurden, bekommen nachträglich einen Termin: ein vorhandener Termin der
-- Mannschaft, der sich zeitlich überschneidet, wird verknüpft, sonst wird einer angelegt
-- (Training → Training, Spiel → Meisterschaft, sonst Sonstiges; Ort = Anlage · Platz).
-- Gleiche Mannschaft, Tag und Zeit (beide Hälften eines ganzen Feldes) teilen sich einen Termin.
create or replace function public.link_unlinked_bookings()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  g record;
  v_id uuid;
  v_from timestamptz;
  v_to timestamptz;
  v_count integer := 0;
begin
  for g in
    select b.team_id, b.date, b.start_time, b.end_time, min(b.kind::text) as kind,
           min(v.name || ' · ' || f.name) as location
    from public.field_bookings b
    join public.fields f on f.id = b.field_id
    join public.venues v on v.id = f.venue_id
    where b.event_id is null and b.team_id is not null
    group by b.team_id, b.date, b.start_time, b.end_time
  loop
    v_from := (g.date + g.start_time) at time zone 'Europe/Rome';
    v_to := (g.date + g.end_time) at time zone 'Europe/Rome';
    select e.id into v_id
    from public.events e
    where e.team_id = g.team_id
      and e.starts_at < v_to
      and coalesce(e.ends_at, e.starts_at + interval '90 minutes') > v_from
    order by e.starts_at
    limit 1;
    if v_id is null then
      insert into public.events (team_id, type, starts_at, ends_at, location)
      values (
        g.team_id,
        (case g.kind when 'spiel' then 'meisterschaft' when 'training' then 'training' else 'sonstiges' end)::public.event_type,
        v_from, v_to, g.location)
      returning id into v_id;
    end if;
    update public.field_bookings
    set event_id = v_id
    where event_id is null and team_id = g.team_id and date = g.date
      and start_time = g.start_time and end_time = g.end_time;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke execute on function public.link_unlinked_bookings() from public, anon, authenticated;

select public.link_unlinked_bookings();
