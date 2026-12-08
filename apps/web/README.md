# Books & Friends

Books & Friends helps people read a book together. Members create one-book reading sessions, track chapter progress, and discuss the book in a shared thread with emoji reactions.

This directory contains the responsive web app and its Supabase database migrations. The product is currently delivered as a web application.

## Tech stack

- React, TypeScript, and Vite
- Supabase Auth, Postgres, Row Level Security, and Storage

## Run locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add the Supabase project URL and publishable key.
3. Start the development server:
   ```bash
   npm run dev
   ```

Keep `.env.local` and all secret/service-role keys out of Git.

## Supabase setup

Apply the SQL files in `../../supabase/migrations/` in filename order:

1. `20261208184000_initial_schema.sql` — core tables, RLS policies, RPC functions, and avatar storage.
2. `20261208195500_private_invite_previews.sql` — profile backfill, private invite previews, and additional integrity/access policies.
3. `20261208200800_api_permissions.sql` — explicit PostgREST permissions for authenticated users, still restricted by RLS.

Enable email confirmation in Supabase Auth to match the product requirements.

## Checks

```bash
npm run lint
npm run build
```
