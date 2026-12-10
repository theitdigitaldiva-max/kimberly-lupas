begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hero-media',
  'hero-media',
  true,
  52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists hero_media_public_select on storage.objects;
create policy hero_media_public_select
on storage.objects for select
to anon, authenticated
using (bucket_id = 'hero-media');

drop policy if exists hero_media_admin_insert on storage.objects;
create policy hero_media_admin_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'hero-media'
  and (select public.is_admin())
);

drop policy if exists hero_media_admin_update on storage.objects;
create policy hero_media_admin_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'hero-media'
  and (select public.is_admin())
)
with check (
  bucket_id = 'hero-media'
  and (select public.is_admin())
);

drop policy if exists hero_media_admin_delete on storage.objects;
create policy hero_media_admin_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'hero-media'
  and (select public.is_admin())
);

commit;
