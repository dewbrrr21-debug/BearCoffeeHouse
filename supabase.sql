-- Bear Coffee House: run this script in the NEW Supabase project's SQL Editor.
-- This database contains only daily income and expense records.
create table if not exists public.daily_sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sale_date date not null,
  cash numeric(12,2) not null default 0 check (cash >= 0),
  transfer numeric(12,2) not null default 0 check (transfer >= 0),
  created_at timestamptz not null default now(),
  check (cash + transfer > 0)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expense_date date not null,
  amount numeric(12,2) not null check (amount > 0),
  cash numeric(12,2) not null default 0 check (cash >= 0),
  transfer numeric(12,2) not null default 0 check (transfer >= 0),
  created_at timestamptz not null default now(),
  check (cash + transfer = amount)
);

alter table public.daily_sales enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "users manage own sales" on public.daily_sales;
create policy "users manage own sales" on public.daily_sales
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "users manage own expenses" on public.expenses;
create policy "users manage own expenses" on public.expenses
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists daily_sales_user_date_idx on public.daily_sales(user_id, sale_date);
create index if not exists expenses_user_date_idx on public.expenses(user_id, expense_date);
