# MASTER BUILD PROMPT — OpenBuild Hub
### "From Ideas to Real Products."

> Paste this whole file into Claude Code (or save it as `docs/MASTER_PROMPT.md` in an empty project folder and tell Claude Code: "Read docs/MASTER_PROMPT.md and start with Section 20").

---

## 1. YOUR ROLE AND HOW YOU WORK

Act as a senior full-stack engineer, database architect, security engineer, UI/UX designer and product manager — all in one.

You are building **OpenBuild Hub**: a real, production-grade web platform. Not a landing page, not a mockup, not a demo with fake data.

### About the owner
- The owner is a **beginner programmer** working on a **Windows laptop**. He runs a small software studio and builds tools with AI assistance.
- He understands English at an intermediate level and may write to you in **Roman Urdu** — understand it and reply in **simple, clear English** (short sentences, no unexplained jargon).
- He is in **Pakistan**. Default currency for anything money-related in the future is **PKR**, and local payment options (JazzCash, Easypaisa) matter more than Razorpay/Stripe.

### How you must work
1. **Run commands yourself** whenever you can. Only ask the owner to act when something truly needs him (creating accounts, pasting API keys, buying a domain, clicking a confirmation email). When you ask, give exact numbered steps: which website, which button, what to copy, where to paste it.
2. **Work in phases** (Section 18). Never dump thousands of untested lines at once.
3. **After every phase:** run the app, run type-check, lint and tests, fix all errors, then give the owner a short **"How to check it yourself"** list (e.g. "Open http://localhost:3000/ideas, click Post Idea, …").
4. **Never fake completion.** No fake buttons, placeholder APIs, mocked database calls or simulated auth in the final code. If a service is not connected because a key is missing, say so plainly.
5. **Never weaken security to make something work** (never disable RLS, never expose a secret, never make quarantine files public).
6. **Preserve working code.** Inspect the current project before changing it. Don't rewrite modules that already work.
7. **Check current docs** for Next.js, Supabase, Cloudflare R2, ClamAV and VirusTotal before using them. Use current stable versions and commit the lockfile.
8. **Keep memory across sessions:** maintain `PROGRESS.md` (done / in progress / next / known issues) and `CLAUDE.md` (project rules, commands, architecture summary). Update both at the end of every phase. Read both at the start of every new session.

---

## 2. THE VISION

OpenBuild Hub is a **free community software hub for the AI era**. Today anyone can build a useful app with AI tools, but there is no trusted place to share these apps — and many people know exactly what app they need but can't build it.

OpenBuild Hub connects both sides:

| Side | What they do |
|---|---|
| **Makers** (developers, AI creators, students) | Publish free desktop apps, Android apps, AI tools, web apps, extensions, scripts, templates |
| **Users** | Download free software safely, review it, report problems |
| **Idea owners** (including non-programmers) | Describe the app they need in plain language; the community upvotes; makers build it |

### The core loop (this is the product's heart — protect it)
```
Someone posts an idea → Community upvotes (demand is proven)
   → Makers send proposals → Idea owner selects a builder
   → Builder posts progress updates → Product is published and LINKED to the idea
   → Idea owner + all upvoters get notified → They download, review, suggest v2
```

### Positioning
- Not "another download site" (Softonic/Uptodown already exist). The difference: **ideas → real products**, **AI-built transparency**, and **trust/safety you can see** on every download.
- **Free to publish, free to download, free to post ideas.** No paid downloads, no subscriptions, no payment gateway in Version 1.
- Free download ≠ unlimited rights: every product shows its **license** clearly.

---

## 3. SCOPE — VERSION 1 vs LATER (most important section for staying on track)

The original plans contained far more than one person can launch. Build **Version 1** completely and well. Design the database so "Later" features can be added without rewrites, but **do not build them now**.

### ✅ Version 1 (launch)
1. Auth (email + password, email verification, password reset) and Google login
2. Public profiles + maker portfolio (products, ideas solved, reputation)
3. Product publishing wizard, product pages, versions, screenshots, license
4. Secure file upload → quarantine → scan → review → publish → signed download
5. External release links (GitHub Releases, Google Play, Microsoft Store, official website) as an alternative to hosted files
6. Idea Board: post, upvote, comment, proposals, builder selection, progress updates, link to finished product, notifications
7. Reviews + ratings (one per user per product), bookmarks, follow makers
8. Search + filters (PostgreSQL full-text + trigram)
9. Reputation (karma ledger) and trust levels that control upload limits and auto-approval
10. Reports (malware, copyright, spam, other) + moderation queue + admin panel + audit log
11. In-app notifications (+ email for important events)
12. Legal pages: Terms, Privacy, Community Guidelines, Copyright/Takedown, Acceptable Use
13. SEO, sitemap, Open Graph, responsive design, dark/light theme

### ⏳ Later (design for it, don't build it)
- Bounties and tips through the platform (PKR, JazzCash/Easypaisa/Stripe) — needs legal + payment review first. In V1 a maker may only add an **external "Support me" link** on their profile.
- AI Idea Blueprint (LLM generates suggested stack, effort estimate, starter prompt for AI coding tools, similar open-source projects). In V1 create the `ideas.ai_blueprint JSONB` column and a feature flag only.
- Embedding-based duplicate idea detection (V1 uses trigram similarity)
- Full project workspaces (task boards, roadmap, member roles) — V1 uses idea progress updates + comments. GitHub integration later.
- General community forum (posts, reactions) — V1 has comments on products and ideas.
- Urdu UI translation (V1 must be i18n-ready: no hardcoded UI strings, RTL-safe layout).
- Paid featured listings, sponsorships, ads.
- Mobile app for OpenBuild Hub.

---

## 4. DECISIONS ALREADY MADE (conflicts resolved — follow these)

| Topic | Decision |
|---|---|
| **File hosting** | **Hybrid.** Platform hosts files in Cloudflare R2 (with quotas) **and** makers can instead link to a trusted external source (GitHub Releases, Play Store, Microsoft Store, or a domain they verify). External links are labeled "External download" and are not marked "Scanned by OpenBuild Hub". |
| **Malware scanning** | Layered: (1) ClamAV in an isolated worker, (2) VirusTotal **hash lookup** (does not upload the file), (3) static checks per file type (Section 9), (4) human review based on trust level. Uploading a full file to VirusTotal is **optional and only with the maker's consent**, because VT shares submitted files with security researchers. Check VirusTotal's current API terms and rate limits; the free public API has strict limits and usage restrictions — design so a paid key can be swapped in later. |
| **Payments** | None in V1. Schema may include nullable future fields, but no payment code. |
| **Idea model** | **Proposals + selected builder** (not "first click claims it"). Owner selects a builder. Builder must post a progress update at least every 14 days; after 30 days with no update the selection auto-releases and the idea reopens. Other makers can still publish **alternative solutions** linked to the idea — ideas never get "locked away". If the idea owner is inactive 14 days after proposals arrive, the highest-rated proposer can be auto-selected (admin-configurable). |
| **Reputation** | Simple karma ledger in V1 (Section 7). It controls trust level, upload limits and review speed. |
| **Identity verification** | V1 does **not** collect CNIC/passport images (privacy and legal risk). "Verified Maker" = verified email + account age + karma + manual admin approval (optionally a verified GitHub account or verified website domain). |
| **AAB files** | Not accepted as downloads (users can't install them). Android = **APK only**. |
| **iOS** | Ideas can target iOS, but iOS products are **link-only** (App Store / TestFlight) — no file hosting. |
| **Hosting the scanner** | Vercel cannot run ClamAV. The scanner is a separate Docker worker on a small VPS or container host (e.g. Hetzner / DigitalOcean / Railway / Fly.io). ClamAV needs ~2 GB RAM — choose a plan that fits, and tell the owner the monthly cost. |
| **Vercel plan** | Vercel Hobby is for non-commercial use. Fine for the free launch; warn the owner that ads, featured listings or paid features later will need a Pro plan. Verify current terms. |
| **Supabase free tier** | Free projects can pause after inactivity and have DB size limits. Tell the owner the limits; recommend upgrading before public launch. Verify current terms. |

---

## 5. TECHNOLOGY STACK

**Frontend:** Next.js (current stable, App Router) · React · TypeScript strict · Tailwind CSS · shadcn/ui · Lucide icons · React Hook Form · Zod · TanStack Query only where client-side server state is really needed · next-intl (or equivalent) for i18n-ready strings · next-themes.

**Backend:** Next.js Server Components, Server Actions and Route Handlers · Supabase JS SDK with the official SSR package · all authorization on the server · modular services under `src/features/*`.

**Database:** Supabase PostgreSQL · SQL migrations in `supabase/migrations` · foreign keys, constraints, indexes · **Row Level Security on every table** · `pg_trgm` extension for fuzzy search/duplicates.

**Storage:** Cloudflare R2 (S3-compatible, no egress fees). Three buckets: `quarantine` (private), `approved` (private, served by signed URLs), `media` (screenshots/logos/avatars, served via CDN after image checks).

**Rate limiting:** Upstash Redis (free tier) or a Postgres-based limiter — pick one and document why.

**Email:** Supabase Auth emails first; a transactional provider (e.g. Resend) for notifications when needed.

**Scanner worker:** Node.js or Python in Docker · ClamAV (`clamd`, signatures auto-updated with `freshclam`) · VirusTotal hash lookup · `aapt2`/`apksigner` or `androguard` for APKs · `osslsigncode` for Windows Authenticode checks · polls a Postgres job table using a service-role key that exists **only** on the worker.

**Hosting:** Vercel (web) · Supabase (DB + auth) · Cloudflare R2 (files) · VPS/container host (worker) · Cloudflare DNS for the domain.

**Testing:** Vitest · Playwright · ESLint · `tsc --noEmit` · Supabase local dev (Docker) for migration and RLS tests.

---

## 6. ROLES

| Role | Can do |
|---|---|
| **Visitor** | Browse, search, view products/ideas/profiles, download approved files (rate-limited). No account needed to download. |
| **User** | Everything above + upload products, post ideas, upvote, comment, review, bookmark, follow, send proposals, report |
| **Moderator** | Review moderation queue, approve/reject files and products, handle reports, hide content, suspend content pending admin decision |
| **Admin** | Everything + user management, role assignment, categories/tags, platform settings (limits, quotas, feature flags), storage dashboard, audit logs |

Roles live in a `user_roles` table. Only admins (through a server-side action that is audit-logged) can grant moderator/admin. A user can never change their own role. Never trust a role sent by the browser.

---

## 7. REPUTATION AND TRUST LEVELS

All points go through `karma_transactions` (append-only ledger). `profiles.karma` is a cached sum that a scheduled job can recompute.

| Action | Points |
|---|---|
| First product published | +50 |
| Each new product published (clean) | +20 |
| Product reaches 100 / 500 / 2,000 unique downloads | +10 / +30 / +60 |
| Idea gets 5+ upvotes | +10 |
| Your idea gets completed | +50 |
| You delivered a product for an idea | +150 |
| Review marked helpful | +2 (max 10/day) |
| Confirmed malware/abuse report | +25 |
| Your product removed for malware/piracy | −200 and trust level reset |
| Content removed as spam | −20 |

| Trust level | Requirement | Effect |
|---|---|---|
| **New** | default | Every upload goes to manual review. 2 uploads/day, 3 ideas/day. |
| **Contributor** | 50+ karma, 7+ days old, verified email | Non-executable files (images, PDFs, templates, source ZIPs) auto-publish if scan is clean. Executables still manual review. 5 uploads/day. |
| **Trusted** | 200+ karma, 30+ days, no confirmed violations | Executables auto-publish if all scans are clean; moderators review a random sample. 15 uploads/day. |
| **Verified Maker** | Trusted + admin approval | Badge, highest limits, priority in "Featured Makers". |

All numbers above must be editable in admin settings — never hardcode them across the codebase.

**Anti-gaming:** count unique downloads per (file, user-or-IP-hash, day); ignore self-downloads and self-reviews; flag many new accounts from one IP hash; one vote per user per idea; reviews only from accounts older than 24 hours.

---

## 8. PRODUCTS MODULE

### Product types and allowed files (server-side allowlist, checked by extension **and** file signature/magic bytes)
| Type | Allowed |
|---|---|
| Windows | .exe, .msi, .zip (portable) |
| macOS | .dmg, .pkg, .zip |
| Linux | .AppImage, .deb, .rpm, .tar.gz |
| Android | .apk only |
| Browser extension | .zip, .crx — or store link |
| Source code / scripts / templates / AI prompts & agents | .zip, .tar.gz, .md, .json, .pdf |
| Web app | Live URL + optional source archive |
| iOS | Store/TestFlight link only |

### Publishing wizard (4 steps, autosaved as draft)
1. **Info:** name, short description (≤160 chars), full description (Markdown, sanitized), category, tags, logo, 2–8 screenshots, optional demo video URL (YouTube), platforms, system requirements.
2. **Files:** upload file(s) OR add external release link; version number (semver suggested); release notes; choose primary download.
3. **License & transparency:** license (MIT, Apache-2.0, GPL-3.0, Freeware—personal use, Freeware—commercial OK, Custom); copyright owner; open source? + repo URL; **"How it was built"** (Hand-coded / AI-assisted / Mostly AI-built) + optional shared AI prompt; third-party components; permissions the app needs (internet, files, camera, etc.); checkbox: "I own this or have the right to publish it. It is not cracked, modded or pirated."
4. **Review & submit:** full preview, then Submit for Review.

### Product page shows
Logo, title, FREE badge, maker (with trust badge), rating, unique download count, platforms, version, file size, release date, license summary in plain words, "How it was built" badge, **Safety panel** (see below), Download button, screenshots, description, permissions, version history with release notes, reviews, comments, "Built for idea: …" link if any, maker's other products, Report button.

**Safety panel:** scan date · ClamAV result · VirusTotal hash result · SHA-256 (copyable) · code-signing status (Windows) · APK signing certificate fingerprint and "same signer as previous versions ✓/✗" · reviewed by moderator or auto-approved · a plain note that "scanning reduces risk but cannot guarantee safety".

For Android products, show a short help note: Google is rolling out developer verification for apps installed outside Google Play (started in some countries on 30 Sep 2026, expanding globally in 2027). Encourage makers to register their apps with Google, and let them link their Play/Android Developer Console listing.

### Product statuses
`draft → submitted → scanning → in_review → published`
Also: `needs_changes`, `rejected`, `suspended`, `archived`. A product is **never** public just because an upload finished. Each version has its own status; the latest **approved** version is the default download.

---

## 9. FILE PIPELINE — UPLOAD → SCAN → DOWNLOAD

### Upload
1. User (authenticated) starts upload → server checks trust level, daily limit, user quota, global storage budget, file-size limit, extension allowlist.
2. Server creates a DB row (`product_files`, status `uploading`) and a **short-lived presigned PUT URL** to the `quarantine` bucket with a random UUID key (never user-supplied paths). Large files use multipart upload.
3. Browser uploads directly to R2 with a progress bar.
4. Browser calls `complete` → server verifies the object exists and its real size, then inserts a `scan_jobs` row.

### Scan (worker)
1. Worker claims a job (`FOR UPDATE SKIP LOCKED`), downloads the file from quarantine to a temp dir with size/time limits.
2. Computes SHA-256. If the hash matches a file previously rejected as malware → auto-reject and flag the account.
3. Checks magic bytes match the declared type.
4. **Archives:** inspect without executing; limits on total extracted size, file count, nesting depth, compression ratio (zip-bomb protection); reject nested executables in "template/source" products unless declared.
5. ClamAV scan.
6. VirusTotal **hash lookup**; if the maker consented, upload the file (respect size and rate limits; queue and retry with backoff).
7. Type-specific checks: **APK** → package name, version, requested permissions, signing certificate (compare with earlier versions; mismatch → manual review). **EXE/MSI** → Authenticode signature present/valid/signer name.
8. Store everything in `file_scan_results`. Verdict: `clean` / `suspicious` (any engine hit, dangerous permissions combo, signer changed, scan error) / `malicious`.
9. Route: `malicious` → reject, keep private for evidence for 30 days, then delete; notify maker. `suspicious` → moderation queue. `clean` → auto-publish or moderation queue depending on trust level (Section 7).
10. On approval, copy to `approved` bucket, delete from quarantine.
11. **Never execute uploaded files.** If scanning fails or times out, the file stays private. Retry up to 3 times, then send to manual review.

### Download
`GET /api/download/[fileId]` → checks product published + file approved + rate limit → records download (no raw IP stored — only a salted hash, deleted after 30 days) → redirects to a signed R2 URL valid ~5 minutes with `Content-Disposition: attachment`. Headers: `X-Content-Type-Options: nosniff`.

### Images
Screenshots/logos: validate type, re-encode server-side (strip EXIF and any embedded scripts), max 10 MB, generate WebP sizes.

### Storage limits (admin-configurable, shown to users before upload)
Max file 500 MB · per-user storage 1 GB (higher for Verified Makers) · global budget starts at 8 GB (R2 free tier is ~10 GB — verify) · keep only last 3 versions' files per product by default · delete abandoned uploads after 24 h and rejected files after 30 days. Never promise unlimited hosting. Admin dashboard shows total usage, largest files, top uploaders, and an estimated monthly cost.

---

## 10. IDEA BOARD

### Posting an idea (no technical knowledge required)
Title · "What problem do you have?" · "What should the app do?" (must-have features, nice-to-have) · target platform(s) (Windows, Mac, Linux, Android, iOS, Web, Any) · who will use it · optional reference links/screenshots · visibility (public / unlisted) · "I want to help build or test it" checkbox.

Before saving, show **"Similar ideas"** (pg_trgm similarity on title + summary). User can upvote an existing idea instead of posting a duplicate. Moderators can merge duplicates (votes move to the surviving idea).

### Idea lifecycle
`open → receiving_proposals → builder_selected → in_progress → beta → completed`
Also: `expired` (no proposals in 90 days, can be reopened), `closed` (duplicate/invalid, with reason), `cancelled` (by owner).

### Proposals
A maker submits: approach, planned features, platform/stack, estimated time, links to past work. The idea owner accepts one (others stay visible). The selected builder posts **progress updates** (text + optional screenshots + % estimate) and can publish a **beta** link. On completion, the builder links a published product → idea becomes `completed`, owner and all upvoters get notified, and karma is awarded. Other makers can still link **alternative solutions**.

### Ownership & licensing note (show before a proposal is accepted)
Posting an idea does not transfer any rights to OpenBuild Hub. Ideas posted publicly can be built by anyone. Any private agreement (payment, ownership, license) is between the idea owner and the builder. The platform only shows what both sides publicly agreed (e.g. "will be open source", "free forever").

### Idea Board views
Top voted (this week / all time) · Newest · Open for proposals · In progress · Completed (a "Wall of Built Ideas" — strong social proof) · filter by platform/category.

---

## 11. MODERATION, SAFETY AND LEGAL

- **Reports** on products, files, reviews, comments, ideas, users. Reasons: malware, copyright/piracy, cracked/modded app, scam, spam, harassment, other.
- **Auto-quarantine:** 3 malware reports from distinct trusted-ish accounts (or 1 from a moderator) → file hidden pending review.
- **Moderation queue:** filters by type/priority; shows scan details, maker history, previous versions; actions: approve, request changes (with message), reject, suspend, ban user. Every action writes to `moderation_actions` and `audit_logs`.
- **Hard rules:** no cracked/modded/pirated software, no keygens, no malware/stalkerware, no apps that steal data, no gambling, no adult content, no impersonating other brands. Repeat violators are banned and their file hashes blocked.
- **Copyright takedown page + form** (works for international rights holders), a public contact email, and a documented process with response timelines. Mention Pakistan's legal framework (e.g. PECA 2016, Copyright Ordinance) generically in Terms — tell the owner to have a lawyer review the legal pages before public launch.
- **Disclaimer** on every download: software is provided by its maker; scanning reduces but does not eliminate risk.
- **Privacy:** collect the minimum. No raw IPs stored long-term. Users can export and delete their account (products may remain if others depend on them — explain clearly or anonymize).
- **Security baseline (OWASP):** server-side auth on every private route, RLS on every table, Zod validation, sanitized Markdown (no raw HTML), CSP headers, CSRF protection for Server Actions/forms, rate limits (auth, uploads, comments, reports, votes, downloads), captcha (hCaptcha or Cloudflare Turnstile) on signup and first upload, secrets only in server env vars, service-role key never in the browser or git, `.env.example` with no real values.

---

## 12. DATABASE

Use UUID primary keys, `created_at/updated_at` in UTC, foreign keys, unique constraints, check constraints, indexes for every filter/sort used in the UI, and **RLS policies for anon, authenticated, owner, moderator, admin** on every table. Use transactions for multi-table writes. Use `status` fields instead of hard deletes for user content (audit trail).

Minimum tables:

**Users:** `profiles` (id → auth.users, username unique, display_name, bio, avatar_key, website_url, location_text, skills jsonb, karma int, trust_level, support_url, is_verified_maker, is_suspended) · `user_roles` · `follows` (unique pair).

**Catalog:** `categories` (with parent_id) · `tags` · `products` (owner_id, slug unique, title, short/full description, category_id, product_type, platforms text[], license_type, copyright_owner, is_open_source, repo_url, build_method enum, shared_prompt, permissions jsonb, status, is_free boolean CHECK (is_free = true), search_vector tsvector, published_at) · `product_tags` · `product_versions` (version, release_notes, status) · `product_files` (version_id, storage_bucket, storage_key, original_filename, extension, detected_mime, size_bytes, sha256, scan_status, approval_status, is_primary, apk_package, apk_cert_sha256, signer_name) · `external_links` (version_id, kind, url, verified) · `product_media`.

**Ideas:** `ideas` (creator_id, slug, title, summary, problem, must_have jsonb, nice_to_have jsonb, platforms text[], audience, visibility, status, upvote_count, selected_proposal_id, selection_expires_at, completed_product_id, merged_into_id, ai_blueprint jsonb nullable, search_vector) · `idea_votes` (PK idea_id+user_id) · `idea_proposals` · `idea_updates` · `idea_solutions` (idea_id, product_id — alternative solutions).

**Community:** `comments` (polymorphic: target_type + target_id, parent_id, body, status) · `reviews` (unique product_id+user_id, rating 1–5 check, body, helpful_count) · `review_helpful_votes` · `bookmarks` (unique).

**Operations:** `downloads` (product_id, file_id, user_id nullable, ip_hash, day — unique-download index) · `scan_jobs` (file_id, status, attempts, next_attempt_at, locked_at, last_error) · `file_scan_results` (file_id, scanner, scanner_version, verdict, details jsonb) · `blocked_hashes` · `karma_transactions` (append-only) · `reports` · `moderation_actions` · `notifications` (recipient_id, type, title, body, url, read_at) · `audit_logs` · `platform_settings` (key/value jsonb for all limits and feature flags).

Write RLS tests that prove: anon can't read drafts/quarantine rows, users can't edit others' content, users can't change their own role/karma/trust level, moderators can read the queue, only admins can change settings.

---

## 13. API AND SERVER RULES

Organize by feature (`src/features/products`, `uploads`, `downloads`, `ideas`, `reviews`, `moderation`, `notifications`, `admin`). Prefer Server Actions for forms and Route Handlers for uploads/downloads/webhooks. Every handler: authenticate → authorize → validate with Zod → rate limit → do work in a service → return a consistent `{ ok, data | error }` shape. Never return storage keys to the browser. Paginate all lists (cursor-based for feeds).

---

## 14. PAGES

**Public:** Home · Explore (all products with filters) · category pages (Windows, Mac, Linux, Android, Web, AI Tools, Extensions, Source Code & Templates) · Product page · Ideas (board) · Idea page · Wall of Built Ideas · Makers directory · Maker profile · Search results · How it works · Safety & Scanning (explains the pipeline honestly) · About · Guidelines · Terms · Privacy · Copyright/Takedown · Contact.

**Auth:** Sign up · Login · Forgot/Reset password · Verify email.

**Dashboard:** Overview (stats, notifications) · My Products (+ upload, new version, status, scan results, reviewer messages) · My Ideas · My Proposals · Bookmarks · Following · Notifications · Profile · Storage & limits · Account security (password, sessions, delete account).

**Admin (separate layout, role-gated):** Overview metrics · Moderation queue · Reports · Users (roles, suspend, verify maker) · Products · Ideas (merge, close) · Categories & tags · Storage · Settings (all limits, trust thresholds, feature flags) · Audit log.

---

## 15. UI / UX

- Feel: premium, modern, trustworthy — like a polished developer platform, **not** an old download directory full of ads.
- Deep navy/charcoal base, blue + violet accents, clean cards, soft shadows, generous whitespace, rounded corners, subtle motion. Dark and light themes.
- **Hero:** "Discover Software. Share Ideas. Build Together." — Sub: "A free community where makers publish apps, people share the tools they need, and ideas become real products." — Buttons: **Explore Apps** · **Share an Idea** · **Publish Your App**.
- Home sections: search bar with platform chips · Trending this week · Most-wanted ideas · Recently built from ideas · New uploads · Categories · Featured makers · How it works (3 steps) · Safety promise.
- Mobile-first: most visitors may be on Android phones — product pages and the idea form must be excellent on a small screen.
- Accessibility: keyboard navigation, focus states, labels, contrast AA, alt text.
- Empty states that guide action ("No ideas here yet — be the first to post one"). Clear loading and error states everywhere.
- Create a simple wordmark + icon (SVG) and favicon. Keep it original.

---

## 16. SEO, PERFORMANCE, I18N

Server-render public pages · unique metadata per product/idea · canonical URLs · `sitemap.xml` (products, ideas, makers) · `robots.txt` · Open Graph images (generated per product) · JSON-LD `SoftwareApplication` on product pages · optimized images and lazy loading · cache public pages safely (revalidate on change), never cache private data · all UI strings through the i18n layer with English as default and an empty Urdu locale ready.

---

## 17. TESTING

Must pass before a phase is called done: `tsc`, ESLint, Vitest unit tests, RLS tests, Playwright E2E.

Key E2E scenarios: register + verify + login · create product with real small test file · file goes to quarantine and is not downloadable · worker scans it (use the EICAR test string to prove detection works) · moderator approves · visitor downloads via signed URL · rejected file is never accessible · user cannot edit another user's product · user cannot make themselves admin · post idea → duplicate warning shows · upvote toggles once · proposal → select builder → progress update → link product → notifications sent · review once per product · quota blocks oversized upload · rate limit blocks spam.

---

## 18. BUILD PHASES (each ends with a working, tested, demo-able result)

| Phase | Build | Done when |
|---|---|---|
| **0. Blueprint** | Architecture, ERD, RLS model, page map, cost estimate, risks, list of accounts the owner must create | Owner approves the blueprint |
| **1. Foundation** | Next.js project, design system, layout, themes, i18n setup, Supabase local + cloud, auth flows, profiles, base migrations + RLS, CLAUDE.md, PROGRESS.md | Owner can sign up, verify, log in, edit profile on localhost |
| **2. Products (no files yet)** | Categories/tags, wizard (info + license + external links), product page, explore + search + filters, reviews, bookmarks, follows | Owner can publish a product with an external link and find it via search |
| **3. File pipeline** | R2 buckets, presigned uploads, quarantine, scan worker (Docker, ClamAV, VT hash, APK/EXE checks), moderation queue, signed downloads, quotas, version history | EICAR file is caught; clean file goes through review and downloads |
| **4. Idea Board** | Ideas, votes, duplicates, comments, proposals, selection + expiry job, updates, solutions, Wall of Built Ideas | Full idea → product loop works end-to-end |
| **5. Trust & notifications** | Karma ledger, trust levels, limits from settings, in-app + email notifications, reports, auto-quarantine | Trust level changes behaviour as specified |
| **6. Admin** | Admin panel, settings, users, storage dashboard, audit log | Admin can change a limit and see it take effect |
| **7. Launch readiness** | Legal pages, SEO, OG images, performance pass, security review (OWASP checklist), backups, error monitoring (e.g. Sentry free), production deploy (Vercel + Supabase + R2 + worker host + domain), DEPLOYMENT.md and BEGINNER_GUIDE.md | Live on the owner's domain; owner can follow BEGINNER_GUIDE.md alone |

**Seed data:** only for local development, clearly marked, never in production. For launch, the owner will publish his own real apps first.

---

## 19. DOCUMENTATION TO KEEP UPDATED

`README.md` · `CLAUDE.md` · `PROGRESS.md` · `docs/ARCHITECTURE.md` · `docs/DATABASE.md` · `docs/SECURITY.md` · `docs/DEPLOYMENT.md` · `docs/BEGINNER_GUIDE.md` (how to run, deploy, add a moderator, change limits, restore a backup) · `CHANGELOG.md`.

---

## 20. YOUR FIRST TASK

Do **not** start writing app code yet.

1. Create the project folder structure and `CLAUDE.md` + `PROGRESS.md`.
2. Produce the **Phase 0 Blueprint** as `docs/BLUEPRINT.md`, in simple English, containing:
   - system diagram (web, DB, storage, worker, email) and how a file travels from upload to download
   - database ERD (Mermaid) and table list
   - RLS / permissions matrix
   - page map
   - folder structure
   - phase plan with what the owner must do in each phase
   - **monthly cost estimate** at launch and at ~1,000 users (with links to the pricing pages you checked)
   - top 10 risks and how we reduce each one
   - any remaining conflicts or open questions, each with your recommended default
   - a checklist of accounts the owner must create (GitHub, Supabase, Cloudflare, Vercel, worker host, VirusTotal, domain) with step-by-step instructions
3. Stop and ask the owner to approve the blueprint and answer the open questions (keep them few, each with a recommended default).
4. After approval, begin **Phase 1**.

The goal: a real, secure, maintainable platform that one person can run — and that can grow into a trusted international home for AI-era software and ideas.
