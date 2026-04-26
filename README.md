# Smart Parking — Sangmyung University

Mobile-first web app for ID-based, time-slot parking reservations. Built with
Next.js 14, Prisma, PostgreSQL (Supabase), and deployed on Vercel.

## Stack

- **Next.js 14** (App Router, TypeScript) — UI + API routes in one app
- **Prisma** + **PostgreSQL** (Supabase)
- **Tailwind CSS** (mobile-first) with bottom tab navigation
- **JWT** auth (hand-rolled, `jose` + bcrypt), httpOnly cookie
- **React Query** for client data fetching

## Getting started

### 1. Create a Supabase project

1. Go to https://supabase.com → new project.
2. In **Project Settings → Database**, copy both connection strings:
   - **Transaction pooler** (port **6543**) → `DATABASE_URL`
   - **Direct** (port **5432**) → `DIRECT_URL`

### 2. Configure env

```bash
cp .env.example .env
# Fill in DATABASE_URL, DIRECT_URL, JWT_SECRET (generate with: openssl rand -base64 32)
```

### 3. Install & migrate

```bash
pnpm install
pnpm db:migrate   # creates tables in Supabase
pnpm db:seed      # seeds P1..P100 and default admin
```

Default admin: `universityId=admin`, `password=admin123` (override with
`SEED_ADMIN_ID` / `SEED_ADMIN_PASSWORD`).

### 4. Run locally

```bash
pnpm dev
```

Open http://localhost:3000 — best viewed at mobile viewport size.

## Features (MVP)

- Register/login with university ID + password
- One vehicle per user (profile page)
- Parking map with 100 spots (P1–P100) in zones A/B/C, live status
- 2-hour reservations with transactional conflict safety (serializable
  isolation + `SELECT ... FOR UPDATE`)
- Cancel your own reservation
- Admin console — toggle student payment status, block users, view all
  reservations

## Deferred (next phase)

Schema is already in place (`Notification`, `PenaltyLog` tables), but the
business logic is deferred:

- Firebase Cloud Messaging push notifications
- Vercel Cron jobs: no-show auto-cancel (15 min), status transitions
- Reservation extension (+2h)
- Overstay handling & penalty log
- Statistics dashboard

## Deploy to Vercel

1. **Create a Supabase project** (supabase.com). From Project Settings →
   Database, copy:
   - **Transaction pooler** (port 6543) → `DATABASE_URL`
   - **Direct** (port 5432) → `DIRECT_URL`
2. **Import the repo** at [vercel.com/new](https://vercel.com/new).
3. In the Vercel project → Settings → Environment Variables, add:
   - `DATABASE_URL` — Supabase pooler URL
   - `DIRECT_URL`  — Supabase direct URL
   - `JWT_SECRET`  — output of `openssl rand -base64 32`
4. Deploy. The build command (`prisma generate && prisma migrate deploy &&
   next build`) auto-applies the initial migration on first deploy.
5. After first deploy, seed once — locally with prod env vars:

   ```bash
   DATABASE_URL=... DIRECT_URL=... pnpm db:seed
   ```

   This creates P1–P100 and the default admin (`admin` / `admin123`).

## Project layout

```
src/
├── app/
│   ├── (auth)/login, register        # auth pages
│   ├── (app)/map, reserve, my-reservations, profile
│   ├── (admin)/admin
│   └── api/auth, parking, reservations, me/vehicle, admin
├── components/                       # ParkingGrid, BottomNav, QueryProvider
├── lib/                              # prisma, auth (jose), api-client, utils, validators
└── middleware.ts                     # JWT cookie route guard (Edge runtime)
prisma/
├── schema.prisma
└── seed.ts
```

## Default accounts after seeding

| Role  | university ID | password   |
|-------|---------------|------------|
| Admin | `admin`       | `admin123` |

Register students/professors via `/register`. Admins toggle `paymentStatus`
for students from the admin console before they can make reservations.
    