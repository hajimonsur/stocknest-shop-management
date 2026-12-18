# StockNest SaaS architecture — Phase 1 baseline

## Product and tenancy decisions

- Delivery model: centralised SaaS. One React application and one managed backend serve multiple businesses.
- Tenancy: one `businesses` row per customer organisation. Every business-owned record carries `business_id`.
- Branches: a business may have one or many `branches`. Branch-scoped operational records also carry `branch_id`.
- Business types: general retail first, with `pharmacy` and other retail categories supported by the same core data model.
- Onboarding: public email sign-up is disabled in the local Supabase Auth configuration. The platform administrator manually provisions a business and invites its owner. The production provisioning workflow will be implemented in Phase 2 using a trusted server-side function and the Supabase Admin API.
- Billing: the schema supports monthly and annual prices. No plan names or prices have been hard-coded because commercial pricing has not been agreed.
- Currency/time zone defaults: NGN and Africa/Lagos. Both are stored per business so internationalisation remains possible.

## Runtime architecture

```text
Browser / installed PWA
  └── React + Vite (existing StockNest UI)
        ├── Platform Admin routes (platform administrators only)
        └── Business Workspace routes (owner / manager / staff)
              └── Supabase client (publishable/anon key + user JWT)
                    ├── Supabase Auth
                    ├── PostgREST / Supabase APIs
                    ├── PostgreSQL + Row Level Security
                    ├── Realtime (later phase)
                    ├── Storage (later phase)
                    └── Edge Functions (trusted provisioning and workflows)
```

Render continues to host the Vite static frontend and deploy from GitHub. Supabase hosts the managed backend. Express is intentionally not part of the first implementation: Supabase already supplies the database API, Auth and server-side Edge Functions. A dedicated Node/Express service can be added later if a concrete requirement justifies another service.

## Security boundaries

1. `business_id` is the tenant boundary. It is not accepted as proof of access by itself; PostgreSQL RLS checks the authenticated user's active membership.
2. `branch_id` is the operational scope. Owners can access all branches. Managers and staff must have a `branch_memberships` assignment for the branch.
3. The browser never receives the Supabase service-role key. Only trusted server-side functions may use it.
4. Cost and profit fields are stored separately from staff-readable sales, products and batches. Sale payment amounts, purchase costs, debts and expenses are also separated or restricted. Staff must not be able to retrieve these fields by calling the API directly.
5. Debts, repayments and expenses are owner/manager-only at the database layer.
6. Subscription expiry is designed as read-only access: expired customers can retain access to view/export their historical data, while write policies require a current paid/trial/grace entitlement.
7. Tenant and branch scope identifiers are immutable after insert. Transfers must be explicit stock movements, not edits to `business_id` or `branch_id`.
8. Transactional stock/sales/purchase writes will be implemented as database functions or Edge Functions in Phase 2. Direct writes to the ledger tables are intentionally not enabled in this foundation migration.

## Important workflow design

- A platform admin provisions the business, owner Auth user, owner membership, primary branch and initial subscription.
- An owner invites managers and staff. Managers may invite staff only. Invitation acceptance and membership creation will run server-side in Phase 2.
- An owner automatically has access to all branches. A manager or staff member is assigned to one or more branches.
- Sales and purchases will be posted atomically with their items, batch allocations, stock movements, debt records and audit events. Idempotency keys will prevent duplicate offline submissions.
- Offline transactions will first be stored in IndexedDB. A later sync worker will submit them through trusted transactional endpoints and return processed/conflict/failed outcomes.

## Phase boundaries

### Phase 1 (this package)

Database schema, tenant and branch model, subscription model, profile bootstrap trigger, baseline RLS, indexes, migration configuration and documentation.

### Phase 2

Create the Supabase project, apply and verify this migration, provision the first platform administrator, implement secure manual business onboarding, implement login/invitations and add real membership/branch context to the React app.

### Phase 3

Connect products, batches, purchases, sales, debts, repayments, expenses and reports. Implement atomic database functions and audit events.

### Phase 4

Implement IndexedDB/Dexie offline transactions, idempotent sync, conflict handling and Realtime updates.

### Phase 5

Subscription payment automation, production monitoring, backups/restore drills, security testing and launch readiness.
