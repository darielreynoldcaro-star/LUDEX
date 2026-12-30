-- LUDEX 0.9.11 · almacenamiento de imágenes de ejercicios.
-- Reejecutable: solo reemplaza las políticas con estos nombres y configura el bucket.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ludex-exercise-media','ludex-exercise-media',true,8388608,
        array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "LUDEX exercise media creator upload" on storage.objects;
create policy "LUDEX exercise media creator upload" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'ludex-exercise-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (select 1 from public.profiles p
              where p.id = (select auth.uid()) and p.role in ('creator','admin'))
);

drop policy if exists "LUDEX exercise media owner read" on storage.objects;
create policy "LUDEX exercise media owner read" on storage.objects
for select to authenticated
using (bucket_id = 'ludex-exercise-media'
       and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "LUDEX exercise media owner update" on storage.objects;
create policy "LUDEX exercise media owner update" on storage.objects
for update to authenticated
using (bucket_id = 'ludex-exercise-media'
       and (storage.foldername(name))[1] = (select auth.uid())::text
       and exists (select 1 from public.profiles p
                   where p.id = (select auth.uid()) and p.role in ('creator','admin')))
with check (
  bucket_id = 'ludex-exercise-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (select 1 from public.profiles p
              where p.id = (select auth.uid()) and p.role in ('creator','admin'))
);

drop policy if exists "LUDEX exercise media owner delete" on storage.objects;
create policy "LUDEX exercise media owner delete" on storage.objects
for delete to authenticated
using (
  bucket_id = 'ludex-exercise-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (select 1 from public.profiles p
              where p.id = (select auth.uid()) and p.role in ('creator','admin'))
);
