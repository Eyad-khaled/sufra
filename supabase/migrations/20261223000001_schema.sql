-- Sufra schema. Money is stored in minor units (piasters), never floats.
-- Times are epoch milliseconds (bigint) to match the app's number timestamps.
-- Order lines snapshot names and prices so editing the menu never rewrites history.

create extension if not exists pgcrypto with schema extensions;

/* ------------------------------- Helpers -------------------------------- */

create or replace function public.now_ms() returns bigint
language sql volatile set search_path = '' as $$
  select (extract(epoch from clock_timestamp()) * 1000)::bigint
$$;

-- Short, URL-safe, unambiguous ids. 32-letter alphabet, so each byte maps without bias.
create or replace function public.sufra_id(size int default 12) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghijkmnpqrstuvwxyz23456789', (get_byte(b.bytes, i) % 32) + 1, 1), '' order by i)
  from (select extensions.gen_random_bytes(size) as bytes) b, generate_series(0, size - 1) i
$$;

/* -------------------------------- Tables -------------------------------- */

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  name       text not null default '',
  created_at bigint not null default public.now_ms()
);

create table public.restaurants (
  id             text primary key default public.sufra_id(),
  slug           text not null unique,
  name_en        text not null,
  name_ar        text not null,
  tagline_en     text not null default '',
  tagline_ar     text not null default '',
  currency       text not null default 'EGP',
  timezone       text not null default 'Africa/Cairo',
  theme          jsonb not null,
  guest_identity text not null default 'optional' check (guest_identity in ('optional', 'required')),
  default_locale text not null default 'en' check (default_locale in ('en', 'ar')),
  arabic_digits  boolean not null default true,
  service_pct    int not null default 12 check (service_pct between 0 and 30),
  vat_pct        int not null default 14 check (vat_pct between 0 and 30),
  is_demo        boolean not null default false,
  created_at     bigint not null default public.now_ms()
);

create table public.memberships (
  user_id       uuid not null references auth.users (id) on delete cascade,
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  role          text not null check (role in ('owner', 'manager', 'kitchen', 'waiter')),
  primary key (user_id, restaurant_id)
);
create index memberships_restaurant on public.memberships (restaurant_id);

create table public.dining_tables (
  id            text primary key default public.sufra_id(),
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  label         text not null,
  seats         int not null default 4,
  zone          text not null default 'Main',
  token         text not null unique default public.sufra_id(22),
  sort          int not null default 0
);
create index dining_tables_restaurant on public.dining_tables (restaurant_id);

create table public.categories (
  id            text primary key default public.sufra_id(),
  seq           bigint generated always as identity,
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  name_en       text not null,
  name_ar       text not null,
  sort          int not null default 0
);
create index categories_restaurant on public.categories (restaurant_id);

create table public.items (
  id            text primary key default public.sufra_id(),
  seq           bigint generated always as identity,
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  category_id   text not null references public.categories (id) on delete cascade,
  name_en       text not null,
  name_ar       text not null,
  desc_en       text not null default '',
  desc_ar       text not null default '',
  price         int not null check (price >= 0),
  art           jsonb,
  tint          text,
  tags          jsonb not null default '[]',
  available     boolean not null default true,
  sort          int not null default 0
);
create index items_restaurant on public.items (restaurant_id);
create index items_category on public.items (category_id);

create table public.option_groups (
  id            text primary key default public.sufra_id(),
  seq           bigint generated always as identity,
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  name_en       text not null,
  name_ar       text not null,
  min_choices   int not null default 0,
  max_choices   int not null default 1,
  check (min_choices >= 0 and max_choices >= 1 and max_choices >= min_choices)
);
create index option_groups_restaurant on public.option_groups (restaurant_id);

create table public.options (
  id       text primary key default public.sufra_id(),
  seq      bigint generated always as identity,
  group_id text not null references public.option_groups (id) on delete cascade,
  name_en  text not null,
  name_ar  text not null,
  price    int not null default 0 check (price >= 0),
  sort     int not null default 0
);
create index options_group on public.options (group_id);

create table public.item_option_groups (
  item_id  text not null references public.items (id) on delete cascade,
  group_id text not null references public.option_groups (id) on delete cascade,
  sort     int not null default 0,
  primary key (item_id, group_id)
);
create index item_option_groups_group on public.item_option_groups (group_id);

create table public.guest_sessions (
  id            text primary key default public.sufra_id(22),
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  table_id      text not null references public.dining_tables (id) on delete cascade,
  name          text,
  phone         text,
  created_at    bigint not null default public.now_ms(),
  last_seen     bigint not null default public.now_ms()
);
create index guest_sessions_table on public.guest_sessions (table_id);
create index guest_sessions_restaurant on public.guest_sessions (restaurant_id);

create table public.orders (
  id               text primary key default public.sufra_id(),
  restaurant_id    text not null references public.restaurants (id) on delete cascade,
  table_id         text not null references public.dining_tables (id) on delete cascade,
  guest_session_id text references public.guest_sessions (id) on delete set null,
  number           int not null,
  status           text not null check (status in ('received', 'preparing', 'ready', 'served', 'cancelled')),
  guest_name       text,
  guest_phone      text,
  note             text not null default '',
  subtotal         int not null,
  service          int not null,
  vat              int not null,
  total            int not null,
  paid             boolean not null default false,
  created_at       bigint not null default public.now_ms(),
  updated_at       bigint not null default public.now_ms()
);
create index orders_restaurant_created on public.orders (restaurant_id, created_at);
create index orders_guest on public.orders (guest_session_id);
create index orders_table on public.orders (table_id);

create table public.order_items (
  id         text primary key default public.sufra_id(),
  seq        bigint generated always as identity,
  order_id   text not null references public.orders (id) on delete cascade,
  item_id    text,                         -- may outlive the menu item
  name_en    text not null,
  name_ar    text not null,
  unit_price int not null,                 -- base + options, per unit
  qty        int not null check (qty between 1 and 20),
  options    jsonb not null default '[]',  -- snapshot
  note       text not null default '',
  line_total int not null
);
create index order_items_order on public.order_items (order_id);

create table public.order_events (
  id       bigint generated always as identity primary key,
  order_id text not null references public.orders (id) on delete cascade,
  status   text not null,
  at       bigint not null default public.now_ms(),
  user_id  uuid references auth.users (id) on delete set null
);
create index order_events_order on public.order_events (order_id);

create table public.service_requests (
  id            text primary key default public.sufra_id(),
  restaurant_id text not null references public.restaurants (id) on delete cascade,
  table_id      text not null references public.dining_tables (id) on delete cascade,
  kind          text not null check (kind in ('waiter', 'bill')),
  status        text not null default 'open' check (status in ('open', 'done')),
  created_at    bigint not null default public.now_ms(),
  resolved_at   bigint
);
create index service_requests_restaurant on public.service_requests (restaurant_id, status);
create index service_requests_table on public.service_requests (table_id, status);

/* --------------------------- Profile on sign-up -------------------------- */

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/* ---------------------------- Role helpers ------------------------------ */

-- security definer so policies can read memberships without recursing into its own RLS.
create or replace function public.has_role(rid text, roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.restaurant_id = rid and m.role = any (roles)
  )
$$;

create or replace function public.is_member(rid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role(rid, array['owner', 'manager', 'kitchen', 'waiter'])
$$;

create or replace function public.is_manager(rid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role(rid, array['owner', 'manager'])
$$;

/* ------------------------------- RLS ------------------------------------ */
-- Guests never touch tables directly: they go through the security-definer
-- functions in the next migration, which check the table token. Staff read and
-- write through these policies, scoped to restaurants they belong to.

alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.memberships enable row level security;
alter table public.dining_tables enable row level security;
alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.option_groups enable row level security;
alter table public.options enable row level security;
alter table public.item_option_groups enable row level security;
alter table public.guest_sessions enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.service_requests enable row level security;

-- Profiles: yourself, and people you work with.
create policy "profiles: self or colleagues" on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.memberships theirs
      where theirs.user_id = profiles.id and public.is_member(theirs.restaurant_id)
    )
  );
create policy "profiles: update self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Restaurants and menus are public: they're what a guest sees after scanning.
create policy "restaurants: public read" on public.restaurants for select to anon, authenticated using (true);
create policy "restaurants: managers update" on public.restaurants for update to authenticated
  using (public.is_manager(id)) with check (public.is_manager(id));

create policy "memberships: own or managed" on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or public.is_manager(restaurant_id));

create policy "tables: staff read" on public.dining_tables for select to authenticated using (public.is_member(restaurant_id));
create policy "tables: managers insert" on public.dining_tables for insert to authenticated with check (public.is_manager(restaurant_id));
create policy "tables: managers update" on public.dining_tables for update to authenticated
  using (public.is_manager(restaurant_id)) with check (public.is_manager(restaurant_id));
create policy "tables: managers delete" on public.dining_tables for delete to authenticated using (public.is_manager(restaurant_id));

create policy "categories: public read" on public.categories for select to anon, authenticated using (true);
create policy "categories: managers insert" on public.categories for insert to authenticated with check (public.is_manager(restaurant_id));
create policy "categories: managers update" on public.categories for update to authenticated
  using (public.is_manager(restaurant_id)) with check (public.is_manager(restaurant_id));
create policy "categories: managers delete" on public.categories for delete to authenticated using (public.is_manager(restaurant_id));

create policy "items: public read" on public.items for select to anon, authenticated using (true);
create policy "items: managers insert" on public.items for insert to authenticated
  with check (
    public.is_manager(restaurant_id)
    and exists (select 1 from public.categories c where c.id = category_id and c.restaurant_id = items.restaurant_id)
  );
create policy "items: managers update" on public.items for update to authenticated
  using (public.is_manager(restaurant_id))
  with check (
    public.is_manager(restaurant_id)
    and exists (select 1 from public.categories c where c.id = category_id and c.restaurant_id = items.restaurant_id)
  );
create policy "items: managers delete" on public.items for delete to authenticated using (public.is_manager(restaurant_id));

create policy "groups: public read" on public.option_groups for select to anon, authenticated using (true);
create policy "groups: managers insert" on public.option_groups for insert to authenticated with check (public.is_manager(restaurant_id));
create policy "groups: managers update" on public.option_groups for update to authenticated
  using (public.is_manager(restaurant_id)) with check (public.is_manager(restaurant_id));
create policy "groups: managers delete" on public.option_groups for delete to authenticated using (public.is_manager(restaurant_id));

create policy "options: public read" on public.options for select to anon, authenticated using (true);
create policy "options: managers write" on public.options for all to authenticated
  using (exists (select 1 from public.option_groups g where g.id = group_id and public.is_manager(g.restaurant_id)))
  with check (exists (select 1 from public.option_groups g where g.id = group_id and public.is_manager(g.restaurant_id)));

create policy "item groups: public read" on public.item_option_groups for select to anon, authenticated using (true);
create policy "item groups: managers write" on public.item_option_groups for all to authenticated
  using (exists (select 1 from public.items i where i.id = item_id and public.is_manager(i.restaurant_id)))
  with check (
    exists (
      select 1 from public.items i join public.option_groups g on g.restaurant_id = i.restaurant_id
      where i.id = item_id and g.id = group_id and public.is_manager(i.restaurant_id)
    )
  );

create policy "guest sessions: staff read" on public.guest_sessions for select to authenticated using (public.is_member(restaurant_id));
create policy "orders: staff read" on public.orders for select to authenticated using (public.is_member(restaurant_id));
create policy "order items: staff read" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and public.is_member(o.restaurant_id)));
create policy "order events: staff read" on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and public.is_member(o.restaurant_id)));
create policy "requests: staff read" on public.service_requests for select to authenticated using (public.is_member(restaurant_id));
-- Orders, requests and their status changes are written only by the functions in the next migration.
