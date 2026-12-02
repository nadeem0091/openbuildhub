# PROGRESS

_Last updated: 2026-12-02_

## Done
- **UI/UX design pass (front end only, sample data)**
  - Next.js 16.4 project, Tailwind 4, Motion, Lucide, next-themes, cmdk/Radix, Playwright.
  - Colour system built on the owner's 20-colour palette → 60 role tokens, dark + light themes (`src/app/tokens.css`).
  - Design language: the "build line" (Idea → Proposals → Building → Beta → Released), glass used sparingly, CSS 3D hero stage, one orchestrated entrance, reduced-motion support. See `docs/DESIGN_SYSTEM.md`.
  - Pages: Home, Explore (type + platform filters, search, grid/list/showcase layouts), Product page (download panel, safety panel, licence in plain words, versions, reviews), Idea Board (clickable pipeline), Idea page (Overview / Proposals / Build room), Building now, Wall of built ideas, Share an idea (live similar-idea check), Publish wizard (4 steps, every software type, draft autosaves in the browser), Makers, Maker profile, Dashboard (sample maker), Safety & scanning, 404.
  - Search overlay (Ctrl K or /): software, ideas, makers, recent searches, keyboard navigation.
  - Phone layout: bottom tab bar, flat hero story, snap carousels. Loading skeletons on detail pages.
  - Visual QA with Playwright screenshots (desktop 1440 + phone 390, both themes); 14 issues found and fixed.
  - Design round 2: type-specific previews (window, phone, website, extension popup, template pages, script terminal, AI chat); Explore collections (built from ideas, works offline, open source, made with AI help, Urdu support); page transitions; layered phone hero; dashboard storage units fixed; maker support link made real; clearer progress rings.
  - Design round 3: pages and hero now visible before JavaScript loads (CSS entrances instead of JS); disabled buttons look disabled; list view columns aligned; product galleries show different screens (main, settings, report); clearer Scanned badge; search focus and phone search rows fixed. New `scripts/shots-states.mjs` screenshots interactive states (search open, list/showcase views, duplicate warning, wizard steps).
  - `tsc`, ESLint and `next build` pass.

## Not connected yet (shown as disabled with a note in the UI)
- Sign-in / accounts (Phase 1) · database (Supabase) · posting ideas, submitting software, votes, reviews
- Screenshot/logo uploads (rest of Phase 3) · notifications, karma ledger (Phase 5) · admin panel (Phase 6)

## In progress
- **Phase 0 blueprint approved** (2026-12-01), all 6 recommended answers accepted: no VirusTotal at launch (ClamAV + MalwareBazaar + human review), openbuildhub.com, Supabase Pro one week before launch, Hetzner 4 GB scanner, Postgres rate limiting, builder auto-select off.
- **Phase 1 (Foundation) — COMPLETE (2026-12-01).** Done-when met: sign up, verify email, log in, edit profile on localhost (automated E2E on desktop + phone). Built:
  - Git repo initialised (nothing committed yet). `.env.example`, `.env.local` and `supabase/.env` (both ignored) with public test values only.
  - Supabase CLI 3.4 + `supabase/config.jsonc`: email confirmation required, 8+ character passwords with letters and digits, Turnstile captcha, localhost redirect URLs, Google provider prepared (off).
  - Migration `20261201000001_foundation.sql`: profiles (auto-created on sign-up, unique username, reserved names), user_roles, follows, platform_settings (all V1 limits as defaults), audit_logs (append-only); RLS on every table; column grants so users can't touch karma/trust/verification/suspension; admin_set_role / admin_update_setting (audited); delete_my_account.
  - pgTAP RLS tests (19 checks) in `supabase/tests/database/`.
  - App: Supabase SSR clients, `src/proxy.ts` session refresh, next-intl (English messages, empty Urdu file), sign-in, sign-up, verify email, forgot/reset password, Google button, auth callback, Settings → Profile and Account & security (change password, sign out everywhere, delete account), header account button.
  - Checked: tsc, ESLint, `next build`, routes respond, screenshots of auth pages, SQL parses with the real Postgres parser.
  - **Verified on the real local database (2026-12-01):** Docker Desktop + WSL installed; `npx supabase start` applied the migration cleanly; `npx supabase test db` → 19/19 RLS tests pass; Playwright E2E (`npm run test:e2e`) → 3/3 pass on desktop and on phone size: sign up → sign-in refused before confirming → confirm via test inbox → edit profile → bad URL rejected → sign out everywhere → settings locked → sign in again; wrong password shows a plain error; signed-out visitors are sent to sign in.
  - Header, footer and phone menu text moved to next-intl.
  - **Cloud database (2026-12-01):** Supabase project `openbuildhub` (ref `segrdurrnodxyenzfjel`, region Mumbai `ap-south-1`, created with "auto-expose new tables" off and "RLS on new tables" on). Foundation migration pushed. Verified: RLS on all 5 tables, the same 8 policies, the same 8 editable profile columns, the same anon grants and 14 settings as local; over the public API a visitor can read profiles and public settings but is refused (42501) reading roles/audit log, calling admin_set_role / admin_update_setting, editing profiles and inserting roles. (pgTAP isn't installed on the cloud on purpose; the test suite runs locally.)
  - Owner decisions: site opens in the light theme on the first visit (visitors can switch, choice remembered); Turnstile bot check OFF until a Cloudflare account exists (email confirmation still required); robots.txt allows all crawlers including AI bots on public pages.
  - Local stack now also has auto-expose off, matching the cloud. Unused local services (analytics, realtime, edge functions) are off to save laptop memory (~1.8 GB → ~0.8 GB); this fixed intermittent sign-up timeouts in E2E runs.
  - **All UI text moved to next-intl** (`src/i18n/messages/en.json`, 19 namespaces). Label words (platforms, trust levels, licences, stages, software types, collections) live under `labels`/`collections`; components read them with `useLabels()` (src/i18n/labels.ts) or `getLabels()` in async pages. Only sample data and user-typed text stay untranslated. `node scripts/check-i18n.mjs` visits 26 pages and reports missing translations/raw keys/console errors: all pass. Home page and Safety page now describe the actual launch checks (ClamAV + MalwareBazaar, no VirusTotal).
  - E2E tests run one at a time (`workers: 1`); 10/10 pass on two consecutive full runs.
  - **Google sign-in (2026-12-01):** Google Cloud project "OpenBuild Hub", OAuth client "OpenBuild Hub web" (Testing mode, owner as test user), redirect URIs for local and cloud. Enabled locally (`supabase/config.jsonc`, keys in ignored `supabase/.env`, loaded by `npm run db:start` because Supabase CLI 3 doesn't read that file) and in the cloud dashboard. Verified: auth settings report google = true locally and in the cloud; E2E test confirms the button reaches accounts.google.com with the app's client ID (desktop + phone); Google shows "Sign in to continue to OpenBuild Hub" with no error. The final sign-in with a real Google account is the owner's own step.
  - Key finding: the VirusTotal public API is not allowed in commercial products/services and is limited to 4/min, 500/day. Recommended: launch with ClamAV + MalwareBazaar + human review and ask VirusTotal for permission.

- **Phase 2 (Software on the real database) — COMPLETE (2026-12-02).** Done-when met: a maker publishes software with an external link and finds it through search (Playwright, `tests/e2e/publish.spec.ts`).
  - Migration `20261202000001_catalog.sql`: categories (14, real), tags, products, product_tags, product_versions, external_links, product_media (for Phase 3), reviews, review_helpful_votes, bookmarks, `profile_stats` view. RLS on all 15 tables (34 policies). Users write content columns only; slug/logo letters/search vector/ratings/counts are computed by the database. `submit_product` checks completeness + "I own this" and publishes directly for moderators/trusted/verified makers (setting `products.link_auto_publish_levels`), otherwise `in_review`. `moderate_product` for moderators (UI in Phase 3). `set_product_tags`. `search_products` (full-text + trigram). Reviews: one per person, not your own software, accounts ≥ 24 h.
  - pgTAP `02_catalog_rls.test.sql` (26 checks) → 45/45 database tests pass.
  - Local sample data: `scripts/gen-seed.ts` → `supabase/seed.sql` (6 sample makers who can sign in locally with `sample-pass-123`, 12 products, reviews). Local only; never pushed.
  - App: `src/lib/data.ts` reads software/makers/reviews from Supabase through a signed-out client with `"use cache"` (tag `catalog`, refreshed by `updateTag` after publish/review/follow); ideas remain sample data until Phase 4. Generated DB types (`npm run db:types`).
  - Publish wizard saves drafts to the account (autosave), picks category/tags/platforms/licence/build/open source, detects link type, submits through the database; result screen. File upload disabled until Phase 3.
  - Software page: real "Get it from …" download link, bookmark, follow maker, write/update/delete your review, mark reviews helpful. Maker profile: follow. Dashboard (signed in): your software with status chips + continue editing, bookmarks.
  - Cloud: migration pushed; cloud matches local (15 tables, all RLS, 34 policies, 14 categories, 0 products). Public-API probe refuses anonymous create/submit/moderate/review/bookmark reads.
  - Checks: tsc, ESLint, `next build`, 45/45 DB tests, 12/12 E2E (2 DB-writing tests run on desktop only), 26-page i18n check.

## Phase 3 preparation (2026-12-02)
- Cloudflare account created. R2 buckets `obh-quarantine`, `obh-approved`, `obh-media` (private; strangers get 400). Token: Object Read & Write on those three buckets only (cannot change bucket settings — by design). Keys in `.env.local`. CORS on `obh-quarantine` and `obh-media` allows PUT/GET/HEAD from http://localhost:3000 only (add the real domain at launch); `obh-approved` has no browser access. Checks: `node scripts/r2-setup.mjs` (write/read/delete + privacy), `node scripts/r2-cors-check.mjs` (browser preflight).
- Turnstile still off (owner can turn it on: BEGINNER_GUIDE / chat steps).

- **Phase 3 (File pipeline) — core working locally (2026-12-02).** Done-when met on the laptop: the EICAR test virus is caught and rejected; a clean file goes through moderator review and downloads byte-for-byte (`tests/e2e/files.spec.ts`). Built:
  - Migration `20261202000002_files.sql` (local only, not pushed yet): product_files (storage key hidden by column grants), scan_jobs (retry with backoff, 3 attempts), file_scan_results, blocked_hashes, downloads (one count per visitor per day, no raw IPs, purged after 30 days); upload limits (type allow-list per kind of software, 500 MB, files per version, uploads per day by trust level, per-user and platform storage quota); `complete_scan` auto-approves clean files only for trusted makers (programs) / contributors (other files), else review; malware → rejected + hash blocked + audit log; `moderate_file`, `moderator_promote_file`; `submit_product`/`moderate_product` understand files; `record_download` only accepts calls signed by the website (HMAC secret in `private.app_secrets`).
  - pgTAP `03_files_rls.test.sql` (26 checks) → 71/71 database tests pass.
  - Upload: publish wizard step 2 uploads straight to the quarantine bucket with a 10-minute signed link, progress bar, live scan status. Fixed a race where autosave and the uploader could create two drafts.
  - Scanner `worker/` (Docker: ClamAV 1.5 + Node worker, read-only container, no privileges): blocklist, size, real file type (magic bytes), archive checks (zip bombs, encrypted entries, unsafe paths, disguised or hidden programs), ClamAV, MalwareBazaar (needs a free key; skipped without), Windows Authenticode (osslsigncode), Android APK signing certificate (v3/v2/v1) with "signer changed" check. Clean approved files are copied to `obh-approved`.
  - Moderator screen `/admin/moderation`: per file real type, SHA-256, signer, every check in plain words; approve/reject/block file; publish / ask for changes / reject software with a note. Local accounts `moderator-team@sample.test`, `new-maker@sample.test`.
  - Downloads: `/api/download/[fileId]` → 302 to a 5-minute private link that always saves as a file; product page download button, "other files" list and a real safety panel (signature, who approved, scan date, SHA-256, each check).
  - Checks: tsc, ESLint, 71/71 DB tests, file pipeline E2E.
  - **Still to do in Phase 3:** screenshots/logo uploads (`obh-media`); APK package name (binary manifest) not read yet; push the files migration to the cloud + set the download secret there (BEGINNER_GUIDE §F3); scanner server: **skipped for now (2026-12-02, owner: no budget for Hetzner)** — until a server exists, file hosting stays switched off online and makers use download links; the scanner runs only on the laptop for testing. Free option to check later: Oracle Cloud Always Free (needs a card only for identity check); MalwareBazaar key (optional, §F2).

## Next
1. **Finish Phase 3:** screenshot/logo uploads, cloud migration push. Scanner server later (no budget yet).
2. **Phase 4:** Idea Board on the real database.
3. At launch (Phase 7): push auth settings to the cloud (site URL, redirect URLs, 8-character passwords — the app already enforces these on its own server), Cloudflare account for R2 storage, domain and the bot check.

## Known issues
- Ideas are still fictional sample data (`src/lib/demo/data.ts`) until Phase 4; software/makers/reviews on the laptop come from the local seed (also fictional). The cloud catalogue is empty until real makers publish.
- To publish straight away on the cloud, the owner should make themselves admin (BEGINNER_GUIDE §D); otherwise submissions wait for review at /admin/moderation.
- No category filter in the Explore UI yet (data supports it). Descriptions render as plain paragraphs (no Markdown yet).
- Urdu: `src/i18n/messages/ur.json` is empty; translating it and adding a language switch (with right-to-left layout) is a later step.
- Product screenshots are drawn placeholders until real uploads exist.
- Code is on GitHub: https://github.com/nadeem0091/openbuildhub (private).
