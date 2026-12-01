# OpenBuild Hub — Beginner Guide

Simple, step-by-step instructions for running and managing the site. Each section says **when** you need it.
Commands go in **PowerShell**, opened in the project folder (`E:\website`).

---

## A. Run the website on your computer (any time)

```powershell
npm run dev
```

Open http://localhost:3000. Stop it with `Ctrl + C`.

---

## B. Phase 1: switch on accounts locally

> ✅ Done on 1 December 2026 (Docker installed, database running, all tests passing). Keep this section for reinstalling on another PC.

You do this once. It runs a private copy of the database on your own computer, so nothing is online yet.

### B1. Install Docker Desktop (about 15 minutes)

1. Go to **docker.com/products/docker-desktop** → **Download for Windows**.
2. Run the installer. Keep **"Use WSL 2"** ticked. Restart Windows if it asks.
3. Open **Docker Desktop** from the Start menu. Accept the terms. You can skip signing in.
4. Wait until the bottom-left corner says **Engine running** (green).
5. Check it in PowerShell:

```powershell
docker --version
```

It should print a version number. If it says "not recognized", restart PowerShell (or Windows) and try again.

### B2. Start the local database

Docker Desktop must be running. The first start downloads about 2 GB, so wait for it to finish.

```powershell
npm run db:start
```

(Use this instead of `npx supabase start`: it also loads the Google keys from `supabase/.env`.)

At the end it prints a table. Find the line **Publishable key** (or **anon key**) and copy the long value after it.

### B3. Put the key in `.env.local`

1. Open the file `E:\website\.env.local` in Notepad (or VS Code).
2. Find this line:
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=paste-the-publishable-or-anon-key-here`
3. Replace `paste-the-publishable-or-anon-key-here` with the key you copied.
4. Save the file. **Never share this file or paste it into chat.**
5. Restart the website: press `Ctrl + C` in its window, then run `npm run dev` again.

### B4. Check the tests pass

```powershell
npm run test:e2e
```

This one tries sign-up, email confirmation, profile editing and sign-out in a hidden browser, at laptop size and at phone size.

And the security tests:

```powershell
npx supabase test db
```

You should see `All tests successful`, from 19 checks such as "users cannot make themselves admin". If anything fails, copy the output into chat.

### B5. Try it yourself

1. Open http://localhost:3000/signup and create an account. Any email works locally.
2. Open **http://127.0.0.1:54324**. This is a fake inbox that catches every email locally. Open the confirmation email and click the link.
3. You land on **Settings → Profile**. Change your bio and press **Save profile**.
4. Click **View public profile**.
5. Sign out under **Settings → Account & security → Sign out everywhere**, then sign in again at http://localhost:3000/login.
6. Try **Forgot your password?**. The reset email also appears in the fake inbox.

To see the database tables, open **Supabase Studio** at http://127.0.0.1:54323.

To stop the local database (your data is kept):

```powershell
npx supabase stop
```

---

## C. Phase 1: create the online accounts

| Account | Steps | Then tell me |
|---|---|---|
| **GitHub** | github.com → Sign up → Settings → Password and authentication → turn on **two-factor authentication** | Your GitHub username |
| **Supabase** | supabase.com → **Start your project** → **Continue with GitHub** → **New project** → name `openbuildhub`, choose a strong database password (save it in a password manager), region nearest Pakistan (e.g. Mumbai) → **Create** | "Supabase project created" (no keys in chat) |
| **Cloudflare** | dash.cloudflare.com → Sign up → verify email → turn on 2FA | "Cloudflare done" |

To connect the online Supabase project, I'll ask you to run `npx supabase login`. It opens your browser, where you click **Authorize**. Then I can link the project and push the database tables for you.

---

## C2. Sample accounts on your laptop

The laptop database has fictional sample makers (from `supabase/seed.sql`). You can sign in as any of them locally, e.g. **ayesha-codes@sample.test**, password **sample-pass-123**. They only exist on your laptop.

## D. Make yourself an admin (after you have an account)

Admins and moderators publish software straight away; everyone else's software waits for review.

Locally:
1. Open Studio (http://127.0.0.1:54323) → **SQL Editor**.
2. Paste the code below, change the email to yours, and press **Run**:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'you@example.com';
```

Online (later), the same SQL goes in the Supabase dashboard → **SQL Editor**. This is the only time anyone edits roles directly. After that, admins change roles inside the admin panel (Phase 6), and every change is recorded in the audit log.

---

## E. Google sign-in (done 1 December 2026)

- Keys: Google Cloud Console → project **OpenBuild Hub** → Google Auth Platform → Clients → **OpenBuild Hub web**.
- Laptop copy: `supabase/.env` (never uploaded). Online copy: Supabase dashboard → Authentication → Sign In / Providers → Google.
- While the Google app is in **Testing** mode, only people listed under **Audience → Test users** can sign in with Google. Before launch, press **Publish app** there.

---

_Later phases will add: deploying to Vercel, adding a moderator, changing limits, and restoring a backup._
