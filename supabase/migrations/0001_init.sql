-- Fekra MVP Initial Schema (Supabase Postgres + RLS)
-- Run in Supabase SQL Editor or via Supabase CLI migrations

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Templates
create table if not exists public.templates (
  id text primary key,
  slug text not null unique,
  category text not null check (category in ('couples', 'birthday', 'friends', 'parents', 'graduation', 'apology', 'baby')),
  name_ar text not null,
  theme_tokens jsonb not null,
  default_sections jsonb not null,
  is_active boolean not null default true,
  sort_order int not null default 0
);

alter table public.templates enable row level security;
create policy "templates_public_read" on public.templates
  for select using (is_active = true);

-- 3. Gifts
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  template_id text not null references public.templates(id),
  public_token text not null unique,
  custom_slug text unique,
  status text not null default 'draft' check (status in ('draft', 'active', 'suspended', 'deleted')),
  tier text not null default 'free' check (tier in ('free', 'basic', 'vip')),
  currency text,
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  sender_gender text not null default 'male' check (sender_gender in ('male', 'female', 'neutral')),
  recipient_gender text not null default 'female' check (recipient_gender in ('male', 'female', 'neutral', 'plural')),
  sender_name text not null,
  recipient_name text not null,
  public_preview_title text not null default 'وصلتك هدية خاصة 💌',
  secret_word_hash text,
  secret_word_hint text,
  unlock_at timestamptz,
  payload jsonb not null,
  song_ref text,
  view_count int not null default 0,
  expires_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gifts_user_created on public.gifts(user_id, created_at desc);
create index if not exists idx_gifts_status_created on public.gifts(status, created_at desc);

-- Strict RLS: owners manage their own gifts; recipient access goes through server route handlers (service role / DATABASE_URL)
alter table public.gifts enable row level security;

create policy "gifts_owner_select" on public.gifts
  for select using (auth.uid() = user_id);

create policy "gifts_owner_insert" on public.gifts
  for insert with check (auth.uid() = user_id);

create policy "gifts_owner_update" on public.gifts
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "gifts_owner_delete" on public.gifts
  for delete using (auth.uid() = user_id);

-- 4. Gift Media
create table if not exists public.gift_media (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid references public.gifts(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('photo', 'voice_note', 'scratch_image')),
  storage_key text not null unique,
  mime_type text not null,
  byte_size int not null check (byte_size > 0),
  duration_sec int,
  caption text,
  reveal_char text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_gift_media_gift_order on public.gift_media(gift_id, sort_order);
create index if not exists idx_gift_media_orphan on public.gift_media(created_at) where gift_id is null;

alter table public.gift_media enable row level security;

create policy "gift_media_owner_all" on public.gift_media
  for all using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 5. Password attempts (privacy-safe IP hash for rate limiting)
create table if not exists public.password_attempts (
  id bigserial primary key,
  gift_id uuid not null references public.gifts(id) on delete cascade,
  ip_hash text not null,
  attempted_at timestamptz not null default now()
);

create index if not exists idx_pw_attempts_lookup on public.password_attempts(gift_id, ip_hash, attempted_at desc);

alter table public.password_attempts enable row level security;
-- No public policies; accessed solely from server via DATABASE_URL

-- 6. Reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  reason text not null,
  note text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status_created on public.reports(status, created_at desc);

alter table public.reports enable row level security;
-- No public policies; accessed solely from server via DATABASE_URL

-- Seed built-in templates (required for gifts.template_id foreign key)
insert into public.templates (id, slug, category, name_ar, theme_tokens, default_sections, is_active, sort_order)
values
  ('crimson-seal', 'crimson-seal', 'couples', 'ختم القُرمزي', '{}'::jsonb, '{}'::jsonb, true, 1),
  ('lavender-night', 'lavender-night', 'couples', 'سماء اللافندر', '{}'::jsonb, '{}'::jsonb, true, 2),
  ('confetti-pop', 'confetti-pop', 'birthday', 'بهجة', '{}'::jsonb, '{}'::jsonb, true, 3),
  ('polaroid-friends', 'polaroid-friends', 'friends', 'ذكرياتنا', '{}'::jsonb, '{}'::jsonb, true, 4),
  ('warm-linen', 'warm-linen', 'parents', 'امتنان', '{}'::jsonb, '{}'::jsonb, true, 5),
  ('olive-branch', 'olive-branch', 'apology', 'غصن أبيض', '{}'::jsonb, '{}'::jsonb, true, 6),
  ('baby-cloud', 'baby-cloud', 'baby', 'سحابة صغيرة', '{}'::jsonb, '{}'::jsonb, true, 7)
on conflict (id) do update set
  slug = excluded.slug,
  category = excluded.category,
  name_ar = excluded.name_ar,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
