begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  1048576,
  array['image/png', 'image/jpeg', 'image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists site_assets_public_select on storage.objects;
create policy site_assets_public_select
on storage.objects for select
to anon, authenticated
using (bucket_id = 'site-assets');

drop policy if exists site_assets_admin_insert on storage.objects;
create policy site_assets_admin_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'site-assets'
  and (select public.is_admin())
);

drop policy if exists site_assets_admin_update on storage.objects;
create policy site_assets_admin_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'site-assets'
  and (select public.is_admin())
)
with check (
  bucket_id = 'site-assets'
  and (select public.is_admin())
);

drop policy if exists site_assets_admin_delete on storage.objects;
create policy site_assets_admin_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'site-assets'
  and (select public.is_admin())
);

commit;
