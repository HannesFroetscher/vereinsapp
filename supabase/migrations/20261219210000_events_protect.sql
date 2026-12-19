-- AP-2.fix1: created_by/created_at von Terminen sind unveränderlich; ein Termin kann nicht
-- die Mannschaft wechseln (sonst passte vorhandene Anwesenheit nicht mehr zur Mannschaft).
create function public.protect_event_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  if new.team_id is distinct from old.team_id then
    raise exception 'Ein Termin kann nicht die Mannschaft wechseln';
  end if;
  return new;
end;
$$;
create trigger events_protect_update before update on public.events
  for each row execute function public.protect_event_update();
