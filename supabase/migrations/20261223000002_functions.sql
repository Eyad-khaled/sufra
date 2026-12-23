-- Everything that must not be trusted to the browser lives here: guests reach the
-- database only through these security-definer functions, which check the table
-- token and re-price every order; staff status changes check the caller's role.

/* ------------------------------ Shared shapes ---------------------------- */

-- Same shape PostgREST returns for orders?select=*,dining_tables(label),order_items(*)
create or replace function public.sufra_order_json(o public.orders) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(o) || jsonb_build_object(
    'dining_tables', (select jsonb_build_object('label', t.label) from public.dining_tables t where t.id = o.table_id),
    'order_items', coalesce(
      (select jsonb_agg(to_jsonb(oi) order by oi.seq) from public.order_items oi where oi.order_id = o.id),
      '[]'::jsonb
    )
  )
$$;

-- Local midnight (as epoch ms) of the day containing `at_ms`, in the restaurant's timezone.
create or replace function public.sufra_day_start(tz text, at_ms bigint) returns bigint
language sql stable set search_path = '' as $$
  select (extract(epoch from (date_trunc('day', to_timestamp(at_ms / 1000.0) at time zone tz) at time zone tz)) * 1000)::bigint
$$;

/* --------------------------------- Guests -------------------------------- */

create or replace function public.guest_table(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'label', t.label, 'seats', t.seats, 'zone', t.zone, 'token', t.token, 'restaurantId', t.restaurant_id)
  from public.dining_tables t where t.token = left(p_token, 64)
$$;

-- What a guest's screen shows besides the menu: their own orders, their table's
-- open requests, and what has sold out. `p_session` is the guest's cookie.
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
    'session', case when s.id is null then null else jsonb_build_object('id', s.id, 'name', s.name, 'phone', s.phone) end,
    'orders', coalesce(
      (select jsonb_agg(public.sufra_order_json(o) order by o.created_at desc)
       from public.orders o where s.id is not null and o.guest_session_id = s.id),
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

-- Validates and prices every line from the database (availability, option
-- rules, prices), then writes the order atomically. The browser's totals are
-- never read. Mirrors src/lib/menu/pricing.ts, which the guest UI uses for preview.
create or replace function public.place_order(
  p_token text, p_session text, p_lines jsonb, p_note text, p_name text, p_phone text
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  t public.dining_tables;
  r public.restaurants;
  v_line jsonb;
  v_item public.items;
  v_qty int;
  v_sel jsonb;
  v_key text;
  v_group public.option_groups;
  v_chosen text[];
  v_opt record;
  v_unit int;
  v_snap jsonb;
  v_priced jsonb := '[]'::jsonb;
  v_unavailable text[] := '{}';
  v_subtotal int := 0;
  v_service int;
  v_vat int;
  v_session text;
  v_number int;
  v_order text;
  v_now bigint := public.now_ms();
  v_name text := nullif(left(btrim(coalesce(p_name, '')), 40), '');
  v_phone text := nullif(left(btrim(coalesce(p_phone, '')), 24), '');
begin
  select * into t from public.dining_tables where token = left(coalesce(p_token, ''), 64);
  if not found then return jsonb_build_object('ok', false, 'error', 'bad-table'); end if;
  select * into r from public.restaurants where id = t.restaurant_id;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    return jsonb_build_object('ok', false, 'error', 'empty');
  end if;
  if jsonb_array_length(p_lines) > 30 then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;

  if r.guest_identity = 'required' or v_name is not null or v_phone is not null then
    if v_name is null then return jsonb_build_object('ok', false, 'error', 'name'); end if;
    if v_phone is null or v_phone !~ '^\+?[0-9]{8,15}$' then return jsonb_build_object('ok', false, 'error', 'phone'); end if;
  end if;

  -- A table placing more than 8 orders in 2 minutes is a script, not a party.
  if (select count(*) from public.orders o where o.table_id = t.id and o.created_at > v_now - 120000) >= 8 then
    return jsonb_build_object('ok', false, 'error', 'generic');
  end if;

  for v_line in select value from jsonb_array_elements(p_lines) loop
    if jsonb_typeof(v_line) <> 'object' then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
    select * into v_item from public.items where id = v_line ->> 'itemId' and restaurant_id = r.id;
    if not found then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
    if jsonb_typeof(v_line -> 'qty') is distinct from 'number' then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
    v_qty := trunc((v_line ->> 'qty')::numeric)::int;
    if v_qty < 1 or v_qty > 20 then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
    v_sel := coalesce(v_line -> 'selections', '{}'::jsonb);
    if jsonb_typeof(v_sel) <> 'object' then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;

    if not v_item.available then
      v_unavailable := v_unavailable || v_item.id;
      continue;
    end if;

    for v_key in select jsonb_object_keys(v_sel) loop
      if jsonb_typeof(v_sel -> v_key) <> 'array'
        or not exists (select 1 from public.item_option_groups l where l.item_id = v_item.id and l.group_id = v_key) then
        return jsonb_build_object('ok', false, 'error', 'invalid');
      end if;
    end loop;

    v_unit := v_item.price;
    v_snap := '[]'::jsonb;
    for v_group in
      select g.* from public.item_option_groups l join public.option_groups g on g.id = l.group_id
      where l.item_id = v_item.id order by l.sort
    loop
      select coalesce(array_agg(x), '{}') into v_chosen from jsonb_array_elements_text(coalesce(v_sel -> v_group.id, '[]'::jsonb)) x;
      if cardinality(v_chosen) <> (select count(distinct c) from unnest(v_chosen) c)
        or cardinality(v_chosen) < v_group.min_choices
        or cardinality(v_chosen) > v_group.max_choices then
        return jsonb_build_object('ok', false, 'error', 'invalid');
      end if;
      for v_opt in
        select o.id, o.price, o.name_en, o.name_ar
        from unnest(v_chosen) with ordinality as u(option_id, ord)
        left join public.options o on o.id = u.option_id and o.group_id = v_group.id
        order by u.ord
      loop
        if v_opt.id is null then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
        v_unit := v_unit + v_opt.price;
        v_snap := v_snap || jsonb_build_object(
          'groupEn', v_group.name_en, 'groupAr', v_group.name_ar,
          'nameEn', v_opt.name_en, 'nameAr', v_opt.name_ar, 'price', v_opt.price
        );
      end loop;
    end loop;

    v_priced := v_priced || jsonb_build_object(
      'itemId', v_item.id, 'nameEn', v_item.name_en, 'nameAr', v_item.name_ar,
      'unit', v_unit, 'qty', v_qty, 'options', v_snap,
      'note', left(btrim(coalesce(v_line ->> 'note', '')), 140)
    );
    v_subtotal := v_subtotal + v_unit * v_qty;
  end loop;

  if cardinality(v_unavailable) > 0 then
    return jsonb_build_object('ok', false, 'error', 'unavailable', 'itemIds', to_jsonb(v_unavailable));
  end if;

  -- Egyptian receipts charge VAT on the subtotal plus the service charge.
  v_service := round(v_subtotal * r.service_pct / 100.0);
  v_vat := round((v_subtotal + v_service) * r.vat_pct / 100.0);

  select id into v_session from public.guest_sessions where id = p_session and table_id = t.id;
  if v_session is null then
    insert into public.guest_sessions (restaurant_id, table_id, name, phone, created_at, last_seen)
    values (r.id, t.id, v_name, v_phone, v_now, v_now) returning id into v_session;
  else
    update public.guest_sessions
      set last_seen = v_now, name = coalesce(v_name, name), phone = coalesce(v_phone, phone)
      where id = v_session;
  end if;

  -- Order numbers restart every local day; the lock keeps two guests from getting the same one.
  perform pg_advisory_xact_lock(hashtext('sufra-order-number:' || r.id));
  select coalesce(max(o.number), 0) + 1 into v_number
    from public.orders o where o.restaurant_id = r.id and o.created_at >= public.sufra_day_start(r.timezone, v_now);

  insert into public.orders (restaurant_id, table_id, guest_session_id, number, status, guest_name, guest_phone, note,
                             subtotal, service, vat, total, created_at, updated_at)
  values (r.id, t.id, v_session, v_number, 'received', v_name, v_phone, left(btrim(coalesce(p_note, '')), 280),
          v_subtotal, v_service, v_vat, v_subtotal + v_service + v_vat, v_now, v_now)
  returning id into v_order;

  for v_line in select value from jsonb_array_elements(v_priced) loop
    insert into public.order_items (order_id, item_id, name_en, name_ar, unit_price, qty, options, note, line_total)
    values (v_order, v_line ->> 'itemId', v_line ->> 'nameEn', v_line ->> 'nameAr', (v_line ->> 'unit')::int,
            (v_line ->> 'qty')::int, v_line -> 'options', v_line ->> 'note', (v_line ->> 'unit')::int * (v_line ->> 'qty')::int);
  end loop;
  insert into public.order_events (order_id, status, at) values (v_order, 'received', v_now);

  return jsonb_build_object('ok', true, 'orderId', v_order, 'number', v_number, 'sessionId', v_session);
end;
$$;

-- Call a waiter or ask for the bill. One open request per kind per table.
create or replace function public.request_service(p_token text, p_kind text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  t public.dining_tables;
begin
  if p_kind not in ('waiter', 'bill') then return false; end if;
  select * into t from public.dining_tables where token = left(coalesce(p_token, ''), 64);
  if not found then return false; end if;
  perform pg_advisory_xact_lock(hashtext('sufra-request:' || t.id || p_kind));
  if not exists (select 1 from public.service_requests where table_id = t.id and kind = p_kind and status = 'open') then
    insert into public.service_requests (restaurant_id, table_id, kind) values (t.restaurant_id, t.id, p_kind);
  end if;
  return true;
end;
$$;

-- Tables of the public demo restaurants, for the /demo page.
create or replace function public.demo_tables() returns table (slug text, id text, label text, seats int, zone text, token text)
language sql stable security definer set search_path = '' as $$
  select r.slug, t.id, t.label, t.seats, t.zone, t.token
  from public.dining_tables t join public.restaurants r on r.id = t.restaurant_id
  where r.is_demo order by r.slug, t.sort, t.label
$$;

/* ---------------------------------- Staff -------------------------------- */

create or replace function public.my_role(rid text) returns text
language sql stable security definer set search_path = '' as $$
  select m.role from public.memberships m where m.user_id = (select auth.uid()) and m.restaurant_id = rid
$$;

-- Returns 'ok', 'not-found' or 'forbidden'.
create or replace function public.set_order_status(p_order text, p_status text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  o public.orders;
  v_role text;
  v_now bigint := public.now_ms();
  v_allowed boolean;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then return 'not-found'; end if;
  v_role := public.my_role(o.restaurant_id);
  if v_role is null then return 'not-found'; end if;
  if o.status = p_status then return 'ok'; end if;

  v_allowed := case
    when p_status = 'cancelled' then v_role in ('owner', 'manager', 'kitchen') and o.status <> 'served'
    when o.status || '>' || p_status in ('received>preparing', 'preparing>ready', 'preparing>received', 'ready>preparing')
      then v_role in ('owner', 'manager', 'kitchen')
    when o.status || '>' || p_status = 'ready>served' then v_role in ('owner', 'manager', 'waiter', 'kitchen')
    when o.status || '>' || p_status = 'served>ready' then v_role in ('owner', 'manager', 'waiter')
    else false
  end;
  if not v_allowed then return 'forbidden'; end if;

  update public.orders set status = p_status, updated_at = v_now where id = o.id;
  insert into public.order_events (order_id, status, at, user_id) values (o.id, p_status, v_now, auth.uid());
  return 'ok';
end;
$$;

-- Settles every served, unpaid order on a table and closes its bill request.
create or replace function public.settle_table(p_table text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  t public.dining_tables;
  v_now bigint := public.now_ms();
begin
  select * into t from public.dining_tables where id = p_table;
  if not found or not public.has_role(t.restaurant_id, array['owner', 'manager', 'waiter']) then return 'not-found'; end if;
  update public.orders set paid = true, updated_at = v_now where table_id = t.id and status = 'served' and not paid;
  update public.service_requests set status = 'done', resolved_at = v_now
    where table_id = t.id and kind = 'bill' and status = 'open';
  return 'ok';
end;
$$;

create or replace function public.resolve_request(p_request text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  q public.service_requests;
begin
  select * into q from public.service_requests where id = p_request;
  if not found or not public.has_role(q.restaurant_id, array['owner', 'manager', 'waiter']) then return 'not-found'; end if;
  update public.service_requests set status = 'done', resolved_at = public.now_ms() where id = q.id and status = 'open';
  return 'ok';
end;
$$;

-- "86" an item. Kitchens may do this, but can't edit the rest of the menu.
create or replace function public.set_item_available(p_item text, p_available boolean) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  i public.items;
begin
  select * into i from public.items where id = p_item;
  if not found or not public.has_role(i.restaurant_id, array['owner', 'manager', 'kitchen']) then return 'not-found'; end if;
  update public.items set available = p_available where id = i.id;
  return 'ok';
end;
$$;

-- Creates a restaurant owned by the caller, with numbered tables and starter categories.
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

/* -------------------------------- Analytics ------------------------------ */

create or replace function public.restaurant_analytics(p_restaurant text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.restaurants;
  v_now bigint := public.now_ms();
  v_today bigint;
  v_yesterday bigint;
  v_since bigint;
  v_local_today date;
  v_today_rev bigint;
  v_today_orders int;
  v_yday_rev bigint;
  v_yday_orders int;
begin
  if not public.is_manager(p_restaurant) then return null; end if;
  select * into r from public.restaurants where id = p_restaurant;
  v_today := public.sufra_day_start(r.timezone, v_now);
  v_yesterday := public.sufra_day_start(r.timezone, v_today - 3600000);
  v_local_today := (to_timestamp(v_now / 1000.0) at time zone r.timezone)::date;
  v_since := (extract(epoch from ((v_local_today - 13)::timestamp at time zone r.timezone)) * 1000)::bigint;

  select coalesce(sum(total), 0), count(*) into v_today_rev, v_today_orders
    from public.orders where restaurant_id = r.id and status <> 'cancelled' and created_at >= v_today;
  -- Compare against yesterday up to the same time of day, not all of yesterday.
  select coalesce(sum(total), 0), count(*) into v_yday_rev, v_yday_orders
    from public.orders where restaurant_id = r.id and status <> 'cancelled'
      and created_at >= v_yesterday and created_at < v_yesterday + (v_now - v_today);

  return jsonb_build_object(
    'today', jsonb_build_object(
      'revenue', v_today_rev,
      'orders', v_today_orders,
      'avgTicket', case when v_today_orders > 0 then round(v_today_rev::numeric / v_today_orders) else 0 end,
      'live', (select count(*) from public.orders where restaurant_id = r.id and status in ('received', 'preparing', 'ready'))
    ),
    'yesterday', jsonb_build_object('revenue', v_yday_rev, 'orders', v_yday_orders),
    'daily', (
      select jsonb_agg(jsonb_build_object(
        'day', (extract(epoch from (d::timestamp at time zone r.timezone)) * 1000)::bigint,
        'revenue', coalesce(x.revenue, 0),
        'orders', coalesce(x.orders, 0)
      ) order by d)
      from generate_series(v_local_today - 13, v_local_today, interval '1 day') d
      left join (
        select (to_timestamp(o.created_at / 1000.0) at time zone r.timezone)::date as day, sum(o.total) as revenue, count(*) as orders
        from public.orders o where o.restaurant_id = r.id and o.status <> 'cancelled' and o.created_at >= v_since
        group by 1
      ) x on x.day = d::date
    ),
    'hourly', (
      select jsonb_agg(coalesce(x.n, 0) order by h)
      from generate_series(0, 23) h
      left join (
        select extract(hour from to_timestamp(o.created_at / 1000.0) at time zone r.timezone)::int as hour, count(*) as n
        from public.orders o where o.restaurant_id = r.id and o.status <> 'cancelled' and o.created_at >= v_since
        group by 1
      ) x on x.hour = h
    ),
    'bestSellers', coalesce((
      select jsonb_agg(row_to_json(b)) from (
        select oi.name_en as "nameEn", min(oi.name_ar) as "nameAr", sum(oi.qty)::int as qty, sum(oi.line_total)::bigint as revenue
        from public.order_items oi join public.orders o on o.id = oi.order_id
        where o.restaurant_id = r.id and o.status <> 'cancelled' and o.created_at >= v_since
        group by oi.name_en order by qty desc limit 6
      ) b
    ), '[]'::jsonb),
    'avgPrepMinutes', (
      select avg((rd.at - rc.at) / 60000.0)
      from public.orders o
      join public.order_events rc on rc.order_id = o.id and rc.status = 'received'
      join public.order_events rd on rd.order_id = o.id and rd.status = 'ready'
      where o.restaurant_id = r.id and rc.at >= v_since
    ),
    'identifiedShare', coalesce((
      select avg(case when guest_phone is not null then 1.0 else 0 end)
      from public.orders where restaurant_id = r.id and created_at >= v_since
    ), 0)
  );
end;
$$;

/* --------------------------------- Realtime ------------------------------ */
-- Broadcasts carry only "something changed"; screens re-fetch a snapshot.
-- Staff listen on private `restaurant:<id>`; guests on public `table:<token>`,
-- whose name is as secret as the QR code itself.

create or replace function public.sufra_broadcast(p_restaurant text, p_table text, p_type text, p_all_tables boolean default false)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_token text;
begin
  if current_setting('sufra.seeding', true) = 'on' then return; end if;
  perform realtime.send(jsonb_build_object('type', p_type), 'change', 'restaurant:' || p_restaurant, true);
  for v_token in
    select t.token from public.dining_tables t
    where t.restaurant_id = p_restaurant and (p_all_tables or t.id = p_table)
  loop
    perform realtime.send(jsonb_build_object('type', p_type), 'change', 'table:' || v_token, false);
  end loop;
end;
$$;

create or replace function public.on_order_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.sufra_broadcast(new.restaurant_id, new.table_id, case when tg_op = 'INSERT' then 'order.created' else 'order.updated' end);
  return null;
end;
$$;
create trigger orders_broadcast after insert or update on public.orders
  for each row execute function public.on_order_change();

create or replace function public.on_request_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.sufra_broadcast(new.restaurant_id, new.table_id, case when tg_op = 'INSERT' then 'request.created' else 'request.updated' end);
  return null;
end;
$$;
create trigger requests_broadcast after insert or update on public.service_requests
  for each row execute function public.on_request_change();

-- Every menu change reaches staff; availability changes also reach every guest.
create or replace function public.on_item_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    perform public.sufra_broadcast(old.restaurant_id, null, 'menu.updated', true);
  else
    perform public.sufra_broadcast(new.restaurant_id, null, 'menu.updated',
      tg_op = 'INSERT' or old.available is distinct from new.available);
  end if;
  return null;
end;
$$;
create trigger items_broadcast after insert or update or delete on public.items
  for each row execute function public.on_item_change();

create policy "staff receive their restaurant's broadcasts" on realtime.messages for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (select realtime.topic()) like 'restaurant:%'
    and public.is_member(substr((select realtime.topic()), 12))
  );

/* ---------------------------------- Grants -------------------------------- */
-- Supabase grants EXECUTE on new functions to anon and authenticated by default.
-- Take it all back, then hand out exactly what each audience needs.

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.guest_table(text) to anon, authenticated;
grant execute on function public.guest_snapshot(text, text) to anon, authenticated;
grant execute on function public.place_order(text, text, jsonb, text, text, text) to anon, authenticated;
grant execute on function public.request_service(text, text) to anon, authenticated;
grant execute on function public.demo_tables() to anon, authenticated;

-- Used by RLS policies and column defaults when staff write through PostgREST.
grant execute on function public.has_role(text, text[]) to authenticated;
grant execute on function public.is_member(text) to authenticated;
grant execute on function public.is_manager(text) to authenticated;
grant execute on function public.now_ms() to authenticated;
grant execute on function public.sufra_id(int) to authenticated;

grant execute on function public.my_role(text) to authenticated;
grant execute on function public.set_order_status(text, text) to authenticated;
grant execute on function public.settle_table(text) to authenticated;
grant execute on function public.resolve_request(text) to authenticated;
grant execute on function public.set_item_available(text, boolean) to authenticated;
grant execute on function public.create_restaurant(text, text, text, jsonb, int, jsonb) to authenticated;
grant execute on function public.restaurant_analytics(text) to authenticated;
