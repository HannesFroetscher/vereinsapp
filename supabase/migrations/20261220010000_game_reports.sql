-- Spielergebnis und kurzer Spielbericht je Spiel-Termin (Trainer der Mannschaft schreiben über die
-- bestehende events-Policy). Wochenzusammenfassungen der KI werden in game_report_summaries abgelegt.
alter table public.events
  add column goals_for smallint check (goals_for between 0 and 99),
  add column goals_against smallint check (goals_against between 0 and 99),
  add column report text check (char_length(report) <= 3000),
  add column report_updated_at timestamptz,
  add column report_updated_by uuid references auth.users on delete set null;

-- Ergebnis/Bericht nur bei Spielen; Verfasser und Zeitpunkt setzt die Datenbank
create function public.set_report_meta()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.goals_for is not null or new.goals_against is not null or new.report is not null)
     and new.type not in ('meisterschaft', 'freundschaftsspiel', 'turnier') then
    raise exception 'Ergebnis und Spielbericht gibt es nur bei Spielen';
  end if;
  if tg_op = 'INSERT'
     or new.goals_for is distinct from old.goals_for
     or new.goals_against is distinct from old.goals_against
     or new.report is distinct from old.report then
    if new.goals_for is not null or new.goals_against is not null or new.report is not null then
      new.report_updated_at := now();
      new.report_updated_by := auth.uid();
    end if;
  else
    new.report_updated_at := old.report_updated_at;
    new.report_updated_by := old.report_updated_by;
  end if;
  return new;
end;
$$;

create trigger set_report_meta
  before insert or update on public.events
  for each row execute function public.set_report_meta();

-- KI-Wochenzusammenfassung (eine je Woche, Montag als Schlüssel); schreibt nur die Edge Function
create table public.game_report_summaries (
  week_start date primary key check (extract(isodow from week_start) = 1),
  summary text not null,
  model text not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users on delete set null
);
alter table public.game_report_summaries enable row level security;
create policy game_report_summaries_select on public.game_report_summaries
  for select to authenticated using (true);
grant select on public.game_report_summaries to authenticated;
grant select, insert, update, delete on public.game_report_summaries to service_role;
