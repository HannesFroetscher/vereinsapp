-- Feste Struktur einer Trainingsübung: Titel, mögliche Prinzipien/Schwerpunkte, mögliche Anzahl
-- Spieler, Material, Ablauf, Coaching. Die bisherige Beschreibung wird zum Ablauf.
alter table public.training_units rename column description to procedure;
alter table public.training_units
  add column principles text check (char_length(principles) <= 1000),
  add column players text check (char_length(players) <= 100),
  add column material text check (char_length(material) <= 1000),
  add column coaching text check (char_length(coaching) <= 2000);
