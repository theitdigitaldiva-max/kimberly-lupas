begin;

grant select on table public.admin_users to authenticated;
grant select, insert, update, delete on table public.admin_users to service_role;

grant select on table public.properties to anon;
grant select, insert, update, delete on table public.properties to authenticated, service_role;

grant select on table public.property_images to anon;
grant select, insert, update, delete on table public.property_images to authenticated, service_role;

grant insert on table public.inquiries to anon;
grant select, update, delete on table public.inquiries to authenticated;
grant select, insert, update, delete on table public.inquiries to service_role;

grant select on table public.site_settings to anon, authenticated;
grant insert, update, delete on table public.site_settings to authenticated;
grant select, insert, update, delete on table public.site_settings to service_role;

commit;
