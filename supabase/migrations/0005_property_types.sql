begin;

create table if not exists public.property_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint property_types_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint property_types_slug_length check (char_length(slug) between 1 and 90),
  constraint property_types_label_length check (char_length(label) between 1 and 80)
);

insert into public.property_types (slug, label)
values
  ('apartment', 'Apartment'),
  ('commercial', 'Commercial'),
  ('condominium', 'Condominium'),
  ('house', 'House'),
  ('lot', 'Lot'),
  ('townhouse', 'Townhouse')
on conflict (slug) do nothing;

create index if not exists property_types_archived_at_idx
  on public.property_types (archived_at);

create index if not exists properties_property_type_idx
  on public.properties (property_type);

drop trigger if exists property_types_set_updated_at on public.property_types;
create trigger property_types_set_updated_at
before update on public.property_types
for each row execute function public.set_updated_at();

alter table public.property_types enable row level security;

revoke all on table public.property_types from anon, authenticated;
grant select on table public.property_types to anon, authenticated;
grant insert, update on table public.property_types to authenticated;
grant select, insert, update, delete on table public.property_types to service_role;

drop policy if exists property_types_select on public.property_types;
create policy property_types_select
on public.property_types for select
to anon, authenticated
using (true);

drop policy if exists property_types_admin_insert on public.property_types;
create policy property_types_admin_insert
on public.property_types for insert
to authenticated
with check ((select public.is_admin()));

drop policy if exists property_types_admin_update on public.property_types;
create policy property_types_admin_update
on public.property_types for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

alter table public.properties
  drop constraint if exists properties_property_type_check;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'properties_property_type_fkey'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint properties_property_type_fkey
      foreign key (property_type)
      references public.property_types (slug)
      on update restrict
      on delete restrict;
  end if;
end;
$$;

commit;
