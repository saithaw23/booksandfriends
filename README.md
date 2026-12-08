# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
# Books & Friends Web App

A responsive Vite + React web client for the Books & Friends reading sessions product.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set the Supabase publishable key.
3. Run the app:
   ```bash
   npm run dev
   ```

The existing `.env.local` is local configuration and is ignored by Git.

## Supabase

Apply the SQL files in `../../supabase/migrations/` in filename order, including:

- `20261208184000_initial_schema.sql` — core tables, RLS, RPC functions, and avatar storage policies.
- `20261208195500_private_invite_previews.sql` — backfills profiles for existing Auth users, adds private invite previews and a cross-session progress constraint, and tightens membership/comment policies.
- `20261208200800_api_permissions.sql` — grants the authenticated role explicit PostgREST permissions, still constrained by RLS.

Existing Supabase projects must apply pending migrations in order. The API permissions migration is required for the web app to query these tables through PostgREST.

Enable email confirmation in Supabase Auth before using registration as specified in `SPEC.md`.

## Checks

```bash
npm run lint
npm run build
```
