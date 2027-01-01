# MySpace

MySpace is a React/TanStack Start study dashboard. The app uses Supabase for authentication, database records, and file storage.

## 1. Configure Supabase

1. Create a project at https://supabase.com/dashboard.
2. In **Project Settings → API**, copy the Project URL and publishable/anon key.
3. Copy `.env.example` to `.env` and set:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
   ```

4. In the Supabase SQL Editor, run `supabase/migrations/202612310001_initial_schema.sql`.
5. In **Authentication → URL Configuration**, set the Site URL to your app URL and add these Redirect URLs:
   - `http://localhost:3000/reset-password`
   - `http://localhost:3000/`
   - Your deployed app's `/reset-password` and `/` URLs.
6. In **Authentication → Providers**, enable Email. Configure email confirmation as desired. With confirmation enabled, the app sends a six-digit signup code.
7. To enable Google sign-in, configure the Google OAuth client in Supabase and enable the Google provider. Then set `VITE_ENABLE_GOOGLE_AUTH=true` in `.env`.

## 2. Install and run

```bash
npm install
npm run dev
```

The Vite dev server prints the local URL. Build with `npm run build`.

## Data model

Application entities (courses, tasks, habits, sessions, rewards, settings, and so on) are stored as JSONB records in `public.app_records`. Every row has an `owner_id`, and Row Level Security ensures users can only access their own rows. The app's compatibility adapter retains the existing `localBackend.entities.*` interface so the existing screens do not need a wholesale rewrite.

Files use the `public-files` and `user-files` Supabase Storage buckets. The migration creates the buckets and owner-folder policies.

## Security notes

- Only the Supabase publishable/anon key belongs in the browser environment. Never put a `service_role` key in `VITE_*` variables or client code.
- Authentication and password handling are performed by Supabase Auth; passwords are not stored by MySpace.
- User records are protected by RLS. Review policies before adding any server-side/admin features.
- The generic JSONB entity adapter filters and sorts in the browser after fetching the signed-in user's rows. For very large datasets, migrate frequently queried entities to typed SQL tables and server-side filtering.
- MFA is not yet implemented in this Supabase migration. Email/password sign-in, signup verification (when enabled in Supabase), password reset, and optional Google OAuth are supported.

## Existing local data

The former local-only browser data is not automatically migrated. If you have data in the old browser storage, export it before switching; the new Supabase database starts empty.
