# Books & Friends

Books & Friends is a shared reading app where people create one-book sessions, track chapter progress, and discuss what they are reading together.

## Project layout

- `apps/web/` — responsive React, TypeScript, and Vite web app.
- `supabase/` — database migrations, access policies, and backend functions.
- `SPEC.md` — product requirements and current implementation context.
- `apps/mobile/` — planned Expo app; not implemented yet.

## Get started

See [apps/web/README.md](apps/web/README.md) for local setup, Supabase configuration, and checks. Apply the migrations in `supabase/migrations/` in filename order before using the app with Supabase.

Do not commit local environment files or Supabase secret/service-role keys.
