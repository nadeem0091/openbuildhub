# OpenBuild Hub — Phase 0 Blueprint

_Written 1 December 2026. **Approved by the owner on 1 December 2026, with all six recommended answers in §10.** Prices were checked on this date; they change, so check the linked pages again before you pay for anything._

**What this document is:** the plan for building OpenBuild Hub Version 1 for real: what talks to what, what the database looks like, who can see what, what it costs, what can go wrong, and what **you** need to do in each phase. Nothing here is built yet except the front-end design (see `PROGRESS.md`).

**What you need to do with it:** read section 10 (open questions), answer them, and approve. Then Phase 1 starts.

---

## 1. The short version

- **Website:** Next.js on **Vercel**. Every page and every permission check runs on the server.
- **Database + sign-in:** **Supabase** (PostgreSQL). Row Level Security (RLS) on every table, so even a bug in the website can't show private data.
- **Files:** **Cloudflare R2**, in 3 private buckets: `quarantine` → `approved`, plus `media` for screenshots.
- **Scanner:** a separate small **Linux server (Hetzner)** running Docker with ClamAV. It never runs uploaded files; it only reads them.
- **Email:** Supabase sends sign-in emails; **Resend** sends notifications.
- **Bot protection:** **Cloudflare Turnstile**. **Rate limits:** inside Postgres (no extra account).
- **Cost:** about **$8–23 a month while testing**, about **$55–100 a month at ~1,000 active users** (details in §8).

> ⚠️ **One decision from the master prompt has to change.** VirusTotal's official docs say the free public API _"must not be used in commercial products or services"_ and allow only 4 lookups per minute and 500 per day ([VirusTotal: Public vs Premium API](https://docs.virustotal.com/docs/public-vs-premium-api), [Terms](https://docs.virustotal.com/docs/terms-of-service)). A public download site is very likely to count as a "service". My recommendation (question 1 in §10): launch with **ClamAV + MalwareBazaar hash lookup + human review**, and add VirusTotal only after VirusTotal confirms in writing that we may use it, or with a paid key.

---

## 2. System diagram

```mermaid
flowchart LR
  subgraph Users
    V[Visitor / phone or PC]
  end
  subgraph Vercel
    W[Next.js website<br/>pages, server actions,<br/>upload + download routes]
  end
  subgraph Supabase
    A[Auth<br/>email + Google]
    D[(PostgreSQL<br/>RLS on every table)]
  end
  subgraph Cloudflare
    Q[[R2: quarantine<br/>private]]
    P[[R2: approved<br/>private, signed links]]
    M[[R2: media<br/>screenshots, logos]]
    T[Turnstile<br/>bot check]
    DNS[DNS + domain]
  end
  subgraph Hetzner VPS
    S[Scanner worker<br/>Docker: ClamAV, APK + EXE checks]
  end
  E[Resend<br/>notification email]
  X[MalwareBazaar / VirusTotal<br/>hash lookups only]

  V -->|HTTPS| DNS --> W
  W <--> A
  W <--> D
  W -->|short-lived upload link| V
  V -->|uploads file directly| Q
  S -->|claims scan job| D
  S -->|reads file| Q
  S -->|hash lookup| X
  S -->|copies clean file| P
  W -->|5-minute signed link| V
  V -->|downloads| P
  W --> E
  W --> T
  W --> M
```

**Why this shape:** Vercel can't run ClamAV (it needs a full Linux machine with 3–4 GB of RAM), so scanning lives on its own server. Files go **straight from the browser to R2**, never through Vercel, which keeps Vercel cheap and fast. The scanner server is the only place with the powerful Supabase "service role" key, and it accepts no traffic from the internet.

### How one file travels from upload to download

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Website (Vercel)
  participant DB as Database
  participant Q as R2 quarantine
  participant S as Scanner (Hetzner)
  participant P as R2 approved
  participant Mod as Moderator

  B->>W: "I want to upload setup.exe (38 MB)"
  W->>DB: check trust level, daily limit, quota, file type
  W->>DB: create product_files row (status: uploading)
  W-->>B: 10-minute upload link to a random name in quarantine
  B->>Q: upload directly (progress bar)
  B->>W: "upload finished"
  W->>Q: confirm the file exists and its real size
  W->>DB: create scan_jobs row (status: queued)
  S->>DB: claim the job (FOR UPDATE SKIP LOCKED)
  S->>Q: download to a temp folder (size + time limits)
  S->>S: SHA-256, blocked-hash check, magic bytes,<br/>archive checks, ClamAV, APK/EXE signer checks
  S->>S: hash lookup (MalwareBazaar, VirusTotal if allowed)
  S->>DB: save results + verdict (clean / suspicious / malicious)
  alt malicious
    S->>DB: reject, flag account, keep evidence 30 days
  else suspicious, or maker's trust level needs review
    DB-->>Mod: appears in moderation queue
    Mod->>DB: approve or reject
  else clean and trusted maker
    S->>DB: auto-approve
  end
  S->>P: copy approved file, delete from quarantine
  B->>W: GET /api/download/[fileId]
  W->>DB: product published? file approved? rate limit OK?<br/>record unique download (salted IP hash only)
  W-->>B: redirect to a 5-minute signed link (Content-Disposition: attachment)
  B->>P: download
```

**Rules that never bend:** a file is never public just because the upload finished; uploaded files are never executed; if scanning fails 3 times the file goes to a human, never to "approved".

---

## 3. Database

All tables use UUID ids, `created_at` / `updated_at` in UTC, foreign keys, check constraints, and `status` fields instead of deleting user content.

### ERD (main tables and links)

```mermaid
erDiagram
  profiles ||--o{ user_roles : has
  profiles ||--o{ follows : "follows / followed"
  profiles ||--o{ products : owns
  profiles ||--o{ ideas : posts
  profiles ||--o{ karma_transactions : earns
  profiles ||--o{ notifications : receives

  categories ||--o{ products : groups
  products ||--o{ product_tags : tagged
  tags ||--o{ product_tags : ""
  products ||--o{ product_versions : has
  product_versions ||--o{ product_files : contains
  product_versions ||--o{ external_links : "or links to"
  products ||--o{ product_media : shows
  product_files ||--o{ scan_jobs : queued
  product_files ||--o{ file_scan_results : scanned
  product_files ||--o{ downloads : counted
  products ||--o{ reviews : rated
  reviews ||--o{ review_helpful_votes : ""
  products ||--o{ bookmarks : saved

  ideas ||--o{ idea_votes : upvoted
  ideas ||--o{ idea_proposals : receives
  ideas ||--o{ idea_updates : progress
  ideas ||--o{ idea_solutions : "alternative solutions"
  products ||--o{ idea_solutions : ""
  ideas |o--o| products : "completed_product"

  reports }o--|| profiles : "filed by"
  moderation_actions }o--|| profiles : "done by"

  profiles {
    uuid id PK "same as auth.users.id"
    text username UK
    text display_name
    int karma "cached sum of ledger"
    text trust_level "new|contributor|trusted|verified"
    bool is_suspended
  }
  products {
    uuid id PK
    uuid owner_id FK
    text slug UK
    text[] kinds "desktop, mobile, web, templates, ai, extensions, scripts"
    text[] platforms
    text license_type
    text build_method
    text status "draft..published, needs_changes, rejected, suspended, archived"
    bool is_free "CHECK is_free = true"
    tsvector search_vector
  }
  product_files {
    uuid id PK
    uuid version_id FK
    text storage_bucket
    text storage_key "random UUID, never shown to browser"
    bigint size_bytes
    text sha256
    text scan_status
    text approval_status
  }
  ideas {
    uuid id PK
    uuid creator_id FK
    text status "open..completed, expired, closed, cancelled"
    int upvote_count
    uuid selected_proposal_id
    timestamptz selection_expires_at
    uuid completed_product_id
    jsonb ai_blueprint "Later feature, column only"
  }
```

### Table list

| Area | Tables |
|---|---|
| People | `profiles`, `user_roles`, `follows` |
| Catalogue | `categories`, `tags`, `products`, `product_tags`, `product_versions`, `product_files`, `external_links`, `product_media` |
| Ideas | `ideas`, `idea_votes`, `idea_proposals`, `idea_updates`, `idea_solutions` |
| Community | `comments` (on products and ideas), `reviews`, `review_helpful_votes`, `bookmarks` |
| Operations | `downloads`, `scan_jobs`, `file_scan_results`, `blocked_hashes`, `karma_transactions` (append-only), `reports`, `moderation_actions`, `notifications`, `audit_logs`, `platform_settings`, `rate_limits` |

**Changes from the master prompt:**
- `products.kinds` was added, because the platform covers every type of software, not only apps.
- `rate_limits` was added, because rate limiting lives in Postgres (§10, question 5).

**Search:** `pg_trgm` + `tsvector` full-text with GIN indexes. The same trigram similarity powers the "similar ideas" warning (the preview UI already shows this behaviour).

**Settings, not hard-coded numbers:** trust thresholds, upload limits, quotas, the 14/30-day idea rules and feature flags all live in `platform_settings`, editable in the admin panel.

---

## 4. Who can do what (RLS matrix)

✅ = allowed · 🔒 = only their own rows · ❌ = never · "server" = only through a server action that checks rules and writes an audit log.

| Table | Visitor (anon) | Signed-in user | Owner of the row | Moderator | Admin |
|---|---|---|---|---|---|
| profiles | read public fields | read public fields | edit bio/name/links; **not** karma, trust, roles | read all, suspend (server) | ✅ |
| user_roles | ❌ | read own | ❌ change | read | grant/revoke (server, audited) |
| products | read `published` | read `published`; create draft | 🔒 edit while draft/needs_changes; archive | read all, change status | ✅ |
| product_versions / product_files | read approved files of published products | same | 🔒 create, read own scan status | read all, approve/reject | ✅ |
| storage keys, quarantine | ❌ | ❌ | ❌ (never sent to browser) | via signed preview link (server) | same |
| scan_jobs / file_scan_results | ❌ | ❌ | 🔒 read results of own files | read | ✅ |
| ideas | read public | read public + create | 🔒 edit, cancel, select builder | close, merge (server) | ✅ |
| idea_votes | read counts | 🔒 vote / unvote (one per idea) | — | read | ✅ |
| idea_proposals | read | create on open ideas | 🔒 edit own; idea owner selects (server) | hide | ✅ |
| idea_updates | read | — | 🔒 selected builder only | hide | ✅ |
| reviews | read visible | create (account > 24 h, not own product) | 🔒 edit/delete own | hide | ✅ |
| comments | read visible | create | 🔒 edit/delete own | hide | ✅ |
| bookmarks / follows | ❌ | 🔒 own | 🔒 | ❌ | ✅ |
| notifications | ❌ | 🔒 own | 🔒 mark read | ❌ | ✅ |
| downloads | ❌ (insert only via server) | ❌ | ❌ | aggregate stats | ✅ |
| karma_transactions | ❌ | read own | ❌ insert (server only) | read | ✅ (server) |
| reports | ❌ | create | 🔒 read own | read, resolve | ✅ |
| moderation_actions / audit_logs | ❌ | ❌ | ❌ | read own actions | read all (no one can edit or delete) |
| platform_settings | read public flags | read public flags | — | read | edit (server, audited) |

**RLS tests (written in Phase 1, extended every phase)** prove that:
- a visitor can't read drafts or quarantine rows;
- users can't edit other people's content;
- users can't change their own role, karma or trust level;
- moderators can read the queue;
- only admins can change settings.

---

## 5. Page map

**Already designed** (preview with sample data):
- Home, Explore (types, platforms, collections, 3 layouts), Software page
- Idea Board, Idea page (Overview / Proposals / Build room), Building now, Wall of built ideas
- Share an idea, Publish wizard
- Makers, Maker profile
- Dashboard overview, Safety & scanning, 404, search overlay

**Still to build**

| Area | Pages | Phase |
|---|---|---|
| Sign-in | Sign up, Log in, Forgot / reset password, Verify email, Google sign-in | 1 |
| Profile | Edit profile, Account security (password, sessions, delete account, export data) | 1 |
| Dashboard | My software (status, scan results, reviewer messages, new version), My ideas, My proposals, Bookmarks, Following, Notifications, Storage & limits | 2–5 |
| Public | Category pages, Search results, How it works, About, Contact | 2 / 7 |
| Legal | Terms, Privacy, Community guidelines, Copyright / takedown (with form), Acceptable use | 7 |
| Admin (own layout) | Overview, Moderation queue, Reports, Users, Products, Ideas (merge/close), Categories & tags, Storage, Settings, Audit log | 3, 5, 6 |

---

## 6. Folder structure

```
website/
├─ src/
│  ├─ app/                    # routes (public, (auth), dashboard, admin, api/upload, api/download)
│  ├─ components/             # shared UI (done: design system, cards, build line, search…)
│  ├─ features/               # NEW: one folder per feature, server-side logic lives here
│  │  ├─ auth/  profiles/  products/  uploads/  downloads/
│  │  ├─ ideas/  reviews/  moderation/  notifications/  admin/
│  │  └─ <feature>/{actions.ts, queries.ts, schema.ts (Zod), service.ts}
│  ├─ lib/                    # supabase clients (browser/server), r2, rate-limit, i18n, utils
│  └─ i18n/messages/{en.json, ur.json}
├─ supabase/
│  ├─ migrations/             # SQL, one file per change, never edited after release
│  ├─ seed.sql                # LOCAL ONLY sample data (the current demo data moves here)
│  └─ tests/                  # RLS tests (pgTAP)
├─ worker/                    # scanner: Dockerfile, Node service, ClamAV config, tests (EICAR)
├─ tests/e2e/                 # Playwright end-to-end tests
├─ scripts/                   # screenshot QA (exists), maintenance scripts
└─ docs/                      # MASTER_PROMPT, BLUEPRINT, DESIGN_SYSTEM, ARCHITECTURE, DATABASE,
                              # SECURITY, DEPLOYMENT, BEGINNER_GUIDE
```

---

## 7. Phase plan — and what **you** do in each

| Phase | I build | You do | Done when |
|---|---|---|---|
| **0. Blueprint** | This document | Read it, answer §10, approve | You say "approved" |
| **1. Foundation** | Git repo, Supabase local + cloud, sign-up / log-in / Google / reset / verify, profiles, base tables + RLS + tests, i18n (English + empty Urdu), Turnstile | Create **GitHub**, **Supabase**, **Cloudflare** accounts; Google sign-in setup (I'll give exact clicks); install **Docker Desktop** for the local database | You sign up, verify, log in and edit your profile on localhost |
| **2. Software (no files yet)** | Categories/tags, publish wizard saving to the DB, external links, software page, Explore + search, reviews, bookmarks, follows | Nothing new; test and give feedback | You publish your own app with a GitHub/Play link and find it in search |
| **3. File pipeline** | R2 buckets, upload links, scanner worker (Docker, ClamAV, MalwareBazaar, APK/EXE checks), moderation queue, signed downloads, quotas, versions | Create **Hetzner** account + server (I'll give steps), **abuse.ch** key; R2 API keys | The EICAR test file is caught; a clean file passes review and downloads |
| **4. Idea Board** | Ideas, votes, duplicates, comments, proposals, builder selection + 30-day expiry job, progress updates, solutions, Wall of built ideas | Post 2–3 real ideas to test | The full idea → product loop works |
| **5. Trust & notifications** | Karma ledger, trust levels, limits from settings, in-app + email notifications, reports, auto-quarantine | Create **Resend** account, verify the domain's email | Trust level visibly changes what a user can do |
| **6. Admin** | Admin panel, settings, users, storage dashboard, audit log | Make yourself admin (one command I give you) | You change a limit and see it take effect |
| **7. Launch** | Legal pages, SEO, Open Graph images, performance + security review, backups, Sentry, production deploy, `DEPLOYMENT.md` + `BEGINNER_GUIDE.md` | Buy the **domain**, create **Vercel** + **Sentry** accounts, upgrade Supabase to Pro, **have a lawyer read the legal pages**, publish your own apps first | Live on your domain and you can run it alone using the guide |

---

## 8. Monthly cost estimate

USD prices from the linked pages. For PKR, multiply by today's rate (roughly 280 PKR per USD at the time of writing; check your bank's rate).

| Service | While building & testing | ~1,000 active users | Notes |
|---|---|---|---|
| Vercel ([pricing](https://vercel.com/pricing), [Hobby rules](https://vercel.com/docs/limits/fair-use-guidelines)) | $0 Hobby | $0 Hobby, or **$20** Pro | Hobby is for non-commercial use only. A free site with no ads fits; ads, sponsorships or paid features later need Pro. |
| Supabase ([pricing](https://supabase.com/pricing)) | $0 Free | **$25** Pro | Free: 500 MB database, pauses after 1 week of low activity. **Not OK for a public site.** Pro: no pausing, 8 GB, backups. |
| Cloudflare R2 ([pricing](https://developers.cloudflare.com/r2/pricing/)) | $0 | ~$1–3 | 10 GB storage free, no download (egress) fees. Paid: $0.015 per GB-month. ~50 GB ≈ $0.60 plus small request costs. |
| Scanner server — Hetzner ([cost-optimised plans](https://www.hetzner.com/cloud/), [2026 price changes](https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/)) | **€6–20** (~$7–22) | €6–20 | ClamAV needs 3–4 GB RAM ([ClamAV docs](https://docs.clamav.net)). 4 GB plans cost ~€5.49 (CX23, often sold out) to ~€19.49 (CPX22) after the June 2026 price rise, plus €0.50 for an IPv4 address. |
| Domain — Cloudflare Registrar ([.com at cost](https://www.cloudflare.com/application-services/products/registrar/buy-com-domains)) | ~$0.93 ($11.17/yr) | ~$0.93 | No markup. |
| Email — Resend ([limits](https://resend.com/docs/knowledge-base/resend-sending-limits)) | $0 | $0, or **$20** | Free: 100 emails/day, 3,000/month. Notifications can be batched into digests to stay under. |
| Turnstile, DNS, email forwarding (Cloudflare) | $0 | $0 | |
| Sentry error tracking ([pricing](https://sentry.io/pricing/)) | $0 | $0 | Free developer plan is enough at this size. |
| MalwareBazaar ([API](https://bazaar.abuse.ch/api/), [FAQ](https://bazaar.abuse.ch/faq/)) | $0 | $0 | Free under fair use; commercial use may need their paid API, so we ask them first. |
| VirusTotal | $0, not used | Premium (quote only) | See the warning in §1. |
| **Total** | **≈ $8–23 / month** | **≈ $55–100 / month** | Biggest jumps: Supabase Pro ($25), and Vercel Pro ($20) if the site becomes commercial. |

**Payment note:** Cloudflare R2, Hetzner, Supabase Pro and Vercel Pro need a card that works for international online payments. Many Pakistani bank debit cards need "international / e-commerce transactions" turned on in the bank's app first. Hetzner may also ask for ID verification on new accounts.

---

## 9. Top 10 risks and how we reduce them

| # | Risk | How we reduce it |
|---|---|---|
| 1 | **Malware gets through** and hurts users and the site's name | Layered scans (ClamAV, hash lookups, file-type and archive checks, APK/EXE signer checks); human review for new makers; spot checks of trusted makers; blocked hashes; auto-hide after 3 trusted malware reports; an honest "scanning reduces risk" notice on every download |
| 2 | **Pirated or cracked software** gets uploaded | Ownership checkbox at publish; copyright takedown page with response times; bans for repeat offenders and blocked file hashes; rule spelled out in the guidelines |
| 3 | **Scanner service terms** (the VirusTotal issue) | Launch without VirusTotal unless permitted; MalwareBazaar under fair use; the code is built so a paid key can be switched on later |
| 4 | **Free tiers run out or pause** the site | Upgrade Supabase to Pro before public launch; quotas and a global storage budget; admin dashboard shows usage and estimated cost |
| 5 | **Storage costs grow** with large uploads | 500 MB per file, 1 GB per user, keep the last 3 versions, delete abandoned uploads after 24 h and rejected files after 30 days; encourage external links for big releases |
| 6 | **Spam, fake accounts, vote rigging** | Turnstile on sign-up and first upload; rate limits; reviews only from accounts older than 24 h; one vote per idea; unique-download counting; flags for many accounts from one IP hash |
| 7 | **Security mistake** (RLS gap, leaked key) | RLS on every table, with tests that must pass; service key only on the scanner server; Zod validation; CSP headers; `.env.example` with no real values; OWASP checklist before launch |
| 8 | **Legal trouble** (copyright, PECA 2016, user data) | Clear terms, privacy policy and takedown process; no CNIC/passport collection; raw IPs never stored; **a lawyer reviews the legal pages before launch** |
| 9 | **One-person maintenance**: you're the only operator | Managed services (no servers to patch except the scanner); `BEGINNER_GUIDE.md` covering restore, adding a moderator, changing limits; automatic backups; Sentry alerts |
| 10 | **Empty site at launch** (no software, no ideas) and Android sideloading changes | You publish your own apps first; invite a few makers personally; the Idea Board gives a reason to visit. For Android: Google's developer verification started in 4 countries on 30 Sep 2026, with the global rollout from January 2027 ([Android Developers](https://developer.android.com/blog/posts/android-developer-verification-2027)). We show a help note and let makers link their Play / Android Developer Console listing |

---

## 10. Open questions (each has my recommended default)

Reply with the numbers you agree with, or tell me what to change.

1. **Scanning without VirusTotal at launch?**
   **Recommended:** Yes. Launch with ClamAV + MalwareBazaar hash lookup + human review. I draft an email for you to send to VirusTotal asking whether a free, non-profit community site may use the public API. The Safety panel shows only the checks we actually run.
2. **Domain name?**
   **Recommended:** `openbuildhub.com` if it's free (check in Cloudflare Registrar), otherwise `openbuildhub.dev` or `.app`. Buy it in Phase 7, not now.
3. **When to pay for Supabase Pro ($25/month)?**
   **Recommended:** stay on Free while building (Phases 1–6). Upgrade the week before public launch, because Free pauses after one week of inactivity.
4. **Scanner server?**
   **Recommended:** Hetzner, cheapest available 4 GB plan in an EU region, needed from Phase 3. The alternative is DigitalOcean (easier sign-up, more expensive).
5. **Rate limiting?**
   **Recommended:** inside Postgres, so there's one less account to manage. Switch to Upstash Redis (free: 500K commands/month) only if traffic needs it.
6. **Auto-select a builder when the idea owner goes quiet for 14 days?**
   **Recommended:** OFF at launch, as an admin setting you can switch on later. The idea simply stays open.

---

## 11. Accounts you'll create (step by step)

Use one email you control for all of them. Turn on two-factor authentication (2FA) everywhere it's offered. **Never paste a secret key into chat**: I'll tell you exactly which file to put it in, and that file is never uploaded to GitHub.

**GitHub (Phase 1)**
1. Go to github.com → **Sign up** → follow the steps.
2. Settings → Password and authentication → enable **2FA**.
3. Tell me your username. I'll create the private repository and push the code.

**Supabase (Phase 1)**
1. Go to supabase.com → **Start your project** → **Continue with GitHub**.
2. **New project** → Name `openbuildhub` → generate a strong database password and save it in a password manager → Region: the one nearest Pakistan that's offered (e.g. Mumbai / `ap-south-1`) → **Create**.
3. Project Settings → API. You'll copy the **Project URL** and the **anon key** into a file I prepare (`.env.local`). The **service_role** key is only for the scanner server later.

**Cloudflare (Phase 1 for Turnstile, Phase 3 for R2)**
1. Go to dash.cloudflare.com → **Sign up** → verify your email → enable 2FA.
2. **Turnstile** → Add site → name `OpenBuild Hub`, domain `localhost` for now → copy the **Site key** and **Secret key** into the file I tell you.
3. Phase 3: **R2** → **Purchase R2 plan** (the free allowance still applies, but a card is required) → I give you the exact bucket names and the API-token settings to create.

**Google sign-in (Phase 1)**
- I'll give you a click-by-click list for Google Cloud Console (OAuth consent screen + client ID) when we get there. It takes about 10 minutes.

**Hetzner (Phase 3)**
1. Go to hetzner.com/cloud → **Sign up** → complete verification (may ask for ID) → add a payment method.
2. Create a project `openbuildhub`. I'll give you the server type, location and the SSH key to paste in.

**abuse.ch / MalwareBazaar (Phase 3)**
1. Go to auth.abuse.ch → sign in (GitHub or other options) → copy your **Auth-Key** into the scanner's `.env` file.

**Resend (Phase 5)**
1. Go to resend.com → **Sign up** → Domains → **Add domain** → I'll tell you which DNS records to add in Cloudflare (a few clicks).

**Vercel (Phase 7)**
1. Go to vercel.com → **Sign up** with GitHub → Hobby plan → **Import** the repository → I give you the list of environment variables to paste.

**Domain (Phase 7)**
1. Cloudflare → **Domain Registration** → **Register Domains** → search the name → buy (~$11/year).

**Sentry (Phase 7)**
1. Go to sentry.io → sign up → new project → **Next.js** → copy the **DSN** into the env file.

**VirusTotal (only if question 1 changes)**
1. Go to virustotal.com → sign up → your API key is under your profile. Don't use it until we have written permission or a paid plan.

---

### Sources checked for this blueprint
- [Supabase pricing](https://supabase.com/pricing) · [Supabase pricing (markdown)](https://supabase.com/pricing.md)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/) · [R2 calculator](https://r2-calculator.cloudflare.com/)
- [Vercel fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines) · [Vercel Pro plan](https://vercel.com/docs/plans/pro-plan)
- [Hetzner 2026 plan changes](https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/) · [Hetzner 2026 price increase](https://findstack.com/resources/hetzner-price-increase-2026)
- [ClamAV documentation](https://docs.clamav.net) · [ClamAV 2026 setup notes](https://computingforgeeks.com/install-clamav-ubuntu-2604/)
- [VirusTotal Public vs Premium API](https://docs.virustotal.com/docs/public-vs-premium-api) · [VirusTotal Terms](https://docs.virustotal.com/docs/terms-of-service)
- [MalwareBazaar API](https://bazaar.abuse.ch/api/) · [MalwareBazaar FAQ](https://bazaar.abuse.ch/faq/) · [abuse.ch terms](https://abuse.ch/terms-of-use/)
- [Resend sending limits](https://resend.com/docs/knowledge-base/resend-sending-limits) · [Upstash Redis pricing](https://upstash.com/docs/redis/overall/pricing)
- [Cloudflare .com registration](https://www.cloudflare.com/application-services/products/registrar/buy-com-domains)
- [Android developer verification 2027](https://developer.android.com/blog/posts/android-developer-verification-2027)
