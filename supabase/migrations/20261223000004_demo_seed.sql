-- Builds the public demo (OOZE and Habba, three demo accounts, two weeks of
-- order history) from public.sufra_demo_data(). Runs once here, nightly via
-- pg_cron, and on demand from the demo owner's "Reset demo" button.

-- One demo restaurant from its seed JSON. Returns {id, pops: {itemId: weight}}.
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
    insert into public.items (restaurant_id, category_id, name_en, name_ar, desc_en, desc_ar, price, art, tint, tags, sort)
    values (v_id, v_cats ->> (v_row ->> 'cat'), v_row ->> 'en', v_row ->> 'ar', v_row ->> 'descEn', v_row ->> 'descAr',
            (v_row ->> 'price')::int * 100, nullif(v_row -> 'art', 'null'::jsonb), v_row ->> 'tint',
            coalesce(v_row -> 'tags', '[]'::jsonb), v_i)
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

-- Lunch and late-dinner peaks, Cairo style.
create or replace function public.sufra_seed_hour() returns int
language plpgsql volatile set search_path = '' as $$
declare
  w int[] := array[0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 3, 5, 7, 8, 6, 4, 4, 6, 8, 10, 10, 8, 5];
  v_roll double precision := random() * 89;
begin
  for h in 0..23 loop
    v_roll := v_roll - w[h + 1];
    if v_roll <= 0 and w[h + 1] > 0 then return h; end if;
  end loop;
  return 20;
end;
$$;

-- One plausible order: popular items more often, required options picked, some extras.
create or replace function public.sufra_seed_order(
  p_restaurant text, p_created bigint, p_number int, p_status text, p_paid boolean, p_table text, p_pops jsonb, p_guests jsonb
) returns void
language plpgsql volatile set search_path = '' as $$
declare
  r public.restaurants;
  v_total_pop int;
  v_roll double precision;
  v_item public.items;
  v_group public.option_groups;
  v_opt public.options;
  v_unit int;
  v_qty int;
  v_opts jsonb;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal int := 0;
  v_service int;
  v_vat int;
  v_guest jsonb;
  v_order text;
begin
  select * into r from public.restaurants where id = p_restaurant;
  select sum(value::int) into v_total_pop from jsonb_each_text(p_pops);

  for k in 1..(1 + floor(random() * 4)::int) loop
    v_roll := random() * v_total_pop;
    select i.* into v_item
      from (select key, sum(value::int) over (order by key) as upto from jsonb_each_text(p_pops)) w
      join public.items i on i.id = w.key
      where w.upto >= v_roll order by w.upto limit 1;

    v_unit := v_item.price;
    v_opts := '[]'::jsonb;
    for v_group in
      select g.* from public.item_option_groups l join public.option_groups g on g.id = l.group_id
      where l.item_id = v_item.id order by l.sort
    loop
      continue when v_group.min_choices = 0 and random() >= 0.3;
      if v_group.min_choices > 0 and random() < 0.6 then
        select * into v_opt from public.options where group_id = v_group.id order by sort limit 1;
      else
        select * into v_opt from public.options where group_id = v_group.id order by random() limit 1;
      end if;
      v_unit := v_unit + v_opt.price;
      v_opts := v_opts || jsonb_build_object('groupEn', v_group.name_en, 'groupAr', v_group.name_ar,
                                             'nameEn', v_opt.name_en, 'nameAr', v_opt.name_ar, 'price', v_opt.price);
    end loop;

    v_qty := case when random() < 0.8 then 1 else 2 end;
    v_subtotal := v_subtotal + v_unit * v_qty;
    v_lines := v_lines || jsonb_build_object('itemId', v_item.id, 'nameEn', v_item.name_en, 'nameAr', v_item.name_ar,
                                             'unit', v_unit, 'qty', v_qty, 'options', v_opts);
  end loop;

  v_service := round(v_subtotal * r.service_pct / 100.0);
  v_vat := round((v_subtotal + v_service) * r.vat_pct / 100.0);
  if random() < 0.45 then v_guest := p_guests -> floor(random() * jsonb_array_length(p_guests))::int; end if;

  insert into public.orders (restaurant_id, table_id, number, status, guest_name, guest_phone,
                             subtotal, service, vat, total, paid, created_at, updated_at)
  values (r.id, p_table, p_number, p_status, v_guest ->> 0, v_guest ->> 1,
          v_subtotal, v_service, v_vat, v_subtotal + v_service + v_vat, p_paid, p_created, p_created)
  returning id into v_order;

  insert into public.order_items (order_id, item_id, name_en, name_ar, unit_price, qty, options, line_total)
    select v_order, l.value ->> 'itemId', l.value ->> 'nameEn', l.value ->> 'nameAr', (l.value ->> 'unit')::int,
           (l.value ->> 'qty')::int, l.value -> 'options', (l.value ->> 'unit')::int * (l.value ->> 'qty')::int
    from jsonb_array_elements(v_lines) with ordinality l order by l.ordinality;

  insert into public.order_events (order_id, status, at) values (v_order, 'received', p_created);
  if p_status <> 'received' then
    insert into public.order_events (order_id, status, at) values (v_order, 'preparing', p_created + 120000);
  end if;
  if p_status in ('ready', 'served') then
    insert into public.order_events (order_id, status, at) values (v_order, 'ready', p_created + ((8 + random() * 10) * 60000)::bigint);
  end if;
  if p_status = 'served' then
    insert into public.order_events (order_id, status, at) values (v_order, 'served', p_created + ((14 + random() * 10) * 60000)::bigint);
  end if;
end;
$$;

-- Two weeks of history, today so far, a few tickets still in the kitchen, and two open requests.
create or replace function public.sufra_seed_history(
  p_restaurant text, p_seed double precision, p_daily_base int, p_pops jsonb, p_guests jsonb
) returns void
language plpgsql volatile set search_path = '' as $$
declare
  r public.restaurants;
  v_now bigint := public.now_ms();
  v_tables text[];
  v_rest text[];
  v_local_today date;
  v_day date;
  v_day_start bigint;
  v_today_start bigint;
  v_hours double precision;
  v_count int;
  v_times bigint[];
  v_t bigint;
  v_n int;
  v_live jsonb := '[[19, "ready"], [11, "preparing"], [6, "preparing"], [2, "received"]]';
begin
  perform setseed(p_seed);
  select * into r from public.restaurants where id = p_restaurant;
  select array_agg(id order by sort) into v_tables from public.dining_tables where restaurant_id = r.id;
  v_local_today := (to_timestamp(v_now / 1000.0) at time zone r.timezone)::date;

  for days_ago in reverse 14..1 loop
    v_day := v_local_today - days_ago;
    v_day_start := (extract(epoch from (v_day::timestamp at time zone r.timezone)) * 1000)::bigint;
    -- Thursday and Friday nights are busier.
    v_count := round(p_daily_base * (case when extract(dow from v_day) in (4, 5) then 1.4 else 1 end) * (0.8 + random() * 0.4));
    select array_agg(x order by x) into v_times from (
      select v_day_start + public.sufra_seed_hour() * 3600000::bigint + floor(random() * 3600000)::bigint as x
      from generate_series(1, v_count)
    ) s;
    v_n := 0;
    foreach v_t in array coalesce(v_times, '{}') loop
      v_n := v_n + 1;
      perform public.sufra_seed_order(r.id, v_t, v_n, case when random() < 0.02 then 'cancelled' else 'served' end, true,
                                      v_tables[1 + floor(random() * cardinality(v_tables))::int], p_pops, p_guests);
    end loop;
  end loop;

  -- Today: finished orders up to an hour ago...
  v_today_start := public.sufra_day_start(r.timezone, v_now);
  v_hours := greatest(0, (v_now - v_today_start) / 3600000.0 - 1);
  v_count := round(p_daily_base * v_hours / 24);
  select array_agg(x order by x) into v_times from (
    select v_today_start + floor(random() * v_hours * 3600000)::bigint as x from generate_series(1, v_count)
  ) s;
  v_n := 0;
  foreach v_t in array coalesce(v_times, '{}') loop
    v_n := v_n + 1;
    perform public.sufra_seed_order(r.id, v_t, v_n, 'served', true, v_tables[1 + floor(random() * cardinality(v_tables))::int], p_pops, p_guests);
  end loop;

  -- ...a table that has eaten and wants the bill, and tickets still on the pass.
  perform public.sufra_seed_order(r.id, v_now - 48 * 60000, v_n + 1, 'served', false, v_tables[1], p_pops, p_guests);
  v_rest := v_tables[3:];
  for i in 0..3 loop
    perform public.sufra_seed_order(r.id, v_now - (v_live -> i ->> 0)::int * 60000, v_n + i + 2, v_live -> i ->> 1, false,
                                    v_rest[1 + i % cardinality(v_rest)], p_pops, p_guests);
  end loop;
  insert into public.service_requests (restaurant_id, table_id, kind, created_at)
  values (r.id, v_tables[1], 'bill', v_now - 180000), (r.id, v_tables[2], 'waiter', v_now - 60000);
end;
$$;

-- Rebuilds every demo restaurant and puts the demo accounts back as shipped
-- (visitors share them, so anyone could have changed a name or password).
create or replace function public.sufra_seed_demo() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_data jsonb := public.sufra_demo_data();
  v_user jsonb;
  v_user_id uuid;
  v_restaurant jsonb;
  v_built jsonb;
  v_ids jsonb := '{}'::jsonb;
begin
  perform set_config('sufra.seeding', 'on', true);
  delete from public.restaurants where is_demo;

  for v_user in select value from jsonb_array_elements(v_data -> 'users') loop
    select id into v_user_id from auth.users where email = v_user ->> 'email';
    if v_user_id is null then
      v_user_id := gen_random_uuid();
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                              raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                              confirmation_token, recovery_token, email_change_token_new, email_change)
      values ('00000000-0000-0000-0000-000000000000', v_user_id, 'authenticated', 'authenticated', v_user ->> 'email',
              extensions.crypt(v_data ->> 'password', extensions.gen_salt('bf')), now(),
              '{"provider": "email", "providers": ["email"]}'::jsonb, jsonb_build_object('name', v_user ->> 'name'), now(), now(),
              '', '', '', '');
      insert into auth.identities (user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (v_user_id, v_user_id::text,
              jsonb_build_object('sub', v_user_id::text, 'email', v_user ->> 'email', 'email_verified', true),
              'email', now(), now(), now());
    else
      update auth.users
        set encrypted_password = extensions.crypt(v_data ->> 'password', extensions.gen_salt('bf')),
            raw_user_meta_data = jsonb_build_object('name', v_user ->> 'name'),
            banned_until = null, updated_at = now()
        where id = v_user_id;
    end if;
    update public.profiles set name = v_user ->> 'name' where id = v_user_id;
  end loop;

  for v_restaurant in select value from jsonb_array_elements(v_data -> 'restaurants') loop
    v_built := public.sufra_seed_restaurant(v_restaurant);
    v_ids := v_ids || jsonb_build_object(v_restaurant ->> 'slug', v_built ->> 'id');
    perform public.sufra_seed_history(v_built ->> 'id', (v_restaurant ->> 'seed')::double precision,
                                      (v_restaurant ->> 'dailyBase')::int, v_built -> 'pops', v_data -> 'guests');
  end loop;

  insert into public.memberships (user_id, restaurant_id, role)
    select u.id, v_ids ->> s.slug, x.value ->> 'role'
    from jsonb_array_elements(v_data -> 'users') x
    join auth.users u on u.email = x.value ->> 'email'
    cross join lateral jsonb_array_elements_text(x.value -> 'restaurants') as s(slug);

  perform set_config('sufra.seeding', 'off', true);
end;
$$;

-- The demo owner's "Reset demo" button. At most once a minute, so it can't be used to load the database.
create or replace function public.reset_demo(p_restaurant text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_manager(p_restaurant)
    or not exists (select 1 from public.restaurants where id = p_restaurant and is_demo) then
    return false;
  end if;
  if exists (select 1 from public.restaurants where is_demo and created_at > public.now_ms() - 60000) then
    return true;
  end if;
  perform public.sufra_seed_demo();
  return true;
end;
$$;

revoke execute on function public.sufra_seed_restaurant(jsonb) from public, anon, authenticated;
revoke execute on function public.sufra_seed_hour() from public, anon, authenticated;
revoke execute on function public.sufra_seed_order(text, bigint, int, text, boolean, text, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.sufra_seed_history(text, double precision, int, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.sufra_seed_demo() from public, anon, authenticated;
revoke execute on function public.reset_demo(text) from public, anon;
grant execute on function public.reset_demo(text) to authenticated;

-- Fresh demo every night (02:00 UTC, 04:00 or 05:00 in Cairo).
create extension if not exists pg_cron;
select cron.schedule('sufra-demo-reset', '0 2 * * *', $cron$select public.sufra_seed_demo()$cron$);

select public.sufra_seed_demo();
