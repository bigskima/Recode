# Recode 1.0

Mobile-first bootcamp registration and programme management platform.

## Stack
- React + TypeScript + Vite
- Supabase (Postgres, Auth, Storage, Edge Functions)
- Vercel (hosting and deployments)

## Local development
1. Copy `.env.example` to `.env.local` and set the Supabase publishable/anon key.
2. Install dependencies with `npm install`.
3. Run `npm run dev`.
4. Run `npm run build` before deployment.

Never put a Supabase service-role key in browser environment variables.

## Event
Recode 1.0 · 11 December 2026 · Africa/Lagos.

## Supabase Auth setup

In Supabase Authentication → URL Configuration, set the Site URL to `https://recode-1-0.vercel.app` and add that same URL to the allowed Redirect URLs. The first organiser account must use `emelieokonkwo16@gmail.com`; after confirming the email, sign in once to bootstrap the owner role. Do not share or commit the Supabase service-role key.

## Database migrations

The `supabase/migrations` directory mirrors the applied Recode 1.0 migration history. Use the Supabase CLI against this project for future migration-first schema changes; do not edit production schema outside tracked migrations.
