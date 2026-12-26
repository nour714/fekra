-- Fekra 0003: Performance covering indexes for FKs + optimized RLS initplans

-- 1. Covering indexes for foreign keys (eliminates Supabase unindexed_foreign_keys lints)
create index if not exists idx_gift_media_owner_created on public.gift_media(owner_id, created_at desc);
create index if not exists idx_gifts_template_id on public.gifts(template_id);
create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_receipt_media_id on public.orders(receipt_media_id);
create index if not exists idx_reports_gift_id on public.reports(gift_id);

-- 2. Rewrite RLS policies to evaluate auth.uid() once per query via (select auth.uid())
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

drop policy if exists "gifts_owner_select" on public.gifts;
create policy "gifts_owner_select" on public.gifts
  for select using ((select auth.uid()) = user_id);

drop policy if exists "gifts_owner_insert" on public.gifts;
create policy "gifts_owner_insert" on public.gifts
  for insert with check ((select auth.uid()) = user_id);

drop policy if exists "gifts_owner_update" on public.gifts;
create policy "gifts_owner_update" on public.gifts
  for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "gifts_owner_delete" on public.gifts;
create policy "gifts_owner_delete" on public.gifts
  for delete using ((select auth.uid()) = user_id);

drop policy if exists "gift_media_owner_all" on public.gift_media;
create policy "gift_media_owner_all" on public.gift_media
  for all using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "orders_owner_select" on public.orders;
create policy "orders_owner_select" on public.orders
  for select using ((select auth.uid()) = user_id);
