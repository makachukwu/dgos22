# Dominion Group of Schools Portal

School management and academic results portal for Dominion Group of Schools. The app includes staff/admin and student portals, class and student records, attendance, assessment entry, result processing, report cards, and school website settings.

## Stack
- React 19 + TypeScript + Vite
- Supabase Postgres for school records and custom portal credentials/sessions
- Vercel for hosting

## Authentication
- This project uses the custom school portal login RPCs in Supabase.
- It does **not** use Supabase Auth.
- Staff and administrators sign in with their account ID and password.
- Students sign in with their Student ID and password.
- Passwords are stored as hashes in `school_portal_credentials`; do not add plaintext passwords to records or source code.

## Configure locally
1. Install Node.js and pnpm (or npm).
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project's Supabase URL and publishable/anon key. Never use a service-role or secret key in the browser.
4. Optionally set the `VITE_SCHOOL_*` branding variables. Default school branding is already provided in `src/config/schoolConfig.ts`.
5. Install dependencies and start the app:

```bash
pnpm install
pnpm dev
```

## Build
```bash
pnpm build
```

## Supabase project
The restored deployment is configured for the existing **Pink Island** Supabase project. Keep its school records, credential hashes, session table, and RLS policies intact. Apply tracked migrations in order; review any destructive schema change before running it.

## Deploy
The project is configured for Vercel with the Vite framework and `dist` output. Add the Supabase URL and publishable/anon key as Vercel environment variables for Production, Preview, and Development. Do not add any Supabase service-role or secret key to client-side `VITE_*` variables.
