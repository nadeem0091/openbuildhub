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

## F. File scanner (Phase 3)

Uploaded files go to a locked **quarantine** bucket. The **scanner** (folder `worker/`) checks each one and never runs it:
blocked-files list → size → real file type → archive check (zip bombs, hidden programs) → **ClamAV** antivirus →
known-malware database (MalwareBazaar, optional) → Windows/Android signature. Clean files from trusted makers are approved
automatically; everything else waits for a moderator at **/admin/moderation**.

### F1. On your laptop
1. Docker Desktop must be running.
2. `worker/.env` holds the scanner's keys (already filled in for your laptop; never uploaded).
3. Start it (first start downloads virus signatures, about 5 minutes):

```powershell
cd worker; docker compose up -d; cd ..
```

4. See what it is doing:

```powershell
docker compose -f worker/docker-compose.yml logs worker --tail 20
```

Stop it with `docker compose -f worker/docker-compose.yml down` (it uses about 1 GB of memory while running).

Test accounts on the laptop: **admin-team@sample.test** (admin), **moderator-team@sample.test** (moderator) and **new-maker@sample.test** (brand-new maker, every file goes to review). Password: **sample-pass-123**. The admin area is at http://localhost:3000/admin.

### F2. Optional: known-malware lookup
1. Go to **auth.abuse.ch**, sign in (e.g. with GitHub or Google) and copy your **Auth-Key**.
2. Paste it into `worker/.env` after `MALWAREBAZAAR_KEY=` (never in chat). Restart the scanner.

### F3. Download secret (needed online, before launch)
Downloads are signed with a secret that the website and the database share.
1. Make a long random value: open PowerShell and run

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | % { $_.ToString('x2') })
```

2. Online database: Supabase dashboard → **SQL Editor**, run (paste your value in place of the dots):

```sql
insert into private.app_secrets (name, value) values ('download_signing', '........');
```

3. Website hosting (Vercel, Phase 7): add the same value as `DOWNLOAD_SECRET`.

### F4. The scanner server (Hetzner, before launch)
The scanner needs its own small server so it keeps running when your laptop is off.
1. Go to **hetzner.com/cloud** → **Sign up**. Verify your email; Hetzner may ask for ID or a small prepayment (normal).
2. Turn on two-factor login (account menu → Security).
3. Create a project called **OpenBuild Hub**. Don't create a server yet — tell me "Hetzner done" and I'll give the exact server steps
   (a 4 GB server, about €5 a month).

---

## G. Go live for free (Phase 7)

You need no money for this. Do the steps in order; tell me after each one and I'll do my part.

### G1. Vercel account (5 minutes)
1. Go to **vercel.com** → **Sign Up** → choose **Hobby** (free) → **Continue with GitHub** and use your GitHub account (nadeemmuhammad252@gmail.com).
2. Tell me "Vercel done". Don't import the project yet; I'll give the exact clicks.

### G2. Database online (I do it, you approve)
I run `npx supabase db push` (first a "dry run" that only shows what would change). You may see a browser window asking you to log in to Supabase: click **Authorize**.

### G3. Secret for downloads and legal requests
1. In PowerShell, make a random value:

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | % { $_.ToString('x2') })
```

2. Supabase dashboard → **SQL Editor** → paste, put your value between the quotes, **Run**:

```sql
insert into private.app_secrets (name, value) values ('download_signing', 'PASTE-HERE');
```

3. Keep the value for step G4 (Vercel). Never send it in chat.

### G4. Put the website on Vercel
1. Vercel → **Add New… → Project** → pick **openbuildhub** from GitHub → **Import**.
2. Project name: **openbuildhub** (if Vercel says it's taken, use the name it suggests and tell me the address).
3. Open **Environment Variables** and add the values from `docs/DEPLOYMENT.md` (copy them from your `.env.local`; `DOWNLOAD_SECRET` is the value from G3; `NEXT_PUBLIC_SITE_URL` is `https://openbuildhub.vercel.app`).
4. Click **Deploy**. When it's done, open the address and tell me.
5. **Settings → Functions → Function Region** → choose **Mumbai (bom1)** → Save → **Deployments → Redeploy**.

### G5. Sign-in settings
Supabase dashboard → **Authentication → URL Configuration**:
- **Site URL**: `https://openbuildhub.vercel.app`
- **Redirect URLs** → **Add URL**: `https://openbuildhub.vercel.app/auth/callback**`

### G6. Emails (free)
Supabase's own email sender only works for testing. I'll give you the exact steps for a free sender (Brevo free plan, or Gmail with an "app password") when we reach this step.

### G7. Make yourself admin online
Sign up on the live site with your own email, then run the SQL from section D in the Supabase SQL Editor.

### G8. Every week: backup
Free databases have no backup you can download, so make your own:

```powershell
node scripts/backup.mjs
```

It saves a copy in the `backups` folder (never uploaded). Copy that folder to a USB drive or Google Drive too.

### Free plan facts
- Supabase pauses a free project after **7 days without visitors**. Open the site once a week (or restore it with one click in the dashboard).
- File uploads stay off online until there is a scanning server. Makers use download links (GitHub, Play Store…).
- Before telling many people about the site, have a lawyer read the Terms and Privacy pages.

---

_Later phases will add: deploying to Vercel, adding a moderator, changing limits, and restoring a backup._
