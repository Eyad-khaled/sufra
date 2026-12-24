-- 1. New restaurants wait for the platform owner's approval before guests can order.
-- 2. A guest's "My orders" only lists the current visit: nothing paid, nothing older than 12 hours.
-- 3. Demo dishes get real photos, shipped with the app under /demo/ (not in Storage).

-- 1 ---------------------------------------------------------------------------
alter table public.restaurants add column approved_at bigint;
update public.restaurants set approved_at = public.now_ms();

-- Who may approve restaurants. Rows are added by hand (SQL editor), never through the API.
create table public.platform_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at bigint not null default public.now_ms()
);
alter table public.platform_admins enable row level security;
-- No policies: the table is only read inside security-definer functions.

create or replace function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_admins where user_id = auth.uid())
$$;

create or replace function public.restaurant_is_live(rid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.restaurants where id = rid and (is_demo or approved_at is not null))
$$;

-- Ordering and calling staff are refused until the restaurant is approved. The
-- menu itself stays visible, so the owner can preview it before going live.
create or replace function public.orders_need_live_restaurant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.restaurant_is_live(new.restaurant_id) then
    raise exception 'not-live' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger orders_need_live_restaurant before insert on public.orders
  for each row execute function public.orders_need_live_restaurant();
create trigger requests_need_live_restaurant before insert on public.service_requests
  for each row execute function public.orders_need_live_restaurant();

create or replace function public.admin_restaurants() returns table (
  id text, slug text, name_en text, name_ar text, created_at bigint, approved_at bigint,
  owner_name text, owner_email text, tables int, items int, orders int
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'not allowed'; end if;
  return query
    select r.id, r.slug, r.name_en, r.name_ar, r.created_at, r.approved_at,
           coalesce(u.raw_user_meta_data ->> 'name', '')::text, u.email::text,
           (select count(*)::int from public.dining_tables t where t.restaurant_id = r.id),
           (select count(*)::int from public.items i where i.restaurant_id = r.id),
           (select count(*)::int from public.orders o where o.restaurant_id = r.id)
    from public.restaurants r
    left join public.memberships m on m.restaurant_id = r.id and m.role = 'owner'
    left join auth.users u on u.id = m.user_id
    where not r.is_demo
    order by r.approved_at is not null, r.created_at desc;
end;
$$;

create or replace function public.set_restaurant_approved(p_restaurant text, p_approved boolean) returns text
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then return 'not-allowed'; end if;
  update public.restaurants
     set approved_at = case when p_approved then coalesce(approved_at, public.now_ms()) else null end
   where id = p_restaurant and not is_demo;
  return case when found then 'ok' else 'not-found' end;
end;
$$;

-- Only a platform admin may change approval. Owners editing their settings (or
-- calling the API directly) can't approve themselves; SQL run by hand can.
create or replace function public.restaurants_guard_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_platform_admin() then
    new.approved_at := case when tg_op = 'UPDATE' then old.approved_at else null end;
  end if;
  return new;
end;
$$;
create trigger restaurants_guard_approval before insert or update of approved_at on public.restaurants
  for each row execute function public.restaurants_guard_approval();

-- 2 ---------------------------------------------------------------------------
create or replace function public.guest_snapshot(p_token text, p_session text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  t public.dining_tables;
  s public.guest_sessions;
begin
  select * into t from public.dining_tables where token = left(p_token, 64);
  if not found then return null; end if;
  select * into s from public.guest_sessions where id = p_session and table_id = t.id;
  return jsonb_build_object(
    'live', public.restaurant_is_live(t.restaurant_id),
    'session', case when s.id is null then null else jsonb_build_object('id', s.id, 'name', s.name, 'phone', s.phone) end,
    -- Only this visit: once the table is settled, or after 12 hours, orders drop off the guest's list.
    'orders', coalesce(
      (select jsonb_agg(public.sufra_order_json(o) order by o.created_at desc)
       from public.orders o
       where s.id is not null and o.guest_session_id = s.id
         and not o.paid and o.created_at > public.now_ms() - 12 * 3600000),
      '[]'::jsonb
    ),
    'requests', coalesce(
      (select jsonb_agg(distinct r.kind) from public.service_requests r where r.table_id = t.id and r.status = 'open'),
      '[]'::jsonb
    ),
    'soldOut', coalesce(
      (select jsonb_agg(i.id) from public.items i where i.restaurant_id = t.restaurant_id and not i.available),
      '[]'::jsonb
    )
  );
end;
$$;

-- 3 ---------------------------------------------------------------------------
-- Demo items may point at the photos shipped in /public/demo, and nothing else.
create or replace function public.items_no_demo_photo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.photo is not null and public.is_demo_restaurant(new.restaurant_id) and new.photo not like 'demo/%' then
    new.photo := null;
  end if;
  return new;
end;
$$;

create or replace function public.sufra_seed_restaurant(p jsonb) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  v_id text;
  v_row jsonb;
  v_i bigint;
  v_new text;
  v_cats jsonb := '{}'::jsonb;
  v_groups jsonb := '{}'::jsonb;
  v_pops jsonb := '{}'::jsonb;
begin
  insert into public.restaurants (slug, name_en, name_ar, tagline_en, tagline_ar, theme, default_locale, is_demo)
  values (p ->> 'slug', p ->> 'nameEn', p ->> 'nameAr', p ->> 'taglineEn', p ->> 'taglineAr', p -> 'theme', p ->> 'defaultLocale', true)
  returning id into v_id;

  for v_row, v_i in select value, ordinality - 1 from jsonb_array_elements(p -> 'categories') with ordinality loop
    insert into public.categories (restaurant_id, name_en, name_ar, sort)
    values (v_id, v_row ->> 'en', v_row ->> 'ar', v_i) returning id into v_new;
    v_cats := v_cats || jsonb_build_object(v_row ->> 'key', v_new);
  end loop;

  for v_row in select value from jsonb_array_elements(p -> 'groups') loop
    insert into public.option_groups (restaurant_id, name_en, name_ar, min_choices, max_choices)
    values (v_id, v_row ->> 'en', v_row ->> 'ar', (v_row ->> 'min')::int, (v_row ->> 'max')::int) returning id into v_new;
    v_groups := v_groups || jsonb_build_object(v_row ->> 'key', v_new);
    insert into public.options (group_id, name_en, name_ar, price, sort)
      select v_new, o.value ->> 0, o.value ->> 1, (o.value ->> 2)::int * 100, o.ordinality - 1
      from jsonb_array_elements(v_row -> 'options') with ordinality o;
  end loop;

  for v_row, v_i in select value, ordinality - 1 from jsonb_array_elements(p -> 'items') with ordinality loop
    insert into public.items (restaurant_id, category_id, name_en, name_ar, desc_en, desc_ar, price, art, tint, tags, sort, photo)
    values (v_id, v_cats ->> (v_row ->> 'cat'), v_row ->> 'en', v_row ->> 'ar', v_row ->> 'descEn', v_row ->> 'descAr',
            (v_row ->> 'price')::int * 100, nullif(v_row -> 'art', 'null'::jsonb), v_row ->> 'tint',
            coalesce(v_row -> 'tags', '[]'::jsonb), v_i, v_row ->> 'photo')
    returning id into v_new;
    insert into public.item_option_groups (item_id, group_id, sort)
      select v_new, v_groups ->> g.value, g.ordinality - 1
      from jsonb_array_elements_text(coalesce(v_row -> 'groups', '[]'::jsonb)) with ordinality g;
    v_pops := v_pops || jsonb_build_object(v_new, coalesce((v_row ->> 'pop')::int, 3));
  end loop;

  insert into public.dining_tables (restaurant_id, label, seats, zone, sort)
    select v_id, t.value ->> 'label', (t.value ->> 'seats')::int, t.value ->> 'zone', t.ordinality - 1
    from jsonb_array_elements(p -> 'tables') with ordinality t;

  return jsonb_build_object('id', v_id, 'pops', v_pops);
end;
$$;

revoke execute on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;
revoke execute on function public.restaurant_is_live(text) from public, anon, authenticated;
revoke execute on function public.orders_need_live_restaurant() from public, anon, authenticated;
revoke execute on function public.restaurants_guard_approval() from public, anon, authenticated;
revoke execute on function public.admin_restaurants() from public, anon;
grant execute on function public.admin_restaurants() to authenticated;
revoke execute on function public.set_restaurant_approved(text, boolean) from public, anon;
grant execute on function public.set_restaurant_approved(text, boolean) to authenticated;
revoke execute on function public.sufra_seed_restaurant(jsonb) from public, anon, authenticated;

select public.sufra_seed_demo();
