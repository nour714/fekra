-- Fekra 0009: Prepaid (Pay-First) Orders Support
-- Allows users to submit payment receipts and receive admin approval BEFORE creating a gift.
-- An approved order with gift_id IS NULL represents 1 unlocked paid gift credit,
-- atomically claimed and linked to the gift upon creation.

-- 1. Allow orders.gift_id to be NULL until the user creates their gift after admin approval
alter table public.orders
  alter column gift_id drop not null;

-- 2. Store payer email on orders so admin can identify prepaid buyers before a gift exists
alter table public.orders
  add column if not exists payer_email text;

-- 3. Fast lookup for a user's prepaid orders (pending_review / approved unused / rejected)
create index if not exists idx_orders_user_status_created
  on public.orders(user_id, status, created_at desc);

create index if not exists idx_orders_prepaid_approved
  on public.orders(user_id, created_at asc)
  where status = 'approved' and gift_id is null;
