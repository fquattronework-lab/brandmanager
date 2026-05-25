# Brand Manager — Deployment Guide

A professional ecommerce brand management app built with React, Supabase, and Tailwind CSS.

## What's included
- Team login (email + password via Supabase Auth)
- Dashboard with all brands, MoM growth, ROAS, issues at a glance
- Per-brand tabs: Tasks, Issues, Advertising, Roadmap, Sales data
- Fully editable — click any field to edit inline
- Real-time save to database — all teammates see the same data

---

## Step 1 — Set up Supabase (free, ~5 minutes)

1. Go to **https://supabase.com** and create a free account
2. Click **New project**, give it a name (e.g. "brand-manager"), set a database password, choose a region close to you
3. Wait ~2 minutes for the project to spin up
4. In the left sidebar, click **SQL Editor**
5. Copy the entire contents of **`supabase_schema.sql`** and paste it into the editor, then click **Run**
   - This creates all your tables (brands, tasks, issues, sales_data, ad_data, roadmap_items)
6. In the left sidebar, go to **Settings → API**
7. Copy two values — you'll need them shortly:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

---

## Step 2 — Add your environment variables

1. In this project folder, copy `.env.example` to a new file called `.env`:
   ```
   cp .env.example .env
   ```
2. Open `.env` and fill in your values:
   ```
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJyour-anon-key-here
   ```

---

## Step 3 — Run locally (optional, to test first)

Make sure you have **Node.js 18+** installed (https://nodejs.org).

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser. Create an account and start adding brands.

---

## Step 4 — Deploy to Vercel (free, ~5 minutes)

Vercel gives you a real URL your team can access from anywhere.

1. Go to **https://vercel.com** and sign up with your GitHub account
2. Push this project to a GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "initial commit"
   # Create a new repo on github.com, then:
   git remote add origin https://github.com/yourusername/brand-manager.git
   git push -u origin main
   ```
3. On Vercel, click **Add New → Project**, select your GitHub repo
4. Before clicking Deploy, click **Environment Variables** and add:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
5. Click **Deploy**
6. In ~1 minute you'll get a URL like `https://brand-manager-abc123.vercel.app`

---

## Step 5 — Invite your team

**Option A — Invite via Supabase (simplest):**
1. Go to your Supabase project → **Authentication → Users**
2. Click **Invite user** and enter your teammate's email
3. They'll get an email with a magic link to set their password

**Option B — Self sign-up:**
Share your Vercel URL with teammates. They can click "Sign up" on the login page to create their own accounts.

All teammates who sign in see the same brands, tasks, issues, and data in real time.

---

## Updating the app later

When you add new features:
```bash
git add .
git commit -m "describe what changed"
git push
```
Vercel automatically redeploys. Your team gets the update within ~1 minute with no downtime.

---

## Tech stack
- **React 18** + **Vite** — fast modern frontend
- **Supabase** — Postgres database + authentication (free tier: 500MB storage, unlimited auth users)
- **Tailwind CSS** — utility-first styling
- **React Router** — page navigation
- **date-fns** — date formatting

## Free tier limits (Supabase)
The free Supabase tier is generous for a team this size:
- 500MB database storage (easily handles 100+ brands with years of data)
- Unlimited authenticated users
- 50,000 monthly active users
- No credit card required

You won't need to upgrade unless you're running thousands of brands.
