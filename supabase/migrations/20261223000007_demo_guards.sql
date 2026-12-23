-- The demo restaurants are open to anyone with the public demo password, so the
-- parts that could lock other visitors out or publish someone's picture stay off there.

create or replace function public.is_demo_restaurant(rid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.restaurants where id = rid and is_demo)
$$;
revoke execute on function public.is_demo_restaurant(text) from public, anon;
grant execute on function public.is_demo_restaurant(text) to authenticated;

create or replace function public.create_staff_invite(p_restaurant text, p_role text, p_label text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text;
begin
  if not public.is_manager(p_restaurant) then raise exception 'not allowed'; end if;
  if public.is_demo_restaurant(p_restaurant) then raise exception 'demo'; end if;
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

create or replace function public.remove_staff(p_restaurant text, p_user uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_role text;
  v_anonymous boolean;
begin
  if not public.is_manager(p_restaurant) then return 'not-allowed'; end if;
  if public.is_demo_restaurant(p_restaurant) then return 'demo'; end if;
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

drop policy "menu photos: managers upload" on storage.objects;
create policy "menu photos: managers upload" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'menu-photos'
    and public.is_manager((storage.foldername(name))[1])
    and not public.is_demo_restaurant((storage.foldername(name))[1])
  );

-- And no item there may point at a photo.
create or replace function public.items_no_demo_photo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.photo is not null and public.is_demo_restaurant(new.restaurant_id) then new.photo := null; end if;
  return new;
end;
$$;
revoke execute on function public.items_no_demo_photo() from public, anon, authenticated;
create trigger items_no_demo_photo before insert or update of photo on public.items
  for each row execute function public.items_no_demo_photo();
