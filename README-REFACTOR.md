# StockNest component refactor

This is a component-based restructuring of the existing application. Business logic and UI behavior were moved without intentionally changing the workflows.

## Files
- `src/App.jsx`: tiny application entry point.
- `src/app/StockNestApp.jsx`: authentication/session orchestration and shop workspace composition.
- `src/pages/LoginScreen.jsx`: login screen.
- `src/pages/PlatformAdminScreen.jsx`: Platform Admin experience.
- `src/components/AppModal.jsx`: operational create/edit modals.
- `src/components/UI.jsx`: reusable UI primitives.
- `src/utils/appData.js`: shared dates, formatting, navigation and empty initial data.

## Apply
Copy the contents of this `src` folder into your project's existing `src` folder, replacing `App.jsx` and adding the folders/files. Keep your existing `src/lib/auth.js` and `src/lib/supabase.js`. Do not replace `.env.local`.
