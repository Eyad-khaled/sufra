-- Staff invites and menu photos.
--
-- Staff join by link: the owner creates a single-use invite, the kitchen tablet or
-- waiter's phone opens it and signs in anonymously (no email needed), then
-- accept_staff_invite turns that sign-in into a membership. Removing the
-- membership locks the device out at once, because every policy checks it.

alter table public.memberships add column joined_at bigint not null default public.now_ms();

create table public.staff_invites (
  code          text primary key default public.sufra_id(16),
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  role          text not null check (role in ('manager', 'kitchen', 'waiter')),
  label         text not null default '',
  created_by    uuid references auth.users (id) on delete set null,
  created_at    bigint not null default public.now_ms(),
  expires_at    bigint not null
);
create index staff_invites_restaurant on public.staff_invites (restaurant_id);
create index staff_invites_created_by on public.staff_invites (created_by);

alter table public.staff_invites enable row level security;
create policy "invites: managers read" on public.staff_invites for select to authenticated using (public.is_manager(restaurant_id));
-- Written only through the functions below.

create or replace function public.is_anonymous() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
$$;

create or replace function public.create_staff_invite(p_restaurant text, p_role text, p_label text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text;
begin
  if not public.is_manager(p_restaurant) then raise exception 'not allowed'; end if;
  if p_role not in ('manager', 'kitchen', 'waiter') then raise exception 'bad role'; end if;
  -- Only the owner hands out manager access.
  if p_role = 'manager' and not public.has_role(p_restaurant, array['owner']) then raise exception 'not allowed'; end if;

  delete from public.staff_invites where restaurant_id = p_restaurant and expires_at < public.now_ms();
  if (select count(*) from public.staff_invites where restaurant_id = p_restaurant) >= 20 then
    raise exception 'too many invites';
  end if;

  insert into public.staff_invites (restaurant_id, role, label, created_by, expires_at)
  values (p_restaurant, p_role, left(coalesce(trim(p_label), ''), 40), auth.uid(), public.now_ms() + 7 * 86400000)
  returning code into v_code;
  return v_code;
end;
$$;

create or replace function public.revoke_staff_invite(p_code text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_rid text;
begin
  select restaurant_id into v_rid from public.staff_invites where code = p_code;
  if v_rid is null or not public.is_manager(v_rid) then return false; end if;
  delete from public.staff_invites where code = p_code;
  return true;
end;
$$;

-- What the join page shows before anyone signs in: which restaurant, which role.
create or replace function public.staff_invite_info(p_code text)
returns table (restaurant_id text, name_en text, name_ar text, role text, label text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.name_en, r.name_ar, i.role, i.label
  from public.staff_invites i join public.restaurants r on r.id = i.restaurant_id
  where i.code = p_code and i.expires_at > public.now_ms()
$$;

create or replace function public.accept_staff_invite(p_code text)
returns table (restaurant_id text, role text)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_invite public.staff_invites;
begin
  if v_user is null then raise exception 'not signed in'; end if;
  select * into v_invite from public.staff_invites i where i.code = p_code for update;
  if v_invite.code is null or v_invite.expires_at <= public.now_ms() then raise exception 'invalid invite'; end if;
  if exists (select 1 from public.memberships m where m.user_id = v_user and m.restaurant_id = v_invite.restaurant_id) then
    raise exception 'already member';
  end if;

  insert into public.memberships (user_id, restaurant_id, role) values (v_user, v_invite.restaurant_id, v_invite.role);
  delete from public.staff_invites where code = p_code;
  return query select v_invite.restaurant_id, v_invite.role;
end;
$$;

create or replace function public.staff_members(p_restaurant text)
returns table (user_id uuid, role text, name text, email text, anonymous boolean, joined_at bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_manager(p_restaurant) then raise exception 'not allowed'; end if;
  return query
    select m.user_id, m.role, p.name, p.email, coalesce(u.is_anonymous, false), m.joined_at
    from public.memberships m
    join public.profiles p on p.id = m.user_id
    join auth.users u on u.id = m.user_id
    where m.restaurant_id = p_restaurant
    order by array_position(array['owner', 'manager', 'kitchen', 'waiter'], m.role), m.joined_at;
end;
$$;

-- Returns ok | not-found | owner | self | not-allowed.
create or replace function public.remove_staff(p_restaurant text, p_user uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_role text;
  v_anonymous boolean;
begin
  if not public.is_manager(p_restaurant) then return 'not-allowed'; end if;
  if p_user = auth.uid() then return 'self'; end if;
  select m.role into v_role from public.memberships m where m.user_id = p_user and m.restaurant_id = p_restaurant;
  if v_role is null then return 'not-found'; end if;
  if v_role = 'owner' then return 'owner'; end if;
  if v_role = 'manager' and not public.has_role(p_restaurant, array['owner']) then return 'not-allowed'; end if;

  delete from public.memberships where user_id = p_user and restaurant_id = p_restaurant;
  -- A device that joined by link has nothing else: delete it so its sessions end too.
  select coalesce(u.is_anonymous, false) into v_anonymous from auth.users u where u.id = p_user;
  if v_anonymous and not exists (select 1 from public.memberships where user_id = p_user) then
    delete from auth.users where id = p_user;
  end if;
  return 'ok';
end;
$$;

/* --------------------------------- Photos -------------------------------- */

-- Path inside the menu-photos bucket: "<restaurant_id>/<random>.webp".
alter table public.items add column photo text check (photo is null or photo ~ '^[a-z0-9]+/[a-z0-9]+\.webp$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-photos', 'menu-photos', true, 1048576, array['image/webp'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/webp'];

create policy "menu photos: managers upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-photos' and public.is_manager((storage.foldername(name))[1]));
create policy "menu photos: managers delete" on storage.objects for delete to authenticated
  using (bucket_id = 'menu-photos' and public.is_manager((storage.foldername(name))[1]));

/* -------------------- Devices can't open restaurants -------------------- */

create or replace function public.create_restaurant(
  p_slug text, p_name_en text, p_name_ar text, p_theme jsonb, p_tables int, p_menu jsonb
) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_id text;
  v_slug text := coalesce(nullif(left(p_slug, 32), ''), 'restaurant');
  v_category jsonb;
  v_category_id text;
  v_item jsonb;
  v_index int := 0;
  v_item_index int;
begin
  if v_user is null then raise exception 'not signed in'; end if;
  if public.is_anonymous() then raise exception 'not allowed'; end if;
  if (select count(*) from public.memberships where user_id = v_user and role = 'owner') >= 5 then
    raise exception 'restaurant limit reached';
  end if;
  if exists (select 1 from public.restaurants where slug = v_slug) then v_slug := v_slug || '-' || public.sufra_id(4); end if;

  insert into public.restaurants (slug, name_en, name_ar, theme)
  values (v_slug, left(p_name_en, 60), left(coalesce(nullif(p_name_ar, ''), p_name_en), 60), p_theme)
  returning id into v_id;
  insert into public.memberships (user_id, restaurant_id, role) values (v_user, v_id, 'owner');
  insert into public.dining_tables (restaurant_id, label, sort)
    select v_id, n::text, n - 1 from generate_series(1, greatest(1, least(coalesce(p_tables, 8), 60))) n;

  for v_category in select value from jsonb_array_elements(coalesce(p_menu, '[]'::jsonb)) loop
    insert into public.categories (restaurant_id, name_en, name_ar, sort)
    values (v_id, v_category ->> 'en', v_category ->> 'ar', v_index) returning id into v_category_id;
    v_index := v_index + 1;
    v_item_index := 0;
    for v_item in select value from jsonb_array_elements(coalesce(v_category -> 'items', '[]'::jsonb)) loop
      insert into public.items (restaurant_id, category_id, name_en, name_ar, desc_en, desc_ar, price, sort)
      values (v_id, v_category_id, v_item ->> 'en', v_item ->> 'ar', v_item ->> 'descEn', v_item ->> 'descAr',
              greatest(0, (v_item ->> 'price')::int), v_item_index);
      v_item_index := v_item_index + 1;
    end loop;
  end loop;
  return v_id;
end;
$$;

revoke execute on function public.is_anonymous() from public, anon;
revoke execute on function public.create_staff_invite(text, text, text) from public, anon;
revoke execute on function public.revoke_staff_invite(text) from public, anon;
revoke execute on function public.accept_staff_invite(text) from public, anon;
revoke execute on function public.staff_members(text) from public, anon;
revoke execute on function public.remove_staff(text, uuid) from public, anon;
revoke execute on function public.staff_invite_info(text) from public;
grant execute on function public.is_anonymous() to authenticated;
grant execute on function public.create_staff_invite(text, text, text) to authenticated;
grant execute on function public.revoke_staff_invite(text) to authenticated;
grant execute on function public.accept_staff_invite(text) to authenticated;
grant execute on function public.staff_members(text) to authenticated;
grant execute on function public.remove_staff(text, uuid) to authenticated;
grant execute on function public.staff_invite_info(text) to anon, authenticated;
