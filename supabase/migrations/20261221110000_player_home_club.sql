-- Stammverein je Spieler. Alle vorhandenen Spieler bekommen „St. Martin Moos“; neue Spieler
-- müssen ihn in der App angeben (Pflichtfeld), der Standardwert sichert nur andere Wege ab.
alter table public.players
  add column home_club text not null default 'St. Martin Moos'
    check (char_length(btrim(home_club)) between 1 and 120);
