# StockNest database map

All tables below live in the `public` schema unless stated otherwise. Business-owned tables include `business_id`; branch operations also include `branch_id`.

| Area | Tables | Purpose |
|---|---|---|
| Identity | `profiles`, `platform_admins` | User profile data and your private platform-admin allow-list |
| Tenancy | `businesses`, `branches`, `business_memberships`, `branch_memberships`, `business_invitations` | Customer businesses, branches, user roles, branch assignments and invitations |
| Licensing | `subscription_plans`, `subscription_plan_prices`, `subscriptions`, `subscription_events`, `subscription_payments` | Monthly/annual catalogue, licence periods, history and manual payment records |
| Catalogue | `product_categories`, `products`, `suppliers`, `customers` | Business-wide catalogue and counterparties |
| Inventory | `product_batches`, `product_batch_costs`, `stock_movements` | Batch/expiry/quantity ledger; batch costs are manager-only |
| Purchasing | `purchases`, `purchase_items`, `purchase_item_costs` | Goods received and purchase costs; costs are manager-only |
| Sales | `sales`, `sale_payments`, `sale_items`, `sale_item_allocations`, `sale_financials`, `sale_item_costs` | Sales and FEFO batch allocations; cost/profit tables are manager-only |
| Credit | `debts`, `debt_payments` | Customer balances and repayment history; owner/manager-only |
| Expenses | `expenses` | Operating expenses; owner/manager-only |
| Operations | `notifications`, `audit_logs`, `sync_records` | Alerts, audit trail and offline transaction idempotency/sync outcomes |

## Important modelling choices

- Money in operational tables uses `numeric(14,2)` to avoid floating-point arithmetic. Subscription prices use integer `amount_minor` (kobo for NGN; ₦1 = 100 kobo).
- Quantities use `numeric(14,3)` to support packs, units and fractional measures where appropriate.
- Product selling price is in `products`. Cost price is not: it is stored in `product_batch_costs` so staff cannot query it. Optional `products.attributes` supports industry-specific fields such as pharmacy product details without forcing every retailer to use them.
- Purchase item costs, sale cost totals and profit values are stored in separate tables protected by owner/manager RLS.
- A sale may allocate quantities from multiple batches. This supports first-expiry-first-out (FEFO) and accurate cost-of-goods calculations.
- `stock_movements` is the immutable-style inventory history. The actual quantity balance is held on each batch and must be changed together with a movement inside a transaction.
- `subscription_plan_prices` retains price versions. A price row should be deactivated and a new row created when commercial pricing changes; existing subscriptions keep their referenced price.
- Deleting operational records should generally be avoided. Use statuses, reversals and stock movements to preserve history.

## Roles

- Platform administrator: manages customer businesses, plan catalogue, subscriptions and platform operations. Platform-admin membership is inserted out-of-band, never by public registration.
- Owner: full access to the business and all branches, financial reports, debts, staff and settings.
- Manager: access to assigned branches, operational management and financial reports/debts. Managers may invite staff, not owners or managers.
- Staff: access to assigned branches and operational records. Staff cannot read cost tables, profit tables, debts, repayments or expenses.

## Read-only after expiry

RLS read policies are separate from write-entitlement checks. `private.business_can_operate(business_id)` is required by write policies. This permits the product to retain read/export access after a licence expires while blocking new business changes. Platform suspension (`businesses.status = 'suspended'`) is a separate administrative lock and prevents normal tenant membership access.
