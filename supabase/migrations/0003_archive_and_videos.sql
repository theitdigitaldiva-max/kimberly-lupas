begin;

alter table public.properties
  add column if not exists archived_at timestamptz;

alter table public.property_images
  add column if not exists archived_at timestamptz;

create table if not exists public.property_videos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  storage_path text not null unique,
  title text not null default '',
  mime_type text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint property_videos_storage_path_length check (char_length(storage_path) between 1 and 1024),
  constraint property_videos_title_length check (char_length(title) <= 300),
  constraint property_videos_sort_order_nonnegative check (sort_order >= 0)
);

create index if not exists properties_archived_at_idx
  on public.properties (archived_at);

create index if not exists property_images_archived_at_idx
  on public.property_images (archived_at);

create index if not exists property_videos_property_sort_idx
  on public.property_videos (property_id, sort_order);

create index if not exists property_videos_archived_at_idx
  on public.property_videos (archived_at);

drop index if exists public.property_images_one_cover_idx;
create unique index property_images_one_cover_idx
  on public.property_images (property_id)
  where is_cover = true and archived_at is null;

alter table public.property_videos enable row level security;

revoke all on table public.property_videos from anon, authenticated;
grant select on table public.property_videos to anon;
grant select, insert, update on table public.property_videos to authenticated;
grant select, insert, update, delete on table public.property_videos to service_role;

revoke delete on table public.properties, public.property_images from authenticated;
drop policy if exists properties_admin_delete on public.properties;
drop policy if exists property_images_admin_delete on public.property_images;
drop policy if exists property_videos_admin_delete on public.property_videos;

drop policy if exists properties_select_published on public.properties;
create policy properties_select_published
on public.properties for select
to anon, authenticated
using (published = true and archived_at is null);

drop policy if exists property_images_select_published on public.property_images;
create policy property_images_select_published
on public.property_images for select
to anon, authenticated
using (
  archived_at is null
  and exists (
    select 1
    from public.properties
    where properties.id = property_images.property_id
      and properties.published = true
      and properties.archived_at is null
  )
);

drop policy if exists property_videos_select_published on public.property_videos;
create policy property_videos_select_published
on public.property_videos for select
to anon, authenticated
using (
  archived_at is null
  and exists (
    select 1
    from public.properties
    where properties.id = property_videos.property_id
      and properties.published = true
      and properties.archived_at is null
  )
);

drop policy if exists property_videos_admin_select on public.property_videos;
create policy property_videos_admin_select
on public.property_videos for select
to authenticated
using ((select public.is_admin()));

drop policy if exists property_videos_admin_insert on public.property_videos;
create policy property_videos_admin_insert
on public.property_videos for insert
to authenticated
with check ((select public.is_admin()));

drop policy if exists property_videos_admin_update on public.property_videos;
create policy property_videos_admin_update
on public.property_videos for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists inquiries_insert_public on public.inquiries;
create policy inquiries_insert_public
on public.inquiries for insert
to anon, authenticated
with check (
  status = 'new'
  and website = ''
  and (
    property_id is null
    or exists (
      select 1
      from public.properties
      where properties.id = inquiries.property_id
        and properties.published = true
        and properties.archived_at is null
    )
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-videos',
  'property-videos',
  false,
  52428800,
  array['video/mp4', 'video/webm', 'video/quicktime']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists property_images_storage_public_select on storage.objects;
create policy property_images_storage_public_select
on storage.objects for select
to anon, authenticated
using (
  bucket_id = 'property-images'
  and exists (
    select 1
    from public.properties
    where properties.id::text = (storage.foldername(name))[1]
      and properties.published = true
      and properties.archived_at is null
  )
  and exists (
    select 1
    from public.property_images
    where property_images.storage_path = storage.objects.name
      and property_images.archived_at is null
  )
);

drop policy if exists property_videos_storage_public_select on storage.objects;
create policy property_videos_storage_public_select
on storage.objects for select
to anon, authenticated
using (
  bucket_id = 'property-videos'
  and exists (
    select 1
    from public.properties
    where properties.id::text = (storage.foldername(name))[1]
      and properties.published = true
      and properties.archived_at is null
  )
  and exists (
    select 1
    from public.property_videos
    where property_videos.storage_path = storage.objects.name
      and property_videos.archived_at is null
  )
);

drop policy if exists property_videos_storage_admin_select on storage.objects;
create policy property_videos_storage_admin_select
on storage.objects for select
to authenticated
using (
  bucket_id = 'property-videos'
  and (select public.is_admin())
);

drop policy if exists property_videos_storage_admin_insert on storage.objects;
create policy property_videos_storage_admin_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'property-videos'
  and (select public.is_admin())
  and exists (
    select 1
    from public.properties
    where properties.id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists property_videos_storage_admin_update on storage.objects;
create policy property_videos_storage_admin_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'property-videos'
  and (select public.is_admin())
)
with check (
  bucket_id = 'property-videos'
  and (select public.is_admin())
);

drop policy if exists property_videos_storage_admin_delete on storage.objects;
create policy property_videos_storage_admin_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'property-videos'
  and (select public.is_admin())
);

commit;
