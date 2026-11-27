begin;

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_users_email_length check (char_length(btrim(email)) between 3 and 320),
  constraint admin_users_role_check check (role in ('super_admin', 'admin'))
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  location text not null,
  address text not null,
  property_type text not null,
  status text not null,
  price numeric(14,2) not null,
  currency text not null default 'PHP',
  bedrooms integer,
  bathrooms numeric(3,1),
  floor_area numeric(10,2),
  lot_area numeric(10,2),
  amenities text[] not null default '{}'::text[],
  featured boolean not null default false,
  published boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint properties_slug_length check (char_length(slug) between 1 and 160),
  constraint properties_title_length check (char_length(btrim(title)) between 1 and 200),
  constraint properties_description_length check (char_length(btrim(description)) between 1 and 10000),
  constraint properties_location_length check (char_length(btrim(location)) between 1 and 200),
  constraint properties_address_length check (char_length(btrim(address)) between 1 and 500),
  constraint properties_property_type_check check (
    property_type in ('house', 'condominium', 'apartment', 'townhouse', 'lot', 'commercial')
  ),
  constraint properties_status_check check (
    status in ('for-sale', 'for-rent', 'pending', 'sold')
  ),
  constraint properties_price_positive check (price > 0),
  constraint properties_currency_length check (char_length(currency) between 1 and 8),
  constraint properties_bedrooms_nonnegative check (bedrooms >= 0),
  constraint properties_bathrooms_nonnegative check (bathrooms >= 0),
  constraint properties_floor_area_nonnegative check (floor_area >= 0),
  constraint properties_lot_area_nonnegative check (lot_area >= 0)
);

create table public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  storage_path text not null unique,
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now(),
  constraint property_images_storage_path_length check (char_length(storage_path) between 1 and 1024),
  constraint property_images_alt_text_length check (char_length(alt_text) <= 300),
  constraint property_images_sort_order_nonnegative check (sort_order >= 0)
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  name text not null,
  email text not null,
  phone text not null,
  message text not null,
  status text not null default 'new',
  website text not null default '',
  created_at timestamptz not null default now(),
  constraint inquiries_name_length check (char_length(btrim(name)) between 1 and 120),
  constraint inquiries_email_length check (char_length(btrim(email)) between 1 and 320),
  constraint inquiries_phone_length check (char_length(phone) <= 40),
  constraint inquiries_message_length check (char_length(btrim(message)) between 1 and 5000),
  constraint inquiries_status_check check (status in ('new', 'contacted', 'closed')),
  constraint inquiries_website_honeypot check (website = '')
);

create table public.site_settings (
  id boolean primary key default true,
  content jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint site_settings_singleton check (id),
  constraint site_settings_content_object check (jsonb_typeof(content) = 'object')
);

insert into public.site_settings (id, content)
values (true, '{}'::jsonb)
on conflict (id) do nothing;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;

create trigger properties_set_updated_at
before update on public.properties
for each row execute function public.set_updated_at();

create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

create trigger admin_users_set_updated_at
before update on public.admin_users
for each row execute function public.set_updated_at();

create or replace function public.protect_super_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'super_admin' then
      raise exception 'Super administrators cannot be deleted.';
    end if;
    return old;
  end if;

  if old.role = 'super_admin' and (new.role <> 'super_admin' or new.user_id <> old.user_id) then
    raise exception 'Super administrators cannot be demoted or reassigned.';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_super_admin() from public;

create trigger admin_users_protect_super_admin
before update or delete on public.admin_users
for each row execute function public.protect_super_admin();

-- SECURITY DEFINER is safe here because these functions only expose booleans.
-- The empty search_path and schema-qualified relations prevent search-path hijacking.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and role = 'super_admin'
  );
$$;

revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to authenticated;

-- The unique slug constraint already provides the slug lookup index.
create index properties_published_created_at_idx
  on public.properties (published, created_at desc);

create index properties_published_featured_idx
  on public.properties (featured desc, created_at desc)
  where published = true;

create index property_images_property_sort_idx
  on public.property_images (property_id, sort_order);

create unique index property_images_one_cover_idx
  on public.property_images (property_id)
  where is_cover = true;

create index inquiries_status_created_at_idx
  on public.inquiries (status, created_at desc);

alter table public.admin_users enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.inquiries enable row level security;
alter table public.site_settings enable row level security;
alter table storage.objects enable row level security;

-- Remove broad default table privileges and grant only the operations each role needs.
-- RLS policies below remain the authoritative row-level authorization layer.
revoke all on table public.admin_users from anon, authenticated;
grant select on table public.admin_users to authenticated;

revoke all on table public.properties from anon, authenticated;
grant select on table public.properties to anon, authenticated;
grant insert, update, delete on table public.properties to authenticated;

revoke all on table public.property_images from anon, authenticated;
grant select on table public.property_images to anon, authenticated;
grant insert, update, delete on table public.property_images to authenticated;

revoke all on table public.inquiries from anon, authenticated;
grant insert on table public.inquiries to anon, authenticated;
grant select, update, delete on table public.inquiries to authenticated;

revoke all on table public.site_settings from anon, authenticated;
grant select on table public.site_settings to anon, authenticated;
grant insert, update, delete on table public.site_settings to authenticated;

-- Administrators can read their own grant; super administrators can read all grants.
-- Account creation and deletion use the server-only Supabase secret key.
create policy admin_users_select_own
on public.admin_users for select
to authenticated
using (user_id = (select auth.uid()));

create policy admin_users_select_super
on public.admin_users for select
to authenticated
using ((select public.is_super_admin()));

create policy properties_select_published
on public.properties for select
to anon, authenticated
using (published = true);

create policy properties_admin_select
on public.properties for select
to authenticated
using ((select public.is_admin()));

create policy properties_admin_insert
on public.properties for insert
to authenticated
with check ((select public.is_admin()));

create policy properties_admin_update
on public.properties for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy properties_admin_delete
on public.properties for delete
to authenticated
using ((select public.is_admin()));

create policy property_images_select_published
on public.property_images for select
to anon, authenticated
using (
  exists (
    select 1
    from public.properties
    where properties.id = property_images.property_id
      and properties.published = true
  )
);

create policy property_images_admin_select
on public.property_images for select
to authenticated
using ((select public.is_admin()));

create policy property_images_admin_insert
on public.property_images for insert
to authenticated
with check ((select public.is_admin()));

create policy property_images_admin_update
on public.property_images for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy property_images_admin_delete
on public.property_images for delete
to authenticated
using ((select public.is_admin()));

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
    )
  )
);

create policy inquiries_admin_select
on public.inquiries for select
to authenticated
using ((select public.is_admin()));

create policy inquiries_admin_update
on public.inquiries for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy inquiries_admin_delete
on public.inquiries for delete
to authenticated
using ((select public.is_admin()));

create policy site_settings_select_public
on public.site_settings for select
to anon, authenticated
using (true);

create policy site_settings_admin_insert
on public.site_settings for insert
to authenticated
with check ((select public.is_admin()));

create policy site_settings_admin_update
on public.site_settings for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy site_settings_admin_delete
on public.site_settings for delete
to authenticated
using ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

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
  )
);

create policy property_images_storage_admin_select
on storage.objects for select
to authenticated
using (
  bucket_id = 'property-images'
  and (select public.is_admin())
);

create policy property_images_storage_admin_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'property-images'
  and (select public.is_admin())
  and exists (
    select 1
    from public.properties
    where properties.id::text = (storage.foldername(name))[1]
  )
);

create policy property_images_storage_admin_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'property-images'
  and (select public.is_admin())
)
with check (
  bucket_id = 'property-images'
  and (select public.is_admin())
);

create policy property_images_storage_admin_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'property-images'
  and (select public.is_admin())
);

commit;
