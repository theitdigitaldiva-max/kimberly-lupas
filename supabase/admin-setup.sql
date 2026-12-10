begin;

do $$
declare
  auth_user_count integer;
  admin_user_id uuid;
  admin_email text;
begin
  select count(*) into auth_user_count from auth.users;

  if auth_user_count <> 1 then
    raise exception 'Expected exactly one Auth user before super-admin bootstrap.';
  end if;

  select id, email into admin_user_id, admin_email
  from auth.users;

  insert into public.admin_users (user_id, email, role)
  values (admin_user_id, admin_email, 'super_admin')
  on conflict (user_id) do update
  set email = excluded.email,
      role = 'super_admin';
end;
$$;

commit;
