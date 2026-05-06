# Supabase migrations

Run migrations in order via **Supabase Dashboard → SQL Editor**.

1. Open https://supabase.com/dashboard/project/_/sql/new
2. Paste the contents of each `.sql` file below, in order
3. Click **Run**

| Order | File | What it does |
|-------|------|--------------|
| 1 | `migrations/0001_profiles.sql` | `profiles` table, `department`/`user_role` enums, auto-profile trigger, RLS |

## After migration 0001

1. Sign in once via the app with `rathnavelkarthi1@gmail.com` — this creates your `profiles` row
2. Run `node scripts/seed-admin.mjs` from `iglp-workspace/` to promote that row to `admin`
