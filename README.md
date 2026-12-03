# Lake Street Coffee

Smooth-scrolling, WebGL-powered coffee shop site, now a full-stack app: public site, reservations, guest accounts and an admin dashboard.

## Preview
https://coffee-shop-sigma-six.vercel.app/

## 📚 Documentation

| Doc | What it is |
| --- | --- |
| **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** | Full architecture & feature guide — every feature, every technology *why*, data-flow + ER + security diagrams |
| **[docs/presentation.html](./docs/presentation.html)** | Interactive **3D architecture tour** — open in a browser: orbit layered stack, click layers, explore flow / DB / security views |

> First time here? Read ARCHITECTURE.md top-to-bottom, then open presentation.html for the spatial overview.

| Requirement | Technology |
| --- | --- |
| Frontend | Next.js 15 (App Router, React 19, ISR) + Tailwind CSS 3 + Three.js |
| Backend | Next.js server components, server actions, route handlers |
| Database | PostgreSQL |
| Database hosting | Neon |
| Database communication | Prisma |
| Authentication | Better Auth (email + password, `admin` / `customer` roles) |
| Code management | GitHub (CI: prisma validate, lint, typecheck, build) |
| Application hosting | Vercel |
| Domain | Your purchased domain (see below) |

## What's in it

- `/` – the animated site. The menu is read from Neon (cached 5 min, refreshed instantly when an admin edits it). Falls back to the bundled menu if the database is unreachable.
- Reservation form → `Reservation` table (name, email, date, guests). Linked to the account when the guest is signed in.
- `/signup`, `/login`, `/account` – guests see and cancel their own reservations.
- `/admin` – confirm/cancel reservations, stats. `/admin/menu` – add, edit, hide, delete menu items.
- Admin access: every admin page **and** every admin server action checks the role on the server. `middleware.ts` is only a first, optimistic gate.

## Project structure

```
prisma/
  schema.prisma           MenuItem, Reservation + Better Auth tables (User has a `role`)
  seed.ts                 loads the starter menu
src/
  app/
    page.tsx              public site (ISR)
    actions.ts            reservation server action
    login/ signup/ account/ admin/    auth + dashboard
    api/auth/[...all]/    Better Auth handler
  lib/
    prisma.ts auth.ts auth-client.ts session.ts menu.ts
    experience.ts webgl/  scroll + 3D (unchanged)
  middleware.ts           redirects signed-out visitors away from /admin and /account
```

## Run locally

```bash
npm install                      # also runs `prisma generate`
cp .env.example .env.local       # fill in the values (see below)
cp .env.example .env             # Prisma CLI reads .env, Next.js reads .env.local
npx prisma migrate dev --name init   # creates the tables in Neon (+ prisma/migrations, commit it)
npm run db:seed                  # starter menu
npm run dev
```

### 1. Neon
Create a project at [neon.tech](https://neon.tech) → **Connect**. Copy the **pooled** string into `DATABASE_URL` and the **direct** string into `DIRECT_URL`.

### 2. Better Auth
`BETTER_AUTH_SECRET` = `openssl rand -base64 32`. `BETTER_AUTH_URL` = the URL the site runs on. Put your own email in `ADMIN_EMAILS`, then **sign up with that email at `/signup`** – that account becomes admin. (To promote someone later: set `role = 'admin'` on their row in the `user` table.)

## Deploy

1. Push to GitHub: `git remote add origin git@github.com:<you>/lake-street.git && git push -u origin main`
2. Vercel → **Add New → Project** → import the repo.
3. Add the env vars from `.env.example` (production values; `BETTER_AUTH_URL` / `NEXT_PUBLIC_SITE_URL` = your domain).
4. Apply migrations to the production database from your machine: `npm run db:deploy` (with the production `DIRECT_URL`), then `npm run db:seed`.
5. Deploy. Every push to `main` redeploys; every PR gets a preview URL.
6. Domain: Vercel → project → **Settings → Domains** → add your domain and set the DNS records Vercel shows you. Then update `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` to it and redeploy.

> Preview deployments get their own URLs, so Better Auth sign-in only works there if `BETTER_AUTH_URL` matches that URL. Test auth on the production domain or locally.

## Scripts

`dev` · `build` · `start` · `lint` · `typecheck` · `db:migrate` · `db:deploy` · `db:push` · `db:seed` · `db:studio`

## Notes

- The ~36 MB of videos in `public/assets` are served with long-lived cache headers (`vercel.json`). For production consider moving them to a CDN / Vercel Blob to keep the repo small.
- The scroll experience is imperative by nature (WebGL + damped transform) and lives in `lib/`, started/stopped by one `useEffect` in `SiteShell`.
