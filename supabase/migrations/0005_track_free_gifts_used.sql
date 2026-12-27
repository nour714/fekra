-- Fekra 0005: Persist lifetime free gift usage per profile + lock gift names after creation

-- 1. Track lifetime free gifts consumed per profile (never decremented on gift deletion)
alter table public.profiles
  add column if not exists free_gifts_used int not null default 0
  check (free_gifts_used >= 0);

-- 2. Backfill existing profiles that already have published/suspended free gifts
update public.profiles p
set free_gifts_used = greatest(
  p.free_gifts_used,
  (
    select count(*)::int
    from public.gifts g
    where g.user_id = p.id
      and g.tier = 'free'
      and g.status in ('active', 'suspended')
  )
);

-- 3. Harden profiles_update_own RLS policy so users cannot reset free_gifts_used directly
alter policy "profiles_update_own" on public.profiles
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    and free_gifts_used = (select p.free_gifts_used from public.profiles p where p.id = (select auth.uid()))
  );

-- 4. Harden gifts_owner_update RLS policy so sender_name and recipient_name cannot be changed directly
alter policy "gifts_owner_update" on public.gifts
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and sender_name = (select g.sender_name from public.gifts g where g.id = gifts.id)
    and recipient_name = (select g.recipient_name from public.gifts g where g.id = gifts.id)
  );
