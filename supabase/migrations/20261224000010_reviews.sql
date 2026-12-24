-- Guest reviews: after the bill, a guest rates the visit (1-5 stars) and may
-- leave a comment. One review per visit; owners and managers read them.

create table public.reviews (
  id               text primary key default public.sufra_id(),
  restaurant_id    text not null references public.restaurants (id) on delete cascade,
  table_id         text references public.dining_tables (id) on delete set null,
  guest_session_id text references public.guest_sessions (id) on delete set null,
  -- The name the guest gave when ordering; null shows as "Anonymous".
  name             text,
  rating           int not null check (rating between 1 and 5),
  comment          text not null default '' check (length(comment) <= 600),
  created_at       bigint not null default public.now_ms(),
  updated_at       bigint not null default public.now_ms()
);
create index reviews_restaurant_created on public.reviews (restaurant_id, created_at desc);
create index reviews_table on public.reviews (table_id);
create index reviews_session on public.reviews (guest_session_id);

alter table public.reviews enable row level security;
create policy "reviews: managers read" on public.reviews for select to authenticated using (public.is_manager(restaurant_id));

-- A visit is the last 12 hours of a guest session, the same window the guest's order list uses.
create or replace function public.submit_review(p_token text, p_session text, p_rating int, p_comment text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  t public.dining_tables;
  s public.guest_sessions;
  v_since bigint := public.now_ms() - 12 * 3600000;
  v_comment text := left(btrim(coalesce(p_comment, '')), 600);
  v_existing text;
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then return 'invalid'; end if;
  select * into t from public.dining_tables where token = left(p_token, 64);
  if not found then return 'bad-table'; end if;
  select * into s from public.guest_sessions where id = p_session and table_id = t.id;
  -- Only someone who actually ordered at this table may review it.
  if not found or not exists (
    select 1 from public.orders o where o.guest_session_id = s.id and o.status <> 'cancelled' and o.created_at > v_since
  ) then
    return 'no-visit';
  end if;

  select id into v_existing from public.reviews where guest_session_id = s.id and created_at > v_since order by created_at desc limit 1;
  if v_existing is not null then
    update public.reviews set rating = p_rating, comment = v_comment, updated_at = public.now_ms() where id = v_existing;
  else
    insert into public.reviews (restaurant_id, table_id, guest_session_id, name, rating, comment)
    values (t.restaurant_id, t.id, s.id, nullif(btrim(s.name), ''), p_rating, v_comment);
  end if;
  return 'ok';
end;
$$;

-- The guest snapshot now says whether this visit can be reviewed and what was said.
create or replace function public.guest_snapshot(p_token text, p_session text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  t public.dining_tables;
  s public.guest_sessions;
  v_since bigint := public.now_ms() - 12 * 3600000;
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
         and not o.paid and o.created_at > v_since),
      '[]'::jsonb
    ),
    'canReview', s.id is not null and exists (
      select 1 from public.orders o where o.guest_session_id = s.id and o.status <> 'cancelled' and o.created_at > v_since
    ),
    'review', (
      select jsonb_build_object('rating', r.rating, 'comment', r.comment)
      from public.reviews r where s.id is not null and r.guest_session_id = s.id and r.created_at > v_since
      order by r.created_at desc limit 1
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

-- Demo restaurants come with a few reviews, so the Reviews page isn't empty in the demo.
create or replace function public.sufra_demo_reviews(p_restaurant text, p_slug text) returns void
language sql volatile set search_path = '' as $$
  insert into public.reviews (restaurant_id, name, rating, comment, created_at, updated_at)
  select p_restaurant, r.name, r.rating, r.comment, public.now_ms() - (r.hours * 3600000)::bigint, public.now_ms() - (r.hours * 3600000)::bigint
  from (
    select * from (values
      ('ooze', 'Salma', 5, 'Best smash burger in town. The cheese sauce is unreal.', 2.5),
      ('ooze', null, 4, 'Great burgers, fries could be crispier.', 7),
      ('ooze', 'Karim', 5, 'البرجر تحفة والطلب وصل بسرعة جدًا', 20),
      ('ooze', 'Nour', 3, 'Tasty but we waited a while on a busy night.', 30),
      ('ooze', null, 5, 'Ordering from the phone was so easy.', 46),
      ('ooze', 'Youssef', 4, 'هوت هاني تشيكن جامد، هرجع تاني', 70),
      ('ooze', 'Mariam', 2, 'My burger came without the pickles I asked for.', 95),
      ('ooze', null, 5, '', 120),
      ('habba', 'Farida', 5, 'The pistachio latte is a must.', 3),
      ('habba', null, 4, 'Cosy place, quiet enough to work.', 10),
      ('habba', 'Omar', 5, 'قهوة تركي مظبوطة زي ما بحبها', 26),
      ('habba', 'Hana', 4, 'Lovely almond croissant, a bit pricey.', 50),
      ('habba', null, 3, 'Cold brew was good, music too loud.', 80),
      ('habba', 'Ali', 5, '', 110)
    ) as v(slug, name, rating, comment, hours)
    where v.slug = p_slug
  ) r;
$$;

create or replace function public.restaurants_demo_reviews() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.sufra_demo_reviews(new.id, new.slug);
  return new;
end;
$$;
create trigger restaurants_demo_reviews after insert on public.restaurants
  for each row when (new.is_demo) execute function public.restaurants_demo_reviews();

-- The demo restaurants that exist right now.
select public.sufra_demo_reviews(id, slug) from public.restaurants where is_demo;

revoke execute on function public.submit_review(text, text, int, text) from public;
grant execute on function public.submit_review(text, text, int, text) to anon, authenticated;
revoke execute on function public.sufra_demo_reviews(text, text) from public, anon, authenticated;
revoke execute on function public.restaurants_demo_reviews() from public, anon, authenticated;
