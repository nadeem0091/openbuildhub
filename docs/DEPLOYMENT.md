# OpenBuild Hub — Deployment (free launch)

Owner decision (2 Dec 2026): no budget for a domain or servers yet. The site launches on free plans only.
Beginner step-by-step instructions are in `docs/BEGINNER_GUIDE.md` §G. This file is the technical overview.

## What runs where

| Part | Service (free plan) | Notes |
|---|---|---|
| Website (Next.js 16) | **Vercel Hobby** → `https://openbuildhub.vercel.app` | Hobby is for non-commercial use; OpenBuild Hub is free with no ads, so that fits. Set the function region to **Mumbai (bom1)**, next to the database. |
| Database + sign-in | **Supabase Free**, project `openbuildhub` (Mumbai) | 500 MB database. A free project **pauses after 7 days without activity**; opening the site counts as activity. No downloadable backups on Free → run `node scripts/backup.mjs` weekly. |
| Files | **Cloudflare R2** (`obh-quarantine`, `obh-approved`, `obh-media`) | 10 GB free. File hosting stays **off** online (`files.hosting_enabled = false`) until a scanner server exists. |
| Scanner | `worker/` (Docker: ClamAV + Node) | Not deployed (no server budget). Runs on the laptop for testing only. |
| Email (sign-up, password reset) | Supabase Auth + a free SMTP sender (Brevo free plan, or Gmail with an app password) | Supabase's built-in sender is for testing only. Without a domain, mails come from a personal address and may land in spam. |

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://openbuildhub.vercel.app` (or the address Vercel gives) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → API Keys → publishable key |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Same values as `.env.local` |
| `DOWNLOAD_SECRET` | A new long random value, **also** stored in the database (`private.app_secrets`, name `download_signing`) — signs downloads and legal requests |

Never put the Supabase **service-role** key in Vercel. Only the scanner (`worker/.env`) uses it.
Turnstile keys stay empty until the owner decides to turn the bot check on.

## Database

```text
npx supabase login                 # once, opens the browser
npx supabase link --project-ref <ref>
npx supabase db push --dry-run     # shows which migrations will run
npx supabase db push               # never with --include-seed (seed = fictional local data)
```

After the push, in the Supabase SQL editor:
1. `insert into private.app_secrets (name, value) values ('download_signing', '<same value as DOWNLOAD_SECRET>');`
2. Make the owner admin: `insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = '<owner email>';`

Auth settings (Supabase → Authentication → URL Configuration): Site URL = the Vercel address; add `<site>/auth/callback**` to Redirect URLs (the `**` is needed: the site adds `?next=…`).

## Security

- Headers (in `next.config.ts`): Content-Security-Policy (no nonces, so the page cache keeps working; inline scripts allowed, everything else locked to the site, Supabase and R2), HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy.
- Every write goes through Row Level Security or a security-definer function; the 166 pgTAP checks (`npx supabase test db`) cover them.
- Downloads and legal requests are signed with `DOWNLOAD_SECRET`; raw IP addresses are never stored.
- `npm audit --omit=dev`: 0 known vulnerabilities (2 Dec 2026).
- Known trade-offs: Turnstile bot check off (owner decision); file hosting off; legal texts not yet reviewed by a lawyer (a notice says so on each legal page — set `LEGAL_REVIEWED = true` in `src/components/legal-page.tsx` after review).

## Updating the live site

Push to `main` on GitHub → Vercel builds and publishes automatically. Database changes: write a new migration, test locally (`npx supabase db reset && npx supabase test db`), then `npx supabase db push`.

## Later (when there is budget)

Domain (then: Vercel domain, Supabase Site URL, R2 CORS, sender email on the domain), Supabase Pro (backups, no pausing), a 4 GB server for the scanner (then set `files.hosting_enabled` to on in Admin → Settings), Sentry for error reports.
