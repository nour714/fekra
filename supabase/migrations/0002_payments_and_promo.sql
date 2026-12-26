-- Fekra 0002: Pricing (50 EGP), Promo & Manual Payment Orders (Vodafone Cash / InstaPay)

-- 1. Extend gifts.status to include pending_payment
alter table public.gifts drop constraint if exists gifts_status_check;
alter table public.gifts
  add constraint gifts_status_check
  check (status in ('draft', 'pending_payment', 'active', 'suspended', 'deleted'));

-- 2. Extend gift_media.kind to include payment_receipt
alter table public.gift_media drop constraint if exists gift_media_kind_check;
alter table public.gift_media
  add constraint gift_media_kind_check
  check (kind in ('photo', 'voice_note', 'scratch_image', 'payment_receipt'));

-- 3. Orders table for Vodafone Cash / InstaPay receipt verification
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  gift_id uuid not null references public.gifts(id) on delete cascade,
  amount_egp int not null default 50 check (amount_egp >= 0),
  provider text not null check (provider in ('vodafone_cash', 'instapay')),
  sender_ref text,
  receipt_media_id uuid not null references public.gift_media(id) on delete restrict,
  status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_gift_created on public.orders(gift_id, created_at desc);
create index if not exists idx_orders_status_created on public.orders(status, created_at desc);

alter table public.orders enable row level security;

create policy "orders_owner_select" on public.orders
  for select using (auth.uid() = user_id);

-- Grant permissions to app role if it exists
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'fekra_app') then
    grant select, insert, update, delete on table public.orders to fekra_app;
  end if;
end
$$;
