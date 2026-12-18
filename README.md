# StockNest — Shop Management

A React + Vite shop-management application. The current Render deployment is the presentation frontend and still uses browser-local storage. Phase 1 adds the centralised multi-tenant Supabase/PostgreSQL foundation without changing the deployed UI.

## Run the frontend locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

## Build the frontend

```bash
npm run build
npm run preview
```

The production build is written to `dist/`.

## Render deployment

Create a Render Static Site connected to GitHub:

- Build command: `npm install && npm run build`
- Publish directory: `dist`

## Current frontend status

The existing presentation frontend stores data in browser `localStorage`. It is not yet a shared multi-user system and its role selector is only a UI preview. Do not use it for real confidential business records until Phase 2 authentication and backend integration are complete.

## Backend foundation — Phase 1

The `supabase/` directory contains the initial multi-tenant PostgreSQL migration, Supabase CLI config and verification SQL. Read:

- `docs/SAAS_ARCHITECTURE.md`
- `docs/DATABASE_TABLES.md`
- `docs/PHASE1_SETUP.md`

The migration is designed for a **new, empty development Supabase project**. It has not been applied to a live project. Preview it with `npx supabase db push --dry-run --remote` before applying it with `npx supabase db push --remote`.

No Supabase credentials are included. Never put a service-role key or database password in the frontend or GitHub.
