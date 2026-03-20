
create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  customer_name text,
  customer_phone text,
  customer_email text,
  delivery_address text,
  payment_method text,
  amount_ngn numeric,
  items jsonb,
  status text default 'pending',
  paystack_reference text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

alter table public.orders enable row level security;

drop policy if exists "anon_insert_orders" on public.orders;
create policy "anon_insert_orders"
on public.orders
for insert
to anon
with check (true);

drop policy if exists "anon_read_by_reference" on public.orders;
create policy "anon_read_by_reference"
on public.orders
for select
to anon
using (true);
