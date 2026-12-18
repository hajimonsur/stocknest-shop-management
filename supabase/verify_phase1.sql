-- Run in Supabase SQL Editor after applying the Phase 1 migration.
-- Expected: all listed application tables appear with row_security = true.
select
  c.relname as table_name,
  c.relrowsecurity as row_level_security_enabled,
  c.relforcerowsecurity as row_level_security_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in (
    'profiles', 'platform_admins', 'businesses', 'branches',
    'business_memberships', 'branch_memberships', 'business_invitations',
    'subscription_plans', 'subscription_plan_prices', 'subscriptions',
    'subscription_events', 'subscription_payments', 'product_categories',
    'suppliers', 'customers', 'products', 'product_batches',
    'product_batch_costs', 'purchases', 'purchase_items', 'purchase_item_costs',
    'sales', 'sale_payments', 'sale_items', 'sale_item_allocations', 'sale_financials',
    'sale_item_costs', 'debts', 'debt_payments', 'expenses', 'stock_movements',
    'notifications', 'audit_logs', 'sync_records'
  )
order by c.relname;

-- This query should return zero rows once the migration is applied correctly.
select c.relname as tables_missing_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in (
    'profiles', 'platform_admins', 'businesses', 'branches',
    'business_memberships', 'branch_memberships', 'business_invitations',
    'subscription_plans', 'subscription_plan_prices', 'subscriptions',
    'subscription_events', 'subscription_payments', 'product_categories',
    'suppliers', 'customers', 'products', 'product_batches',
    'product_batch_costs', 'purchases', 'purchase_items', 'purchase_item_costs',
    'sales', 'sale_payments', 'sale_items', 'sale_item_allocations', 'sale_financials',
    'sale_item_costs', 'debts', 'debt_payments', 'expenses', 'stock_movements',
    'notifications', 'audit_logs', 'sync_records'
  )
  and not c.relrowsecurity;

-- Confirm the Auth profile bootstrap trigger exists.
select trigger_name, event_object_schema, event_object_table
from information_schema.triggers
where trigger_schema = 'auth'
  and event_object_table = 'users'
  and trigger_name = 'on_auth_user_created';
