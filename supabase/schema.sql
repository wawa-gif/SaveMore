create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  category text not null,
  amount numeric(12, 2) not null check (amount > 0),
  kind text not null check (kind in ('income', 'expense')),
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  target_amount numeric(12, 2) not null check (target_amount > 0),
  saved_amount numeric(12, 2) not null default 0 check (saved_amount >= 0),
  priority text not null default 'Normal' check (priority in ('Essential', 'High', 'Normal', 'Low')),
  target_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  price numeric(12, 2) not null check (price > 0),
  source text not null default 'Online store',
  source_url text,
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.financial_preferences (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  safety_buffer numeric(12, 2) not null default 0 check (safety_buffer >= 0),
  currency text not null default 'PHP',
  updated_at timestamptz not null default now()
);

alter table public.transactions enable row level security;
alter table public.savings_goals enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.financial_preferences enable row level security;

create policy "Users manage their own transactions" on public.transactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users manage their own goals" on public.savings_goals for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users manage their own wishlist" on public.wishlist_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users manage their own preferences" on public.financial_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
