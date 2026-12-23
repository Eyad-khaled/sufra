-- Advisor fixes: one read policy per table, and an index for the order_events.user_id foreign key.

create index if not exists order_events_user on public.order_events (user_id);

drop policy "item groups: managers write" on public.item_option_groups;
create policy "item groups: managers insert" on public.item_option_groups for insert to authenticated
  with check (exists (select 1 from public.items i join public.option_groups g on g.restaurant_id = i.restaurant_id
    where i.id = item_option_groups.item_id and g.id = item_option_groups.group_id and public.is_manager(i.restaurant_id)));
create policy "item groups: managers update" on public.item_option_groups for update to authenticated
  using (exists (select 1 from public.items i where i.id = item_option_groups.item_id and public.is_manager(i.restaurant_id)))
  with check (exists (select 1 from public.items i join public.option_groups g on g.restaurant_id = i.restaurant_id
    where i.id = item_option_groups.item_id and g.id = item_option_groups.group_id and public.is_manager(i.restaurant_id)));
create policy "item groups: managers delete" on public.item_option_groups for delete to authenticated
  using (exists (select 1 from public.items i where i.id = item_option_groups.item_id and public.is_manager(i.restaurant_id)));

drop policy "options: managers write" on public.options;
create policy "options: managers insert" on public.options for insert to authenticated
  with check (exists (select 1 from public.option_groups g where g.id = options.group_id and public.is_manager(g.restaurant_id)));
create policy "options: managers update" on public.options for update to authenticated
  using (exists (select 1 from public.option_groups g where g.id = options.group_id and public.is_manager(g.restaurant_id)))
  with check (exists (select 1 from public.option_groups g where g.id = options.group_id and public.is_manager(g.restaurant_id)));
create policy "options: managers delete" on public.options for delete to authenticated
  using (exists (select 1 from public.option_groups g where g.id = options.group_id and public.is_manager(g.restaurant_id)));
