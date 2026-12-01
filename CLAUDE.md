@AGENTS.md

# OpenBuild Hub — project rules

Read `docs/MASTER_PROMPT.md` (full spec), `docs/BLUEPRINT.md` (approved plan, overrides the master prompt where they differ), `PROGRESS.md` (status) and `docs/DESIGN_SYSTEM.md` at the start of every session.

## Owner
Beginner programmer on Windows, may write in Roman Urdu — reply in simple English. Pakistan; PKR and JazzCash/Easypaisa matter for anything money-related later.
The platform is for **every kind of software** (desktop, mobile, websites, templates, AI tools, extensions, scripts) — not only "apps". Use "software" in copy.

## Stack
Next.js 16.4 (App Router, Cache Components + Partial Prefetching on, Turbopack) · React 19 · TypeScript strict · Tailwind CSS 4 · Motion for React · Lucide · next-themes · cmdk + Radix Dialog · Playwright (visual QA).
Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an API. Pages reading `params`/`searchParams` need a `<Suspense>` or `loading.tsx` boundary.

## Commands
- `npm run dev` — dev server on http://localhost:3000
- `npm run db:start` (loads supabase/.env, which Supabase CLI 3 doesn't read itself) / `npx supabase stop` — local database (needs Docker Desktop); Studio http://127.0.0.1:54323, test inbox http://127.0.0.1:54324
- `npx supabase test db` — RLS tests · `npx supabase migration new <name>` — new migration (never edit a released one)
- `npx tsc --noEmit` · `npx eslint src` · `npx next build`
- `MSYS_NO_PATHCONV=1 node scripts/shots.mjs <outDir> / /explore` — screenshots (dev server must be running)

## Architecture
- `src/app/*` routes · `src/components/*` UI · `src/lib/types.ts` (shapes mirror the planned DB) · `src/lib/labels.ts` (label keys/structure; words are in the messages)
- Auth: `src/lib/supabase/{server,client}.ts`, `src/proxy.ts` (session refresh), `src/features/auth`, `src/features/profiles`. Authorize with `getClaims()` on the server, never with ids from the browser.
- Strings: next-intl, `src/i18n/messages/en.json` (Urdu file ready). ALL new UI text goes there — never hard-code words in components. Label words: `useLabels()` (components) / `getLabels()` (async pages); message keys can't contain "." (use `licenseKey()`). Check with `node scripts/check-i18n.mjs`.
- `src/lib/data.ts` is the public data layer: software/makers/reviews from Supabase via `src/lib/supabase/public.ts` (signed-out, `"use cache"`, tag `catalog`; call `updateTag(CATALOG_TAG)` after writes). Ideas are sample data until Phase 4. Personal data (drafts, bookmarks, viewer state) uses the cookie client in `src/features/*/queries.ts`, rendered inside `<Suspense>`.
- DB types: `npm run db:types` after every migration. Local sample data: `npx tsx scripts/gen-seed.ts` then `npx supabase db reset` (never push seeds to the cloud).
- Colours: `src/app/tokens.css` (20 brand colours → 60 role tokens). Never write raw hex in components.

## Rules
- If `supabase start` fails with `postgrest:vXX not found`, delete `supabase/.temp/rest-version` (bad version cache written by `supabase link`).
- Never fake completion. Anything not connected yet is shown as disabled with a plain note (downloads, submit, sign-in).
- Never weaken security to make something work. Service-role keys never reach the browser.
- Update `PROGRESS.md` at the end of every phase.
