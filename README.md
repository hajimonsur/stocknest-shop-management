# StockNest — Shop Management

A React + Vite shop-management application designed for a small retail or health-supplies business. It includes a responsive dashboard, product catalogue, stock management, end-of-day sales, purchases, batch expiry tracking, customer debts and repayments, operating expenses, reports, team roles, CSV exports, and basic offline app-shell caching.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

The production build is written to `dist/`.

## Deploy to Render

1. Create a GitHub repository and upload the contents of this folder.
2. In Render, choose **New + → Static Site** and connect the repository.
3. Use these settings:
   - Build command: `npm install && npm run build`
   - Publish directory: `dist`
4. Create the site. Render will build and publish the React app. Enable automatic deploys from the main branch.

A `render.yaml` Blueprint file is also included.

## Current storage and access behaviour

This presentation build stores data in the browser's `localStorage`. The sample dataset is preloaded so the workspace is populated immediately. Changes persist in the same browser profile on the same device. CSV export is available for products, sales and customer balances.

The role selector in the top bar lets you preview Owner, Trusted manager and Staff views. Owner and Trusted manager can access financial reports; Staff cannot see profit figures or the Reports and Team/Settings navigation. This role selector is for interface preview only and is **not authentication or a security boundary**.

The service worker caches the app shell for basic repeat-visit/offline loading. Browser-local data is not shared across devices and does not synchronise to a central server.

## Before using for a real shop

Connect a backend such as Supabase/PostgreSQL, implement real authentication and server-side role-based permissions, centralise data, add audit logs and backups, and implement conflict-safe offline synchronisation. Do not enter real confidential shop or customer data into this browser-only presentation build.
