-- Dokumente für Trainer (zuerst die Trainingsphilosophie als PDF). Privater Speicher-Bucket:
-- alle angemeldeten Nutzer dürfen lesen, nur Admins hochladen, ersetzen und löschen.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dokumente', 'dokumente', false, 20971520, array['application/pdf'])
on conflict (id) do nothing;

create policy dokumente_select on storage.objects
  for select to authenticated
  using (bucket_id = 'dokumente');

create policy dokumente_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'dokumente' and public.is_admin());

create policy dokumente_update on storage.objects
  for update to authenticated
  using (bucket_id = 'dokumente' and public.is_admin())
  with check (bucket_id = 'dokumente' and public.is_admin());

create policy dokumente_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'dokumente' and public.is_admin());
