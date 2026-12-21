-- Trainingseinheiten im Reiter „Training“, nach Kategorien. Admins laden je Einheit eine Datei
-- hoch (PDF, Bild, animiertes GIF oder kurzes Video) in den privaten Bucket `dokumente`
-- (Pfad training/<id>/<Dateiname>); alle Angemeldeten sehen sie.
create table public.training_units (
  id uuid primary key default gen_random_uuid(),
  category text not null check (
    category in ('minispiele_aufwaermen', 'eins_gegen_eins', 'spielformen', 'abschlussspiele')
  ),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text check (char_length(description) <= 2000),
  file_path text check (char_length(file_path) <= 300),
  file_type text check (char_length(file_type) <= 100),
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index training_units_category on public.training_units (category, created_at);
alter table public.training_units enable row level security;
create policy training_units_select on public.training_units for select to authenticated using (true);
create policy training_units_admin on public.training_units for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.training_units to authenticated, service_role;

-- Bucket auch für Bilder, GIFs und Videos öffnen; Grenze 50 MB je Datei
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array[
      'application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'
    ]
where id = 'dokumente';
