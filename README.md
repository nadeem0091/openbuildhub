# OpenBuild Hub

**A free community where makers publish software, people share the tools they need, and ideas become real products.**

Live: **https://openbuildhub.vercel.app**

Every idea moves along one "build line": **Idea → Proposals → Building → Beta → Released**. Someone posts the tool they wish existed, makers offer to build it, the idea's owner picks a builder, the builder shares progress and a beta, and the finished software is published on the site.

## What it does

- **Software catalogue:** publish any kind of software (Windows/Mac/Linux programs, Android apps, websites, browser extensions, scripts, templates, AI tools) with versions, licence in plain words, reviews, bookmarks and follow-the-maker. Full-text search with typo tolerance.
- **Idea Board:** post an idea (with a "similar ideas already exist" check while you type), upvote, send build proposals, choose a builder, follow progress in the build room, and see the "Wall of built ideas".
- **Safe downloads:** files are uploaded to a private quarantine bucket and need a moderator's approval. A scanner (ClamAV, MalwareBazaar, real file type, zip-bomb and hidden-program checks, Windows and Android signature checks) is built and runs locally. Download links are short-lived and signed.
- **Trust and karma:** members earn karma, trust levels unlock limits automatically, and there are notifications, reports and a moderation queue.
- **Admin area:** review queue, reports, people (suspend, verify makers), ideas (close, merge), storage, every site limit editable with validation, legal requests and an audit log.
- **Accounts:** Google sign-in online; email sign-up, verification and password reset work locally.
- **Polish:** dark and light themes, phone layout with bottom tabs, a Ctrl+K search overlay, SEO (sitemap, share images, schema.org data), security headers and Content-Security-Policy.

## Built with

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Row Level Security) · Cloudflare R2 · Playwright · pgTAP · Docker (scanner worker) · Vercel

## How it is built

- **Security in the database:** Row Level Security on every table. Users can write only content columns; counts, ratings, karma and trust are computed by Postgres functions.
- **Tests:**
  - 179 pgTAP database tests for permissions and rules
  - Playwright end-to-end tests on desktop and phone sizes for sign-up, publishing, files, ideas, trust and admin
  - a translation check across 26 pages
- **All UI text in translation files** (next-intl), ready for Urdu.
- **Built with AI assistance:** the product idea, plan and decisions are mine; the code was written with Claude Code, then tested and released by me. The full plan is in [docs/BLUEPRINT.md](docs/BLUEPRINT.md), and every step is in [PROGRESS.md](PROGRESS.md).

## Status

| Part | State |
|---|---|
| Website, catalogue, Idea Board, trust, admin | Live at openbuildhub.vercel.app |
| Sign-in | Google online; email sign-in waits for an email sender |
| File uploads | Work with moderator approval; the virus scanner server is not online yet (built and tested locally) |
| Urdu translation | Planned (structure ready) |

## Run it on your computer

1. Install **Node.js** and **Docker Desktop** (for the local database).
2. Copy `.env.example` to `.env.local`. It explains every value; the local ones come from `npm run db:start`.
3. Run:

```bash
npm install
npm run db:start
npm run dev
```

4. Open http://localhost:3000.

Step-by-step help for beginners, including Google sign-in, files and going live, is in [docs/BEGINNER_GUIDE.md](docs/BEGINNER_GUIDE.md).

**Checks:**

```bash
npm run typecheck
npm run lint
npm run test:db
npm run test:e2e
```

## Documentation

| File | What is in it |
|---|---|
| [docs/BLUEPRINT.md](docs/BLUEPRINT.md) | The plan: features, phases, decisions |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Colours, type, the build line, motion rules |
| [docs/BEGINNER_GUIDE.md](docs/BEGINNER_GUIDE.md) | Setup and launch, step by step |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Putting it online and backups |
| [PROGRESS.md](PROGRESS.md) | What is done, what is next, known issues |

---

Made by [Muhammad Nadeem](https://github.com/nadeem0091).
