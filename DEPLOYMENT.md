# FeedbackHub — Deployment Guide

## Quick Start (Local Dev)

```bash
# 1. Install dependencies
npm install

# 2. Copy env file
cp .env.local.example .env.local

# 3. Fill in your Supabase credentials in .env.local

# 4. Start dev server
npm run dev
```

---

## Step 1 — Create Supabase Project

1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Choose a name, region, and strong database password
3. Wait ~2 min for provisioning

---

## Step 2 — Run Database Schema

1. In Supabase Dashboard → **SQL Editor** → **New query**
2. Paste the entire contents of `supabase/schema.sql`
3. Click **Run** — this creates all tables, RLS policies, and the auto-profile trigger

---

## Step 3 — Configure Authentication

In Supabase Dashboard → **Authentication → Providers**:
- **Email** is enabled by default ✓

In **Authentication → URL Configuration**:
- **Site URL**: `https://your-app.vercel.app` (your production URL)
- **Redirect URLs**: Add `https://your-app.vercel.app/**`

---

## Step 4 — Get API Keys

In Supabase Dashboard → **Project Settings → API**:
- Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- Copy **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## Step 5 — Deploy to Vercel

### Option A: GitHub → Vercel (Recommended)

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project**
3. Import your GitHub repository
4. Add environment variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL      = https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJ...
   ```
5. Click **Deploy** — Vercel auto-detects Next.js

### Option B: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
# Follow prompts, add env vars when asked
```

---

## Step 6 — Create Your First Admin

After deploying:

1. Visit your app and **Sign Up** with your email — select **Admin** role
2. In Supabase SQL Editor, verify your profile has `role = 'admin'`:
   ```sql
   SELECT id, full_name, email, role FROM profiles;
   ```
3. If the role is wrong, fix it:
   ```sql
   UPDATE profiles SET role = 'admin' WHERE email = 'your@email.com';
   ```

---

## Folder Structure

```
src/
├── app/
│   ├── (auth)/           # Login, signup, reset password
│   ├── (app)/
│   │   ├── admin/        # Admin dashboard, forms, analytics, submissions, users
│   │   └── student/      # Student dashboard, submit form, my submissions
│   ├── layout.tsx         # Root layout with Toaster
│   ├── page.tsx           # Auth-aware redirect
│   └── globals.css
├── components/
│   ├── layout/           # Sidebar, Header, DashboardShell
│   ├── admin/            # MetricCard, QuestionBuilder
│   ├── charts/           # TrendChart, RatingChart, FormResponseChart
│   └── ui/               # Badge, Modal, EmptyState, LoadingSpinner
├── lib/
│   ├── supabase/         # Browser + server clients
│   └── utils.ts          # cn(), formatDate(), exportToCSV()
├── middleware.ts          # Auth + role-based route protection
└── types/
    └── index.ts          # All TypeScript types
supabase/
└── schema.sql            # Full DB schema with RLS
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous/public key |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Backend/DB/Auth | Supabase |
| Charts | Recharts |
| Icons | Lucide React |
| Notifications | React Hot Toast |
| Deployment | Vercel |
