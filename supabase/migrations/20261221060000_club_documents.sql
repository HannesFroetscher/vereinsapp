-- „Wichtige Dokumente“ unter „Mehr“: Admins laden Dokumente mit Titel hoch (privater Bucket
-- `dokumente`, Pfad wichtig/<id>/<Dateiname>), alle Angemeldeten sehen sie.
create table public.club_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  file_path text check (char_length(file_path) <= 300),
  file_type text check (char_length(file_type) <= 100),
  created_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index club_documents_created on public.club_documents (created_at);
alter table public.club_documents enable row level security;
create policy club_documents_select on public.club_documents for select to authenticated using (true);
create policy club_documents_admin on public.club_documents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.club_documents to authenticated, service_role;

-- Bucket zusätzlich für Word- und Excel-Dateien öffnen
update storage.buckets
set allowed_mime_types = array[
      'application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'video/mp4', 'video/webm',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
where id = 'dokumente';
