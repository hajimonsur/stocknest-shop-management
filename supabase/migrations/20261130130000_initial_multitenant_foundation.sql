-- StockNest Phase 1: multi-tenant SaaS database foundation
-- Target: Supabase PostgreSQL
-- This migration creates the tenant, branch, subscription, inventory and
-- transaction schema plus baseline Row Level Security policies.
-- Financial cost/profit data is deliberately separated from staff-readable data.

begin;

create schema if not exists private;
grant usage on schema public to anon, authenticated, service_role;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role, supabase_auth_admin;

-- ---------------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------------
create type public.business_type as enum (
  'general_retail', 'pharmacy', 'supermarket', 'electronics',
  'building_materials', 'wholesale', 'other'
);
create type public.business_status as enum ('active', 'suspended', 'archived');
create type public.membership_role as enum ('owner', 'manager', 'staff');
create type public.membership_status as enum ('invited', 'active', 'suspended', 'removed');
create type public.subscription_interval as enum ('monthly', 'annual');
create type public.subscription_status as enum (
  'trialing', 'active', 'past_due', 'grace_period', 'expired', 'cancelled', 'suspended'
);
create type public.purchase_status as enum ('draft', 'received', 'cancelled');
create type public.sale_status as enum ('draft', 'completed', 'voided');
create type public.payment_method as enum (
  'cash', 'bank_transfer', 'pos', 'card', 'mobile_money', 'credit', 'mixed', 'other'
);
create type public.stock_movement_type as enum (
  'opening_balance', 'purchase_receipt', 'sale', 'adjustment_in', 'adjustment_out',
  'transfer_in', 'transfer_out', 'customer_return', 'supplier_return', 'expiry_writeoff', 'damage_writeoff'
);
create type public.sync_status as enum ('pending', 'processing', 'processed', 'conflict', 'failed');
create type public.notification_severity as enum ('info', 'warning', 'critical');

-- ---------------------------------------------------------------------------
-- Profiles and platform-level administration
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'platform_admin' check (role in ('platform_owner', 'platform_admin', 'support')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Businesses, branches and memberships
-- ---------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null,
  business_type public.business_type not null default 'general_retail',
  status public.business_status not null default 'active',
  currency_code char(3) not null default 'NGN',
  timezone text not null default 'Africa/Lagos',
  contact_email text,
  contact_phone text,
  address text,
  settings jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id)
);
create unique index businesses_slug_lower_uidx on public.businesses (lower(slug));

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  code text not null,
  address text,
  phone text,
  is_primary boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, code)
);
create unique index branches_one_primary_per_business_uidx
  on public.branches (business_id) where is_primary;

create table public.business_memberships (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.membership_role not null,
  status public.membership_status not null default 'active',
  invited_by uuid references auth.users(id) on delete set null,
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, user_id),
  unique (business_id, id)
);

create table public.branch_memberships (
  business_id uuid not null,
  branch_id uuid not null,
  user_id uuid not null,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (business_id, branch_id, user_id),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete cascade,
  foreign key (business_id, user_id) references public.business_memberships(business_id, user_id) on delete cascade
);

create table public.business_invitations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  branch_id uuid,
  email text not null,
  role public.membership_role not null default 'staff',
  invited_by uuid not null references auth.users(id) on delete restrict,
  token_hash text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired', 'revoked')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete cascade
);
create unique index business_invitations_pending_email_uidx
  on public.business_invitations (business_id, lower(email)) where status = 'pending';

-- ---------------------------------------------------------------------------
-- Plans, monthly/annual pricing and licences
-- ---------------------------------------------------------------------------
create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  max_users integer check (max_users is null or max_users > 0),
  max_branches integer check (max_branches is null or max_branches > 0),
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscription_plan_prices (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.subscription_plans(id) on delete cascade,
  billing_interval public.subscription_interval not null,
  currency_code char(3) not null default 'NGN',
  amount_minor bigint not null check (amount_minor >= 0),
  is_active boolean not null default true,
  effective_from timestamptz not null default now(),
  effective_until timestamptz,
  created_at timestamptz not null default now(),
  check (effective_until is null or effective_until > effective_from)
);
create unique index subscription_plan_prices_one_active_uidx
  on public.subscription_plan_prices (plan_id, billing_interval, currency_code) where is_active;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan_price_id uuid not null references public.subscription_plan_prices(id) on delete restrict,
  status public.subscription_status not null default 'trialing',
  starts_at timestamptz not null default now(),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  trial_ends_at timestamptz,
  grace_ends_at timestamptz,
  cancel_at_period_end boolean not null default false,
  cancelled_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  check (current_period_end > current_period_start)
);
create unique index subscriptions_one_current_per_business_uidx
  on public.subscriptions (business_id)
  where status in ('trialing', 'active', 'past_due', 'grace_period');

create table public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  subscription_id uuid not null,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (business_id, subscription_id) references public.subscriptions(business_id, id) on delete cascade
);

create table public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  subscription_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  currency_code char(3) not null default 'NGN',
  payment_method text not null default 'manual_transfer',
  payment_reference text,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'failed', 'refunded')),
  paid_at timestamptz,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (business_id, subscription_id) references public.subscriptions(business_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Business catalogue and counterparties
-- ---------------------------------------------------------------------------
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  parent_id uuid,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, parent_id) references public.product_categories(business_id, id) on delete set null (parent_id)
);
create unique index product_categories_name_uidx on public.product_categories (business_id, lower(name));

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  contact_name text,
  phone text,
  email text,
  address text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id)
);
create index customers_phone_idx on public.customers (business_id, phone);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid,
  sku text,
  barcode text,
  name text not null,
  description text,
  unit_of_measure text not null default 'unit',
  selling_price numeric(14,2) not null default 0 check (selling_price >= 0),
  reorder_level numeric(14,3) not null default 0 check (reorder_level >= 0),
  track_expiry boolean not null default false,
  attributes jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, category_id) references public.product_categories(business_id, id) on delete set null (category_id)
);
create unique index products_sku_uidx on public.products (business_id, lower(sku)) where sku is not null;
create unique index products_barcode_uidx on public.products (business_id, barcode) where barcode is not null;
create index products_name_idx on public.products (business_id, lower(name));

-- Product batch quantities are staff-readable. Unit cost is isolated in a
-- separate owner/manager-only table so hiding profit in React is not relied on.
create table public.product_batches (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid not null,
  product_id uuid not null,
  supplier_id uuid,
  batch_number text,
  expiry_date date,
  quantity_received numeric(14,3) not null check (quantity_received > 0),
  quantity_remaining numeric(14,3) not null check (quantity_remaining >= 0),
  received_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete restrict,
  foreign key (business_id, product_id) references public.products(business_id, id) on delete restrict,
  foreign key (business_id, supplier_id) references public.suppliers(business_id, id) on delete set null (supplier_id),
  check (quantity_remaining <= quantity_received)
);
create index product_batches_expiry_idx on public.product_batches (business_id, branch_id, expiry_date) where quantity_remaining > 0;
create index product_batches_product_idx on public.product_batches (business_id, branch_id, product_id);

create table public.product_batch_costs (
  business_id uuid not null,
  batch_id uuid not null,
  unit_cost numeric(14,2) not null check (unit_cost >= 0),
  created_at timestamptz not null default now(),
  primary key (business_id, batch_id),
  foreign key (business_id, batch_id) references public.product_batches(business_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Purchases and receiving
-- ---------------------------------------------------------------------------
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid not null,
  supplier_id uuid,
  purchase_number text not null,
  status public.purchase_status not null default 'draft',
  purchased_at date not null default current_date,
  received_at timestamptz,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, purchase_number),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete restrict,
  foreign key (business_id, supplier_id) references public.suppliers(business_id, id) on delete set null (supplier_id)
);

create table public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  purchase_id uuid not null,
  product_id uuid not null,
  batch_id uuid,
  quantity numeric(14,3) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, purchase_id) references public.purchases(business_id, id) on delete cascade,
  foreign key (business_id, product_id) references public.products(business_id, id) on delete restrict,
  foreign key (business_id, batch_id) references public.product_batches(business_id, id) on delete set null (batch_id)
);

create table public.purchase_item_costs (
  business_id uuid not null,
  purchase_item_id uuid not null,
  unit_cost numeric(14,2) not null check (unit_cost >= 0),
  line_total numeric(14,2) not null check (line_total >= 0),
  primary key (business_id, purchase_item_id),
  foreign key (business_id, purchase_item_id) references public.purchase_items(business_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Sales and batch allocation
-- ---------------------------------------------------------------------------
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid not null,
  customer_id uuid,
  sale_number text not null,
  status public.sale_status not null default 'completed',
  sold_at timestamptz not null default now(),
  payment_type public.payment_method not null default 'cash',
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  discount_total numeric(14,2) not null default 0 check (discount_total >= 0),
  total numeric(14,2) not null default 0 check (total >= 0),
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  idempotency_key text,
  created_at timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, sale_number),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete restrict,
  foreign key (business_id, customer_id) references public.customers(business_id, id) on delete set null (customer_id)
);
create unique index sales_idempotency_uidx on public.sales (business_id, idempotency_key) where idempotency_key is not null;
create index sales_branch_sold_at_idx on public.sales (business_id, branch_id, sold_at desc);

create table public.sale_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  sale_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_type public.payment_method not null default 'cash',
  reference text,
  paid_at timestamptz not null default now(),
  received_by uuid references auth.users(id) on delete set null,
  idempotency_key text,
  created_at timestamptz not null default now(),
  foreign key (business_id, sale_id) references public.sales(business_id, id) on delete cascade
);
create unique index sale_payments_idempotency_uidx on public.sale_payments (business_id, idempotency_key) where idempotency_key is not null;

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  sale_id uuid not null,
  product_id uuid not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  line_total numeric(14,2) not null check (line_total >= 0),
  created_at timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, sale_id) references public.sales(business_id, id) on delete cascade,
  foreign key (business_id, product_id) references public.products(business_id, id) on delete restrict
);

create table public.sale_item_allocations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  sale_item_id uuid not null,
  batch_id uuid not null,
  quantity numeric(14,3) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  foreign key (business_id, sale_item_id) references public.sale_items(business_id, id) on delete cascade,
  foreign key (business_id, batch_id) references public.product_batches(business_id, id) on delete restrict
);

-- These financial tables are intentionally not readable by Staff.
create table public.sale_financials (
  business_id uuid not null,
  sale_id uuid not null,
  cost_total numeric(14,2) not null default 0 check (cost_total >= 0),
  gross_profit numeric(14,2) not null default 0,
  primary key (business_id, sale_id),
  foreign key (business_id, sale_id) references public.sales(business_id, id) on delete cascade
);

create table public.sale_item_costs (
  business_id uuid not null,
  sale_item_id uuid not null,
  cost_total numeric(14,2) not null default 0 check (cost_total >= 0),
  gross_profit numeric(14,2) not null default 0,
  primary key (business_id, sale_item_id),
  foreign key (business_id, sale_item_id) references public.sale_items(business_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Debts, repayments and expenses (owner/manager financial data)
-- ---------------------------------------------------------------------------
create table public.debts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid not null,
  customer_id uuid not null,
  sale_id uuid,
  amount_due numeric(14,2) not null check (amount_due > 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0 and amount_paid <= amount_due),
  due_date date,
  status text not null default 'open' check (status in ('open', 'part_paid', 'settled', 'written_off')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete restrict,
  foreign key (business_id, customer_id) references public.customers(business_id, id) on delete restrict,
  foreign key (business_id, sale_id) references public.sales(business_id, id) on delete set null (sale_id)
);

create table public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  debt_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_type public.payment_method not null default 'cash',
  reference text,
  paid_at timestamptz not null default now(),
  received_by uuid references auth.users(id) on delete set null,
  idempotency_key text,
  created_at timestamptz not null default now(),
  foreign key (business_id, debt_id) references public.debts(business_id, id) on delete restrict
);
create unique index debt_payments_idempotency_uidx on public.debt_payments (business_id, idempotency_key) where idempotency_key is not null;

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid not null,
  category text not null,
  description text,
  amount numeric(14,2) not null check (amount > 0),
  incurred_at date not null default current_date,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete restrict
);

-- ---------------------------------------------------------------------------
-- Stock movement ledger, notifications, audit and offline sync queue
-- ---------------------------------------------------------------------------
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid not null,
  product_id uuid not null,
  batch_id uuid,
  movement_type public.stock_movement_type not null,
  quantity_change numeric(14,3) not null check (quantity_change <> 0),
  reference_type text,
  reference_id uuid,
  reason text,
  actor_user_id uuid references auth.users(id) on delete set null,
  idempotency_key text,
  created_at timestamptz not null default now(),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete restrict,
  foreign key (business_id, product_id) references public.products(business_id, id) on delete restrict,
  foreign key (business_id, batch_id) references public.product_batches(business_id, id) on delete set null (batch_id)
);
create unique index stock_movements_idempotency_uidx on public.stock_movements (business_id, idempotency_key) where idempotency_key is not null;
create index stock_movements_branch_created_idx on public.stock_movements (business_id, branch_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid,
  recipient_user_id uuid references auth.users(id) on delete cascade,
  severity public.notification_severity not null default 'info',
  notification_type text not null,
  title text not null,
  message text,
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete cascade
);
create index notifications_unread_idx on public.notifications (business_id, recipient_user_id, created_at desc) where read_at is null;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete cascade,
  branch_id uuid,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now(),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete cascade
);
create index audit_logs_business_created_idx on public.audit_logs (business_id, created_at desc);

create table public.sync_records (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  branch_id uuid not null,
  client_transaction_id uuid not null,
  event_type text not null,
  payload jsonb not null,
  status public.sync_status not null default 'pending',
  result jsonb,
  error_message text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (business_id, client_transaction_id),
  foreign key (business_id, branch_id) references public.branches(business_id, id) on delete restrict
);
create index sync_records_pending_idx on public.sync_records (business_id, branch_id, created_at) where status in ('pending', 'failed', 'conflict');

-- ---------------------------------------------------------------------------
-- Shared security helpers. SECURITY DEFINER avoids recursive RLS lookups.
-- All object references are schema-qualified and search_path is empty.
-- ---------------------------------------------------------------------------
create or replace function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins pa
    where pa.user_id = (select auth.uid()) and pa.is_active = true
  );
$$;

create or replace function private.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.business_memberships bm
    join public.businesses b on b.id = bm.business_id
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
      and bm.status = 'active'
      and b.status = 'active'
  );
$$;

create or replace function private.has_business_role(p_business_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.business_memberships bm
    join public.businesses b on b.id = bm.business_id
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
      and bm.status = 'active'
      and b.status = 'active'
      and bm.role::text = any(p_roles)
  );
$$;

create or replace function private.user_has_business_role(p_business_id uuid, p_user_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.business_memberships bm
    join public.businesses b on b.id = bm.business_id
    where bm.business_id = p_business_id
      and bm.user_id = p_user_id
      and bm.status = 'active'
      and b.status = 'active'
      and bm.role::text = any(p_roles)
  );
$$;

create or replace function private.can_access_branch(p_business_id uuid, p_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_memberships bm
    join public.businesses b on b.id = bm.business_id
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
      and bm.status = 'active'
      and b.status = 'active'
      and (
        p_branch_id is null
        or bm.role = 'owner'
        or exists (
          select 1 from public.branch_memberships brm
          where brm.business_id = p_business_id
            and brm.branch_id = p_branch_id
            and brm.user_id = bm.user_id
        )
      )
  );
$$;

create or replace function private.business_can_operate(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    join public.subscriptions s on s.business_id = b.id
    where b.id = p_business_id
      and b.status = 'active'
      and (
        (s.status in ('trialing', 'active') and s.current_period_end > now())
        or (s.status in ('past_due', 'grace_period') and coalesce(s.grace_ends_at, s.current_period_end) > now())
      )
  );
$$;

create or replace function private.can_view_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_profile_id = (select auth.uid()) or exists (
    select 1
    from public.business_memberships mine
    join public.business_memberships theirs on theirs.business_id = mine.business_id
    join public.businesses b on b.id = mine.business_id
    where mine.user_id = (select auth.uid())
      and mine.status = 'active'
      and b.status = 'active'
      and theirs.user_id = p_profile_id
      and theirs.status = 'active'
  );
$$;

create or replace function private.prevent_tenant_scope_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_row jsonb := to_jsonb(old);
  new_row jsonb := to_jsonb(new);
begin
  if old_row ? 'business_id' and new_row ->> 'business_id' is distinct from old_row ->> 'business_id' then
    raise exception 'A record cannot be moved between businesses';
  end if;
  if old_row ? 'branch_id' and new_row ->> 'branch_id' is distinct from old_row ->> 'branch_id' then
    raise exception 'A record cannot be moved between branches directly';
  end if;
  return new;
end;
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name);
  return new;
end;
$$;

revoke all on function private.is_platform_admin() from public;
revoke all on function private.is_business_member(uuid) from public;
revoke all on function private.has_business_role(uuid, text[]) from public;
revoke all on function private.user_has_business_role(uuid, uuid, text[]) from public;
revoke all on function private.can_access_branch(uuid, uuid) from public;
revoke all on function private.can_view_profile(uuid) from public;
revoke all on function private.business_can_operate(uuid) from public;
revoke all on function private.set_updated_at() from public;
revoke all on function private.prevent_tenant_scope_change() from public;
revoke all on function private.handle_new_auth_user() from public;
grant execute on function private.is_platform_admin() to authenticated, service_role;
grant execute on function private.is_business_member(uuid) to authenticated, service_role;
grant execute on function private.has_business_role(uuid, text[]) to authenticated, service_role;
grant execute on function private.user_has_business_role(uuid, uuid, text[]) to authenticated, service_role;
grant execute on function private.can_access_branch(uuid, uuid) to authenticated, service_role;
grant execute on function private.can_view_profile(uuid) to authenticated, service_role;
grant execute on function private.business_can_operate(uuid) to authenticated, service_role;
grant execute on function private.is_platform_admin() to anon;
grant execute on function private.handle_new_auth_user() to supabase_auth_admin;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_auth_user();

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger set_profiles_updated_at before update on public.profiles
  for each row execute procedure private.set_updated_at();
create trigger set_businesses_updated_at before update on public.businesses
  for each row execute procedure private.set_updated_at();
create trigger set_branches_updated_at before update on public.branches
  for each row execute procedure private.set_updated_at();
create trigger set_business_memberships_updated_at before update on public.business_memberships
  for each row execute procedure private.set_updated_at();
create trigger set_subscription_plans_updated_at before update on public.subscription_plans
  for each row execute procedure private.set_updated_at();
create trigger set_subscriptions_updated_at before update on public.subscriptions
  for each row execute procedure private.set_updated_at();
create trigger set_product_categories_updated_at before update on public.product_categories
  for each row execute procedure private.set_updated_at();
create trigger set_suppliers_updated_at before update on public.suppliers
  for each row execute procedure private.set_updated_at();
create trigger set_customers_updated_at before update on public.customers
  for each row execute procedure private.set_updated_at();
create trigger set_products_updated_at before update on public.products
  for each row execute procedure private.set_updated_at();
create trigger set_purchases_updated_at before update on public.purchases
  for each row execute procedure private.set_updated_at();
create trigger set_debts_updated_at before update on public.debts
  for each row execute procedure private.set_updated_at();

-- Tenant and branch scope identifiers are immutable after insert. Transfers must
-- be recorded as explicit stock movements rather than changing branch_id.
create trigger prevent_scope_change_branches before update on public.branches
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_memberships before update on public.business_memberships
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_invitations before update on public.business_invitations
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_subscriptions before update on public.subscriptions
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_subscription_events before update on public.subscription_events
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_subscription_payments before update on public.subscription_payments
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_categories before update on public.product_categories
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_suppliers before update on public.suppliers
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_customers before update on public.customers
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_products before update on public.products
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_batches before update on public.product_batches
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_batch_costs before update on public.product_batch_costs
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_purchases before update on public.purchases
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_purchase_items before update on public.purchase_items
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_purchase_costs before update on public.purchase_item_costs
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_sales before update on public.sales
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_sale_payments before update on public.sale_payments
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_sale_items before update on public.sale_items
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_sale_allocations before update on public.sale_item_allocations
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_sale_financials before update on public.sale_financials
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_sale_item_costs before update on public.sale_item_costs
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_debts before update on public.debts
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_debt_payments before update on public.debt_payments
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_expenses before update on public.expenses
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_stock_movements before update on public.stock_movements
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_notifications before update on public.notifications
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_audit_logs before update on public.audit_logs
  for each row execute procedure private.prevent_tenant_scope_change();
create trigger prevent_scope_change_sync_records before update on public.sync_records
  for each row execute procedure private.prevent_tenant_scope_change();

-- ---------------------------------------------------------------------------
-- Row Level Security: enable on every application table
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.platform_admins enable row level security;
alter table public.businesses enable row level security;
alter table public.branches enable row level security;
alter table public.business_memberships enable row level security;
alter table public.branch_memberships enable row level security;
alter table public.business_invitations enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscription_plan_prices enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_events enable row level security;
alter table public.subscription_payments enable row level security;
alter table public.product_categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.product_batches enable row level security;
alter table public.product_batch_costs enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.purchase_item_costs enable row level security;
alter table public.sales enable row level security;
alter table public.sale_payments enable row level security;
alter table public.sale_items enable row level security;
alter table public.sale_item_allocations enable row level security;
alter table public.sale_financials enable row level security;
alter table public.sale_item_costs enable row level security;
alter table public.debts enable row level security;
alter table public.debt_payments enable row level security;
alter table public.expenses enable row level security;
alter table public.stock_movements enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.sync_records enable row level security;

-- Profiles: a user sees their own profile and profiles of colleagues in shared businesses.
create policy profiles_select_shared on public.profiles
  for select to authenticated using (private.is_platform_admin() or private.can_view_profile(id));
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Platform administrators are provisioned out-of-band; no client-side insert/update policy.
create policy platform_admins_select_admin on public.platform_admins
  for select to authenticated using (user_id = (select auth.uid()) or private.is_platform_admin());

-- Businesses
create policy businesses_select_tenant on public.businesses
  for select to authenticated using (private.is_platform_admin() or private.is_business_member(id));
create policy businesses_insert_platform on public.businesses
  for insert to authenticated with check (private.is_platform_admin());
create policy businesses_update_owner_or_platform on public.businesses
  for update to authenticated using (private.is_platform_admin() or (private.business_can_operate(id) and private.has_business_role(id, array['owner'])))
  with check (private.is_platform_admin() or (private.business_can_operate(id) and private.has_business_role(id, array['owner'])));
create policy businesses_delete_platform on public.businesses
  for delete to authenticated using (private.is_platform_admin());

-- Branches
create policy branches_select_assigned on public.branches
  for select to authenticated using (private.is_platform_admin() or private.can_access_branch(business_id, id));
create policy branches_insert_owner on public.branches
  for insert to authenticated with check (private.is_platform_admin() or private.has_business_role(business_id, array['owner']));
create policy branches_update_assigned_manager on public.branches
  for update to authenticated using (private.is_platform_admin() or (private.business_can_operate(business_id) and private.can_access_branch(business_id, id) and private.has_business_role(business_id, array['owner', 'manager'])))
  with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.can_access_branch(business_id, id) and private.has_business_role(business_id, array['owner', 'manager'])));
create policy branches_delete_owner on public.branches
  for delete to authenticated using (private.is_platform_admin() or private.has_business_role(business_id, array['owner']));

-- Business memberships and branch assignments
create policy memberships_select_self_or_managers on public.business_memberships
  for select to authenticated using (
    user_id = (select auth.uid()) or private.is_platform_admin()
    or private.has_business_role(business_id, array['owner', 'manager'])
  );
create policy memberships_insert_owner on public.business_memberships
  for insert to authenticated with check (
    private.is_platform_admin() or private.has_business_role(business_id, array['owner'])
  );
create policy memberships_update_owner on public.business_memberships
  for update to authenticated using (
    private.is_platform_admin() or private.has_business_role(business_id, array['owner'])
  ) with check (
    private.is_platform_admin() or private.has_business_role(business_id, array['owner'])
  );
create policy memberships_delete_owner on public.business_memberships
  for delete to authenticated using (private.is_platform_admin() or private.has_business_role(business_id, array['owner']));

create policy branch_memberships_select_self_or_managers on public.branch_memberships
  for select to authenticated using (
    user_id = (select auth.uid()) or private.is_platform_admin()
    or (private.has_business_role(business_id, array['owner'])
      or (private.has_business_role(business_id, array['manager']) and private.can_access_branch(business_id, branch_id)))
  );
create policy branch_memberships_insert_managers on public.branch_memberships
  for insert to authenticated with check (
    private.is_platform_admin() or (private.business_can_operate(business_id)
      and private.can_access_branch(business_id, branch_id)
      and (
        private.has_business_role(business_id, array['owner'])
        or (private.has_business_role(business_id, array['manager'])
          and private.user_has_business_role(business_id, user_id, array['staff']))
      ))
  );
create policy branch_memberships_delete_managers on public.branch_memberships
  for delete to authenticated using (
    private.is_platform_admin() or (private.business_can_operate(business_id)
      and private.can_access_branch(business_id, branch_id)
      and (
        private.has_business_role(business_id, array['owner'])
        or (private.has_business_role(business_id, array['manager'])
          and private.user_has_business_role(business_id, user_id, array['staff']))
      ))
  );

create policy invitations_select_managers on public.business_invitations
  for select to authenticated using (private.is_platform_admin() or private.has_business_role(business_id, array['owner', 'manager']));
create policy invitations_insert_managers on public.business_invitations
  for insert to authenticated with check (
    private.is_platform_admin() or (private.business_can_operate(business_id) and (
      private.has_business_role(business_id, array['owner'])
      or (private.has_business_role(business_id, array['manager']) and role = 'staff'
        and branch_id is not null and private.can_access_branch(business_id, branch_id))
    ))
  );
create policy invitations_update_managers on public.business_invitations
  for update to authenticated using (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])))
  with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])));
create policy invitations_delete_owner on public.business_invitations
  for delete to authenticated using (private.is_platform_admin() or private.has_business_role(business_id, array['owner']));

-- Subscription catalogue can be read by unauthenticated visitors; changes are platform-admin only.
create policy plans_read_active on public.subscription_plans
  for select to anon, authenticated using (is_active = true or private.is_platform_admin());
create policy plans_manage_platform on public.subscription_plans
  for all to authenticated using (private.is_platform_admin()) with check (private.is_platform_admin());
create policy plan_prices_read_active on public.subscription_plan_prices
  for select to anon, authenticated using (is_active = true or private.is_platform_admin());
create policy plan_prices_manage_platform on public.subscription_plan_prices
  for all to authenticated using (private.is_platform_admin()) with check (private.is_platform_admin());

create policy subscriptions_select_owner on public.subscriptions
  for select to authenticated using (private.is_platform_admin() or private.has_business_role(business_id, array['owner']));
create policy subscription_events_select_owner on public.subscription_events
  for select to authenticated using (private.is_platform_admin() or private.has_business_role(business_id, array['owner']));
create policy subscription_payments_select_owner on public.subscription_payments
  for select to authenticated using (private.is_platform_admin() or private.has_business_role(business_id, array['owner']));

-- Business-wide catalogue: members may read; managers/owners maintain it.
create policy categories_select_members on public.product_categories
  for select to authenticated using (private.is_platform_admin() or private.is_business_member(business_id));
create policy categories_manage_managers on public.product_categories
  for all to authenticated using (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])))
  with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])));

create policy suppliers_select_members on public.suppliers
  for select to authenticated using (private.is_platform_admin() or private.is_business_member(business_id));
create policy suppliers_manage_managers on public.suppliers
  for all to authenticated using (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])))
  with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])));

create policy customers_select_members on public.customers
  for select to authenticated using (private.is_platform_admin() or private.is_business_member(business_id));
create policy customers_insert_members on public.customers
  for insert to authenticated with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.is_business_member(business_id)));
create policy customers_update_managers on public.customers
  for update to authenticated using (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])))
  with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])));

create policy products_select_members on public.products
  for select to authenticated using (private.is_platform_admin() or private.is_business_member(business_id));
create policy products_manage_managers on public.products
  for all to authenticated using (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])))
  with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.has_business_role(business_id, array['owner', 'manager'])));

-- Operational records are branch-scoped. Sensitive costs and profits are
-- separately protected from staff at the database layer.
-- Sales, purchase receiving, batch changes, debts and stock movements have no
-- direct client write policies in Phase 1; Phase 2 adds atomic trusted RPCs.
create policy batches_select_branch on public.product_batches
  for select to authenticated using (private.is_platform_admin() or private.can_access_branch(business_id, branch_id));
create policy batch_costs_select_managers on public.product_batch_costs
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.product_batches pb
      where pb.business_id = product_batch_costs.business_id and pb.id = product_batch_costs.batch_id
        and private.has_business_role(pb.business_id, array['owner', 'manager'])
        and private.can_access_branch(pb.business_id, pb.branch_id)
    )
  );
create policy batch_costs_manage_managers on public.product_batch_costs
  for all to authenticated using (
    private.is_platform_admin() or (private.business_can_operate(business_id) and exists (
      select 1 from public.product_batches pb
      where pb.business_id = product_batch_costs.business_id and pb.id = product_batch_costs.batch_id
        and private.has_business_role(pb.business_id, array['owner', 'manager'])
        and private.can_access_branch(pb.business_id, pb.branch_id)
    ))
  ) with check (
    private.is_platform_admin() or (private.business_can_operate(business_id) and exists (
      select 1 from public.product_batches pb
      where pb.business_id = product_batch_costs.business_id and pb.id = product_batch_costs.batch_id
        and private.has_business_role(pb.business_id, array['owner', 'manager'])
        and private.can_access_branch(pb.business_id, pb.branch_id)
    ))
  );

create policy purchases_select_branch on public.purchases
  for select to authenticated using (private.is_platform_admin() or private.can_access_branch(business_id, branch_id));
create policy purchase_items_select_members on public.purchase_items
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.purchases p
      where p.business_id = purchase_items.business_id and p.id = purchase_items.purchase_id
        and private.can_access_branch(p.business_id, p.branch_id)
    )
  );
create policy purchase_costs_select_managers on public.purchase_item_costs
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.purchase_items pi
      join public.purchases p on p.business_id = pi.business_id and p.id = pi.purchase_id
      where pi.business_id = purchase_item_costs.business_id and pi.id = purchase_item_costs.purchase_item_id
        and private.has_business_role(p.business_id, array['owner', 'manager'])
        and private.can_access_branch(p.business_id, p.branch_id)
    )
  );
create policy purchase_costs_manage_managers on public.purchase_item_costs
  for all to authenticated using (
    private.is_platform_admin() or (private.business_can_operate(business_id) and exists (
      select 1 from public.purchase_items pi
      join public.purchases p on p.business_id = pi.business_id and p.id = pi.purchase_id
      where pi.business_id = purchase_item_costs.business_id and pi.id = purchase_item_costs.purchase_item_id
        and private.has_business_role(p.business_id, array['owner', 'manager'])
        and private.can_access_branch(p.business_id, p.branch_id)
    ))
  ) with check (
    private.is_platform_admin() or (private.business_can_operate(business_id) and exists (
      select 1 from public.purchase_items pi
      join public.purchases p on p.business_id = pi.business_id and p.id = pi.purchase_id
      where pi.business_id = purchase_item_costs.business_id and pi.id = purchase_item_costs.purchase_item_id
        and private.has_business_role(p.business_id, array['owner', 'manager'])
        and private.can_access_branch(p.business_id, p.branch_id)
    ))
  );

create policy sales_select_branch on public.sales
  for select to authenticated using (private.is_platform_admin() or private.can_access_branch(business_id, branch_id));
create policy sale_payments_select_managers on public.sale_payments
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.sales s
      where s.business_id = sale_payments.business_id and s.id = sale_payments.sale_id
        and private.has_business_role(s.business_id, array['owner', 'manager'])
        and private.can_access_branch(s.business_id, s.branch_id)
    )
  );

create policy sale_items_select_members on public.sale_items
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.sales s
      where s.business_id = sale_items.business_id and s.id = sale_items.sale_id
        and private.can_access_branch(s.business_id, s.branch_id)
    )
  );
create policy sale_allocations_select_members on public.sale_item_allocations
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.sale_items si
      join public.sales s on s.business_id = si.business_id and s.id = si.sale_id
      where si.business_id = sale_item_allocations.business_id
        and si.id = sale_item_allocations.sale_item_id
        and private.can_access_branch(s.business_id, s.branch_id)
    )
  );

create policy sale_financials_select_managers on public.sale_financials
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.sales s
      where s.business_id = sale_financials.business_id and s.id = sale_financials.sale_id
        and private.has_business_role(s.business_id, array['owner', 'manager'])
        and private.can_access_branch(s.business_id, s.branch_id)
    )
  );
create policy sale_item_costs_select_managers on public.sale_item_costs
  for select to authenticated using (
    private.is_platform_admin() or exists (
      select 1 from public.sale_items si
      join public.sales s on s.business_id = si.business_id and s.id = si.sale_id
      where si.business_id = sale_item_costs.business_id and si.id = sale_item_costs.sale_item_id
        and private.has_business_role(s.business_id, array['owner', 'manager'])
        and private.can_access_branch(s.business_id, s.branch_id)
    )
  );

create policy debts_select_managers on public.debts
  for select to authenticated using (private.is_platform_admin() or (private.can_access_branch(business_id, branch_id) and private.has_business_role(business_id, array['owner', 'manager'])));
create policy debt_payments_select_managers on public.debt_payments
  for select to authenticated using (
    private.is_platform_admin() or (
      private.has_business_role(business_id, array['owner', 'manager']) and exists (
        select 1 from public.debts d where d.business_id = debt_payments.business_id
          and d.id = debt_payments.debt_id and private.can_access_branch(d.business_id, d.branch_id)
      )
    )
  );
create policy expenses_select_managers on public.expenses
  for select to authenticated using (private.is_platform_admin() or (private.can_access_branch(business_id, branch_id) and private.has_business_role(business_id, array['owner', 'manager'])));
create policy expenses_manage_managers on public.expenses
  for all to authenticated using (private.is_platform_admin() or (private.business_can_operate(business_id) and private.can_access_branch(business_id, branch_id) and private.has_business_role(business_id, array['owner', 'manager'])))
  with check (private.is_platform_admin() or (private.business_can_operate(business_id) and private.can_access_branch(business_id, branch_id) and private.has_business_role(business_id, array['owner', 'manager'])));

create policy stock_movements_select_branch on public.stock_movements
  for select to authenticated using (private.is_platform_admin() or private.can_access_branch(business_id, branch_id));

create policy notifications_select_recipient_or_branch on public.notifications
  for select to authenticated using (
    private.is_platform_admin() or recipient_user_id = (select auth.uid())
    or (branch_id is not null and private.can_access_branch(business_id, branch_id))
  );
create policy notifications_update_recipient_or_managers on public.notifications
  for update to authenticated using (
    private.is_platform_admin() or recipient_user_id = (select auth.uid())
    or private.has_business_role(business_id, array['owner', 'manager'])
  ) with check (
    private.is_platform_admin() or recipient_user_id = (select auth.uid())
    or private.has_business_role(business_id, array['owner', 'manager'])
  );

create policy audit_logs_select_actor_or_managers on public.audit_logs
  for select to authenticated using (
    private.is_platform_admin() or actor_user_id = (select auth.uid())
    or (business_id is not null and private.has_business_role(business_id, array['owner']))
    or (business_id is not null and branch_id is not null
      and private.has_business_role(business_id, array['manager'])
      and private.can_access_branch(business_id, branch_id))
  );

create policy sync_records_select_actor_or_managers on public.sync_records
  for select to authenticated using (
    private.is_platform_admin() or created_by = (select auth.uid())
    or private.has_business_role(business_id, array['owner', 'manager'])
  );
create policy sync_records_insert_self on public.sync_records
  for insert to authenticated with check (
    created_by = (select auth.uid()) and private.business_can_operate(business_id) and private.can_access_branch(business_id, branch_id)
  );

-- Explicit table grants. RLS remains the actual row/tenant security boundary.
grant select, insert, update, delete on
  public.profiles, public.platform_admins, public.businesses, public.branches,
  public.business_memberships, public.branch_memberships, public.business_invitations,
  public.subscription_plans, public.subscription_plan_prices, public.subscriptions,
  public.subscription_events, public.subscription_payments, public.product_categories,
  public.suppliers, public.customers, public.products, public.product_batches,
  public.product_batch_costs, public.purchases, public.purchase_items,
  public.purchase_item_costs, public.sales, public.sale_items,
  public.sale_payments, public.sale_item_allocations, public.sale_financials, public.sale_item_costs,
  public.debts, public.debt_payments, public.expenses, public.stock_movements,
  public.notifications, public.audit_logs, public.sync_records
  to authenticated;

-- Restrict profile updates to editable contact fields.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_path) on public.profiles to authenticated;

revoke update on public.branches from authenticated;
grant update (name, code, address, phone, is_primary, is_active) on public.branches to authenticated;
revoke update on public.business_memberships from authenticated;
grant update (role, status, invited_by, joined_at) on public.business_memberships to authenticated;
revoke update on public.business_invitations from authenticated;
grant update (status, expires_at, accepted_at) on public.business_invitations to authenticated;

-- Business owners cannot change platform-controlled status, slug or business type.
revoke update on public.businesses from authenticated;
grant update (name, contact_email, contact_phone, address, settings, timezone) on public.businesses to authenticated;

-- Notifications are mutable only through their read marker.
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

grant select on public.subscription_plans, public.subscription_plan_prices to anon;

-- Helpful indexes for common tenant/branch and reporting queries.
create index business_memberships_user_status_idx on public.business_memberships (user_id, status);
create index branch_memberships_user_idx on public.branch_memberships (business_id, user_id);
create index subscriptions_business_status_idx on public.subscriptions (business_id, status);
create index subscription_events_business_created_idx on public.subscription_events (business_id, created_at desc);
create index product_categories_business_idx on public.product_categories (business_id);
create index suppliers_business_name_idx on public.suppliers (business_id, lower(name));
create index products_business_active_idx on public.products (business_id, is_active);
create index purchases_branch_date_idx on public.purchases (business_id, branch_id, purchased_at desc);
create index purchase_items_purchase_idx on public.purchase_items (business_id, purchase_id);
create index sale_items_sale_idx on public.sale_items (business_id, sale_id);
create index sale_payments_sale_date_idx on public.sale_payments (business_id, sale_id, paid_at desc);
create index debts_customer_status_idx on public.debts (business_id, customer_id, status);
create index debt_payments_debt_date_idx on public.debt_payments (business_id, debt_id, paid_at desc);
create index expenses_branch_date_idx on public.expenses (business_id, branch_id, incurred_at desc);

commit;
