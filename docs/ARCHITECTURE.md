# Lake Street Coffee — Full Architecture & Feature Documentation

> **One-read guide:** this document explains every feature, every technology, *why* it was chosen, and how data flows — with diagrams — so a first-time viewer can grasp the entire system at once.
>
> **Interactive 3D tour:** open [`docs/presentation.html`](./presentation.html) in a browser for a spatial, layered walkthrough of the same architecture.

---

## Table of contents

1. [Project at a glance](#1-project-at-a-glance)
2. [Tech stack — what & why](#2-tech-stack--what--why)
3. [High-level architecture](#3-high-level-architecture)
4. [Directory map](#4-directory-map)
5. [Request / data flow diagrams](#5-request--data-flow-diagrams)
6. [Feature deep-dives](#6-feature-deep-dives)
   - [6.1 Public marketing site (WebGL scroll experience)](#61-public-marketing-site-webgl-scroll-experience)
   - [6.2 Menu system (DB + ISR + fallback)](#62-menu-system-db--isr--fallback)
   - [6.3 Authentication & roles (Better Auth)](#63-authentication--roles-better-auth)
   - [6.4 Reservations (public form → account → admin)](#64-reservations-public-form--account--admin)
   - [6.5 Admin dashboard](#65-admin-dashboard)
   - [6.6 Middleware & security layers](#66-middleware--security-layers)
7. [Database schema](#7-database-schema)
8. [Environment variables](#8-environment-variables)
9. [Rendering & caching strategy](#9-rendering--caching-strategy)
10. [Deployment & CI](#10-deployment--ci)
11. [Performance & accessibility notes](#11-performance--accessibility-notes)
12. [Quick reference — scripts & URLs](#12-quick-reference--scripts--urls)

---

## 1. Project at a glance

Lake Street Coffee is a **full-stack coffee-shop website**:

| Layer | What it does |
| --- | --- |
| **Public site** | Smooth-scroll, WebGL-powered one-page experience (videos, 3D cup, beans, photo ring) |
| **Menu** | Live from PostgreSQL, ISR-cached 5 min, instant refresh on admin edit, bundled fallback |
| **Auth** | Email/password sign-up & sign-in, `admin` / `customer` roles |
| **Reservations** | Public booking form → guests manage their own bookings → admins confirm/cancel |
| **Admin** | Reservation dashboard + full menu CRUD |
| **Hosting** | Vercel + Neon (serverless Postgres) + GitHub Actions CI |

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER (Client)                        │
│  Next.js RSC HTML · Tailwind CSS · Better Auth React client    │
│  Three.js scenes: #gl (main) + #ring (kitchen)                 │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS
┌────────────────────────────▼────────────────────────────────────┐
│                     VERCEL EDGE / NODE                         │
│  middleware.ts (cookie gate) → App Router pages & layouts      │
│  Server Components · Server Actions · Route Handlers           │
│  experience.ts (scroll engine) · createGL / initRing (WebGL)   │
└──────────────┬─────────────────────────────┬───────────────────┘
               │ Prisma (pooled)             │ Better Auth
┌──────────────▼──────────────┐   ┌──────────▼──────────────────┐
│        NEON POSTGRES        │   │  session / account / user   │
│  menu_item · reservation    │   │  (same DB, Prisma adapter)  │
│  user · session · account   │   └─────────────────────────────┘
│  verification               │
└─────────────────────────────┘
```

---

## 2. Tech stack — what & why

| Technology | Version | Role | **Why this one** |
| --- | --- | --- | --- |
| **Next.js (App Router)** | 15.5 | Framework: routing, RSC, ISR, server actions | One framework for UI *and* API — no separate backend; ISR gives CDN-cached pages with on-demand revalidation |
| **React** | 19 | UI library | Server Components ship zero JS for static parts; Actions replace REST for mutations |
| **TypeScript** | 5.9 | Static typing | Catches contract bugs between Prisma models, Zod schemas and UI before runtime |
| **Tailwind CSS** | 3.4 | Utility styling | Design tokens (colors/fonts) live in `tailwind.config.ts`; no CSS-in-JS runtime cost |
| **Three.js** | 0.170 | WebGL 3D | Video planes, procedural cup, instanced beans, photo ring — pure client, tree-shaken via `transpilePackages` |
| **Prisma** | 6.19 | ORM | Typed queries, migrations, `prisma studio`; schema is single source of truth |
| **Neon Postgres** | — | Serverless DB | Scales to zero, pooled connections for serverless, free tier; direct URL for migrations |
| **Better Auth** | 1.7 | Auth | Session cookies + password hashing + role hooks without rolling crypto; Prisma adapter shares our DB |
| **Zod** | 3.25 | Validation | Same schema validates server actions and forms; fails fast with typed errors |
| **Vercel** | — | Hosting | Zero-config Next.js deploys, preview URLs per PR, edge middleware |
| **GitHub Actions** | — | CI | Every PR: prisma validate → lint → typecheck → build (fails before merge) |
| **ESLint (next config)** | 9 | Linting | Enforces React hooks rules + Next.js core web vitals |

**Deliberately *not* used:** no Redux/SWR/React Query (server components + ISR are enough), no REST API layer (server actions cover mutations), no CSS-in-JS (Tailwind), no separate CMS (admin CRUD writes straight to Postgres).

---

## 3. High-level architecture

### 3.1 Component diagram

```mermaid
flowchart TB
  subgraph Client["Browser"]
    UI["HTML from RSC + Tailwind"]
    SH["SiteShell (loader, nav, cursor, #gl canvas)"]
    EXP["experience.ts — scroll engine"]
    GL["createGL — main WebGL scene<br/>video planes · cup · beans"]
    RING["initRing — kitchen photo ring"]
    AF["AuthForm / SignOutButton<br/>(better-auth/react)"]
    MF["MenuSection tabs (useState)"]
    RF["ReservationForm"]
  end

  subgraph Server["Vercel — Next.js server"]
    MW["middleware.ts<br/>cookie gate /admin /account"]
    P["page.tsx (ISR 300s)"]
    L["layout.tsx / admin layout"]
    SA["Server actions<br/>reserve · cancel · admin CRUD"]
    AH["/api/auth/[...all]<br/>Better Auth handler"]
    MENU["getMenu()"]
  end

  subgraph Data["Neon Postgres"]
    DB[("Prisma models")]
  end

  UI --> SH
  SH --> EXP
  EXP --> GL
  EXP --> RING
  AF --> AH
  MW -->|no cookie| LOGIN["/login"]
  MW -->|cookie| P
  P --> MENU --> DB
  SA --> DB
  AH --> DB
  RF --> SA
  MF -->|revalidatePath| P
```

### 3.2 Layered view (presentation ↔ logic ↔ data)

```mermaid
flowchart LR
  subgraph L1["Presentation layer"]
    A1["App Router pages<br/>/ · /login · /signup · /account · /admin"]
    A2["Components<br/>SiteShell · sections · auth · forms"]
    A3["globals.css + Tailwind"]
  end
  subgraph L2["Experience layer (client)"]
    B1["experience.ts<br/>smooth scroll · paging · reveals"]
    B2["webgl/createGL.ts<br/>videos · cup · beans"]
    B3["webgl/initRing.ts<br/>3D photo carousel"]
  end
  subgraph L3["Application layer (server)"]
    C1["Server actions + Zod"]
    C2["session.ts · requireAdmin"]
    C3["menu.ts · getMenu"]
    C4["auth.ts · Better Auth"]
  end
  subgraph L4["Data layer"]
    D1["Prisma client"]
    D2[("Neon PostgreSQL")]
  end
  L1 --> L2
  L1 --> L3
  L3 --> L4
```

---

## 4. Directory map

```
lake-street/
├── prisma/
│   ├── schema.prisma          # 6 models: MenuItem, Reservation, User, Session, Account, Verification
│   ├── seed.ts                # Loads FALLBACK_MENU if menu_item empty
│   └── migrations/            # SQL applied by prisma migrate
├── src/
│   ├── middleware.ts          # Optimistic session-cookie gate for /admin & /account
│   ├── data/menu.ts           # Bundled fallback menu + CATEGORY_ORDER
│   ├── lib/
│   │   ├── prisma.ts          # Singleton client + isDbConfigured
│   │   ├── auth.ts            # betterAuth server config + admin role hook
│   │   ├── auth-client.ts     # createAuthClient (browser)
│   │   ├── session.ts         # getSession / requireUser / requireAdmin
│   │   ├── menu.ts            # getMenu(): DB → fallback
│   │   ├── experience.ts      # Scroll engine + all UI behaviours
│   │   └── webgl/
│   │       ├── createGL.ts    # Main scene: media planes, cup, beans
│   │       └── initRing.ts    # Kitchen 3D photo ring (2nd context)
│   ├── components/
│   │   ├── SiteShell.tsx      # Fixed chrome + #smooth wrapper, boots experience
│   │   ├── ReservationForm.tsx
│   │   ├── auth/              # AuthShell, AuthForm, SignOutButton
│   │   └── sections/          # Hero, Marquee, Story, Pairing, Space, Kitchen, MenuSection, Visit
│   └── app/
│       ├── page.tsx           # Home — ISR revalidate=300, awaits getMenu()
│       ├── layout.tsx         # Fonts, metadataBase, globals.css
│       ├── actions.ts         # reserveSeat (public)
│       ├── login/ signup/     # Auth pages (server)
│       ├── account/           # Guest reservations + cancelMyReservation
│       ├── admin/             # requireAdmin layout, reservations, menu CRUD
│       ├── api/auth/[...all]/ # Better Auth catch-all handler
│       ├── robots.ts · sitemap.ts · icon.svg
│       └── globals.css        # Design system + section layouts
├── public/assets/             # Videos (scene-01..03) + kitchen photos
├── docs/                      # This documentation + 3D presentation
├── .github/workflows/ci.yml   # prisma validate, lint, typecheck, build
├── vercel.json                # Immutable cache for /assets/*
└── package.json               # Scripts & dependencies
```

---

## 5. Request / data flow diagrams

### 5.1 Page load — homepage (ISR)

```mermaid
sequenceDiagram
  participant B as Browser
  participant V as Vercel/Next
  participant MW as middleware
  participant P as page.tsx (ISR)
  participant M as getMenu()
  participant DB as Neon

  B->>V: GET /
  V->>P: Serve from ISR cache (if < 300s old)
  alt cache miss / stale
    P->>M: await getMenu()
    M->>DB: menuItem.findMany(isAvailable)
    alt DB OK
      DB-->>M: rows
      M-->>P: grouped Menu
    else DB down / no DATABASE_URL
      M-->>P: FALLBACK_MENU (bundled)
    end
    P-->>V: HTML (sections + menu props)
  end
  V-->>B: HTML 200
  B->>B: experience.ts boots → WebGL videos play
```

### 5.2 Sign-up → admin role assignment

```mermaid
sequenceDiagram
  participant U as User
  participant AF as AuthForm (client)
  participant API as /api/auth/sign-up
  participant H as auth.ts hook
  participant DB as Neon

  U->>AF: email + password (+ name)
  AF->>API: POST better-auth sign-up
  API->>H: databaseHooks.user.create.before
  H->>H: role = ADMIN_EMAILS.includes(email) ? "admin" : "customer"
  H->>DB: INSERT user (role set server-side, input:false)
  DB-->>API: user row
  API-->>AF: session cookie set
  AF->>AF: router.push(next || /account)
```

### 5.3 Reservation lifecycle

```mermaid
stateDiagram-v2
  [*] --> NEW: Public form / account form<br/>(Zod + honeypot)
  NEW --> CONFIRMED: Admin clicks Confirm<br/>setReservationStatus
  NEW --> CANCELLED: Admin cancels OR<br/>guest cancelMyReservation
  CONFIRMED --> CANCELLED: Admin / guest
  CANCELLED --> [*]
```

### 5.4 Admin menu edit → instant homepage refresh

```mermaid
flowchart LR
  A["Admin saves item<br/>updateMenuItem action"] --> B["requireAdmin() ✓"]
  B --> C["prisma.menuItem.update"]
  C --> D["refreshMenu()"]
  D --> E["revalidatePath('/')"]
  D --> F["revalidatePath('/admin/menu')"]
  E --> G["Next ISR drops cache"]
  G --> H["Next visitor gets fresh HTML"]
```

---

## 6. Feature deep-dives

### 6.1 Public marketing site (WebGL scroll experience)

**Files:** `src/components/SiteShell.tsx`, `src/lib/experience.ts`, `src/lib/webgl/createGL.ts`, `src/lib/webgl/initRing.ts`, `src/components/sections/*`

#### Sections (top → bottom)

| # | Section | ID | Highlights |
| - | --- | --- | --- |
| 1 | Hero | `#top` | Full-bleed `scene-01` video plane, left dark gradient, CTAs |
| — | Marquee | — | Scroll-parallax text strip (`data-speed`) — *not* a paging stop |
| 2 | Story | `#story` | Copy + animated stats (2016 / 9 / 60); 3D cup anchor |
| 3 | Pairing | `#pairing` | `scene-02` video, price tags, caption **outside** video |
| 4 | Space | `#space` | `scene-03` video, header **outside** video |
| 5 | Kitchen | `#kitchen` | Second WebGL context: draggable 3D photo ring (16 images) |
| 6 | Menu | `#menu` | Client tabs → server-provided menu list, centered, warm gradient bg |
| 7 | Visit | `#visit` | Hours / Find us / Reservation form cards + footer |

#### How `initExperience()` works (one `useEffect` in SiteShell)

1. **Smooth scroll** — native `scrollY` drives a damped `translate3d` on fixed `#smooth`; `body.height` mirrors content height (ResizeObserver + fonts.ready re-measure).
2. **One-gesture-one-section paging** — only when `matchMedia("(min-width: 900px)")`:
   - Stops = unique offsets of `#smooth > section` + max scroll.
   - Wheel / keyboard / vertical swipe → `page(dir)` → cubic-eased tween (900–1500 ms) with lock window.
   - Small screens: free native scroll (paging handlers no-op).
3. **WebGL main scene** (`createGL`):
   - **Media planes** — one plane per `.media`; custom shader does rounded-rect alpha, cover-fit, scroll-velocity bulge, warm grade, vignette; `<800px` uses mobile video (`data-video-m`).
   - **Cup** — procedural lathe geometry + canvas latte-art texture; each frame snaps to nearest `.cup-anchor`.
   - **Beans** — 64 `InstancedMesh` with parallax; damped hide when overlapping text/media/kitchen.
   - **Perf** — layout boxes measured on resize (`docTop`), never `getBoundingClientRect` per frame.
4. **Kitchen ring** (`initRing`) — independent WebGL context; 16 extruded cards on a ring; drag-spin + idle rotate; pauses when off-screen.
5. **UI extras** — IntersectionObserver reveals, stat counters, custom cursor, progress bar, nav hide/show, loader (waits for hero video or 4 s timeout), marquee parallax, card tilt (mouse only, ≥900 px).

**Fallback:** if WebGL fails, plain `<video>` tags are injected into each `.media`.

---

### 6.2 Menu system (DB + ISR + fallback)

**Files:** `src/lib/menu.ts`, `src/data/menu.ts`, `src/app/page.tsx`, `src/app/admin/actions.ts`, `prisma/seed.ts`

```
getMenu()
  ├─ !DATABASE_URL? ──────────────► FALLBACK_MENU
  ├─ prisma.menuItem.findMany() ───► empty? ──► FALLBACK_MENU
  ├─ error? ───────────────────────► log + FALLBACK_MENU
  └─ success ──► group by category ──► order CATEGORY_ORDER ──► Menu
```

| Concern | Mechanism |
| --- | --- |
| Freshness | ISR `revalidate = 300` (5 min) |
| Instant update after admin edit | `revalidatePath("/")` in `refreshMenu()` |
| Resilience | Bundled `FALLBACK_MENU` (16 items, 4 categories) |
| Seed | `npm run db:seed` — only inserts if table empty |
| Client UX | `MenuSection` keeps tab state; `key={active}` replays item stagger |

**Why ISR instead of always-dynamic?** Marketing homepage is read-heavy; CDN serves static HTML; admin edits invalidate instantly — best of both.

---

### 6.3 Authentication & roles (Better Auth)

**Files:** `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/session.ts`, `src/middleware.ts`, `src/app/api/auth/[...all]/route.ts`, `src/components/auth/*`

| Piece | Responsibility |
| --- | --- |
| `auth.ts` | `betterAuth()` with Prisma adapter, email+password (min 8), `role` field **`input: false`** (client cannot set it), `databaseHooks` assigns admin from `ADMIN_EMAILS`, `nextCookies()` plugin last |
| `route.ts` | `toNextJsHandler(auth)` → all `/api/auth/*` endpoints |
| `session.ts` | `getSession()`, `requireUser()` → redirect `/login`, `requireAdmin()` → redirect `/account` if not admin |
| `auth-client.ts` | `createAuthClient()` for forms/buttons in the browser |
| `middleware.ts` | **Optimistic** gate: no session *cookie* → redirect `/login?next=…`. Real validation is always server-side |

**Why Better Auth?** Sessions, hashing, CSRF-safe cookies, and Prisma adapter in one dependency — we only add a role column and a signup hook.

**Roles:** `admin` | `customer` — plain string on `user.role`. Promotion: (a) email in `ADMIN_EMAILS` at signup, (b) manual DB update.

---

### 6.4 Reservations (public form → account → admin)

**Files:** `src/app/actions.ts`, `src/app/account/*`, `src/components/ReservationForm.tsx`, `prisma/schema.prisma` (`Reservation`)

| Step | Actor | Code path | Guards |
| --- | --- | --- | --- |
| Create | Anyone | `reserveSeat` server action | Zod (name/email/date≥today/guests 1–12), honeypot `company`, optional session links `userId` |
| List own | Guest | `/account` page (`force-dynamic`) | `requireUser()`; matches `userId` **or** email |
| Cancel own | Guest | `cancelMyReservation` | Ownership predicate in `updateMany` |
| Confirm/Cancel any | Admin | `setReservationStatus` | `requireAdmin()` + Zod enum `NEW\|CONFIRMED\|CANCELLED` |

**Status machine:** `NEW → CONFIRMED | CANCELLED`, `CONFIRMED → CANCELLED` (terminal).

**Why honeypot?** Free bot filter on a public form without captcha UX cost.

---

### 6.5 Admin dashboard

**Files:** `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/admin/menu/page.tsx`, `src/app/admin/actions.ts`

| Page | Features |
| --- | --- |
| `/admin` | 3 stat cards (awaiting / upcoming / all-time), table of next 200 upcoming reservations, Confirm & Cancel buttons |
| `/admin/menu` | Create form (category datalist), per-row edit (name, description, price, position, visible checkbox), delete |

**Every admin server action re-runs `requireAdmin()`** — hiding UI buttons is not security.

**Menu CRUD → homepage:** each mutation calls `refreshMenu()` → `revalidatePath("/")`.

---

### 6.6 Middleware & security layers

```mermaid
flowchart LR
  R[Request] --> M["middleware.ts<br/>session cookie present?"]
  M -->|No| L["Redirect /login?next="]
  M -->|Yes| P["Page / layout"]
  P --> RA["requireAdmin() / requireUser()<br/>real role check in DB session"]
  RA -->|Fail| X["Redirect /login or /account"]
  RA -->|OK| A["Admin UI / action"]
  A --> AA["Action re-checks requireAdmin()"]
```

| Control | Where |
| --- | --- |
| Cookie gate | `middleware.ts` (`/admin/*`, `/account/*`) |
| Role check (page) | `admin/layout.tsx` → `requireAdmin()` |
| Role check (mutation) | every admin server action |
| Role not client-settable | `additionalFields.role.input: false` |
| Open-redirect guard | `AuthForm.safeNext()` — path must start `/`, not `//` |
| Honeypot | reservation form |
| Noindex | `robots.ts` disallows `/admin`, `/account`, `/api/`; metadata `robots` on those pages |
| Secrets | `.env*` gitignored; CI uses dummy values |

---

## 7. Database schema

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ Account : has
  User ||--o{ Reservation : makes
  Reservation }o--|| User : "optional link"

  User {
    string id PK
    string name
    string email UK
    boolean emailVerified
    string role "admin | customer"
    datetime createdAt
    datetime updatedAt
  }
  Session {
    string id PK
    string token UK
    datetime expiresAt
    string userId FK
  }
  Account {
    string id PK
    string providerId
    string userId FK
    string password "hashed, email provider"
  }
  Verification {
    string id PK
    string identifier
    string value
    datetime expiresAt
  }
  Reservation {
    string id PK
    string name
    string email
    date date
    int guests
    string status "NEW|CONFIRMED|CANCELLED"
    string userId FK
    datetime createdAt
  }
  MenuItem {
    int id PK
    string category
    string name
    string description
    decimal price
    int position
    boolean isAvailable
  }
```

**Connection strings:** `DATABASE_URL` = Neon **pooled** (runtime), `DIRECT_URL` = Neon **direct** (`prisma migrate` only).

---

## 8. Environment variables

| Variable | Consumer | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Prisma schema, `prisma.ts` (`isDbConfigured`) | Pooled Postgres — gates DB vs fallback paths |
| `DIRECT_URL` | Prisma migrate | Direct connection for migrations |
| `BETTER_AUTH_SECRET` | Better Auth | Session signing secret (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | Better Auth | Must equal site origin (`http://localhost:3000` / prod domain) |
| `ADMIN_EMAILS` | `auth.ts` hook | Comma-separated emails → `role: admin` at signup |
| `NEXT_PUBLIC_SITE_URL` | `layout.tsx`, `robots`, `sitemap` | Canonical origin for metadata |

Files: `.env.example` (template) → copy to `.env` (Prisma CLI) **and** `.env.local` (Next.js).

---

## 9. Rendering & caching strategy

| Route | Mode | Why |
| --- | --- | --- |
| `/` | **ISR** `revalidate = 300` | Static-friendly marketing page; 5-min freshness + instant `revalidatePath` |
| `/login`, `/signup` | Static shell | No per-user data at build |
| `/account`, `/admin`, `/admin/menu` | `force-dynamic` | Always fresh per-session data |
| `/robots.txt`, `/sitemap.xml` | Metadata routes | Generated from env |
| `/assets/*` | `Cache-Control: immutable` 1 year | Large videos — never change URL content |

```mermaid
flowchart TB
  subgraph Cache["ISR cache (CDN)"]
    H["HTML for /"]
  end
  T["300s timer"] -->|stale| R["Revalidate: getMenu()"]
  E["Admin menu action"] -->|revalidatePath| R
  R --> H
```

---

## 10. Deployment & CI

**GitHub Actions** (`.github/workflows/ci.yml`) on `main` push + all PRs:

1. `npm ci` (Node 22, npm cache)
2. `npx prisma validate`
3. `npm run lint`
4. `npm run typecheck`
5. `npm run build` (dummy env — site falls back to bundled menu)

**Vercel deploy:**

1. Import repo → add production env vars
2. `npm run db:deploy` + `npm run db:seed` against prod `DIRECT_URL`
3. Push to `main` → auto-deploy; PRs → preview URLs
4. Domain → update `BETTER_AUTH_URL` + `NEXT_PUBLIC_SITE_URL`

**Why dummy CI env?** Build must succeed without secrets; menu fallback keeps homepage buildable.

---

## 11. Performance & accessibility notes

| Area | Technique |
| --- | --- |
| Scroll perf | Layout measured once per resize; per-frame only `docTop - scroll` |
| WebGL | Pixel ratio ≤ 1.5; beans as `InstancedMesh`; ring pauses off-screen; ACES tone mapping |
| Video | Mobile variants `<800px`; play only near viewport (IntersectionObserver); first video prioritized |
| JS | Server Components for pages; client islands only where state exists (tabs, forms, shell) |
| Fonts | Variable Fraunces + Inter via `@fontsource` (self-hosted) |
| Motion | `prefers-reduced-motion` short-circuits transitions & paging tweens |
| Touch | Paging disabled `<900px`; free native scroll; `touch-action: pan-y` on ring |
| Cursor | Hidden on `hover: none` devices |

---

## 12. Quick reference — scripts & URLs

```bash
npm install            # postinstall: prisma generate
npm run dev            # http://localhost:3000
npm run build          # prisma generate && next build
npm run start
npm run lint
npm run typecheck
npm run db:migrate     # prisma migrate dev
npm run db:deploy      # prisma migrate deploy (prod)
npm run db:seed
npm run db:studio
```

| URL | Purpose |
| --- | --- |
| `/` | Public site |
| `/signup` · `/login` | Auth |
| `/account` | Guest reservations |
| `/admin` · `/admin/menu` | Admin (role-gated) |
| `/api/auth/*` | Better Auth endpoints |
| `docs/presentation.html` | **3D architecture tour** |

---

*Document generated from the live codebase. Companion: [presentation.html](./presentation.html) — interactive 3D layered architecture.*
