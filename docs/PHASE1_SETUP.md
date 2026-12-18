# Phase 1 setup — Supabase database foundation

## What is included

- `supabase/migrations/20261130130000_initial_multitenant_foundation.sql`
- `supabase/config.toml`
- `supabase/seed.sql`
- `.env.example`
- Architecture and table documentation in `docs/`

The migration is intended for a **new, empty Supabase project**. Do not run it against a database that already contains StockNest tables or customer data without first reviewing the existing schema and migration history.

## Step A — Create a development Supabase project

1. Open https://supabase.com/dashboard and sign in.
2. Create a new project named `stocknest-development` (or another development name).
3. Choose a strong database password and store it in your password manager. Do not paste it into chat or commit it to GitHub.
4. Choose a region close to your first customers (for example, a suitable region in Europe or Africa if available in your Supabase project options).
5. Wait for the database to finish provisioning.
6. Copy the **Project Reference** from the project URL/dashboard. Do not share database passwords or service-role keys.

Use a development project first. Do not connect the live customer-facing Render application to this database yet. In the hosted Supabase Dashboard, also disable public email sign-ups under Authentication settings; the `enable_signup = false` entry in `config.toml` controls the local Supabase stack and should not be assumed to change hosted Auth settings.

## Step B — Install/use the Supabase CLI

From the root of `stocknest-react` in Git Bash or PowerShell:

```bash
npx supabase --version
```

If npm asks to download the CLI, allow it. Then authenticate:

```bash
npx supabase login
```

Link the local project to the development project (replace the placeholder):

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

## Step C — Preview and apply the migration

First inspect what will be applied:

```bash
npx supabase db push --dry-run --remote
```

If the target shown is the `stocknest-development` project and the migration list is correct, apply it:

```bash
npx supabase db push --remote
```

The CLI tracks applied migrations in Supabase's migration history. Keep the migration file in GitHub; do not make untracked schema edits directly in the hosted SQL editor. See the official Supabase migration workflow: https://supabase.com/docs/guides/local-development/database-migrations

## Step D — Verify the schema

Open Supabase Dashboard → SQL Editor and run the contents of `supabase/verify_phase1.sql` (or inspect Tables and confirm the expected tables and RLS flags). The verification query should return no application tables with RLS disabled.

## Step E — Bootstrap your first platform administrator

Do this only after the migration has been applied to the development project.

1. In Supabase Dashboard, open Authentication → Users.
2. Add your own administrator user manually (or use the project's trusted invite workflow).
3. Copy that user's UUID from the Users list.
4. Open SQL Editor and run the following after replacing the UUID with your own Auth user ID:

```sql
insert into public.platform_admins (user_id, role, is_active)
values ('YOUR_AUTH_USER_UUID', 'platform_owner', true)
on conflict (user_id) do update
set role = excluded.role, is_active = true;
```

This is a one-time bootstrap operation. Do not create a public endpoint that lets a browser insert itself into `platform_admins`. Later platform-admin creation must be restricted to an existing platform owner and run through trusted server-side code.

## Step F — Do not connect the frontend yet

Phase 1 does not add the Supabase JavaScript client to React and does not change the existing Render deployment. That is intentional. Phase 2 will add authentication, trusted manual onboarding and the real business/branch context before any live app writes are enabled.

## Security rules

- Never put `service_role` or database credentials in `.env`, React code, Vite `VITE_*` variables or GitHub.
- The browser will eventually use only the Supabase publishable/anon key and a signed-in user's JWT.
- The service-role key is server-only, for trusted Edge Functions or other protected server code.
- Do not create a public sign-up form. Businesses are manually provisioned by the platform administrator.
- Do not apply migrations to production until they have been applied and checked in development.
