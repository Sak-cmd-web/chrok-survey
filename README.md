# Plov Chrok – Cambodia Community Road Flood Reporting Platform

**Plov Chrok** is a full-stack, privacy-first community web application that allows people in Cambodia to anonymously report flooded roads and dry alternative routes. Reports are stored in PostgreSQL with PostGIS spatial indexing for verification by administrators, geographical analysis, and future machine-learning flood prediction.

---

## Architecture Overview

This repository is structured as an npm workspaces monorepo with strict separation between frontend, backend, database, and shared validation:

```
plov-chrok/
├── apps/
│   ├── web/                 # Next.js (App Router) + TypeScript + Tailwind CSS + Leaflet
│   └── api/                 # NestJS + TypeScript + Prisma + PostgreSQL/PostGIS
│       └── prisma/
│           ├── schema.prisma
│           ├── migrations/  # SQL migrations enabling PostGIS + GIST spatial indexes
│           ├── data/        # Official Cambodia administrative areas (25 provinces, 210 districts, 1,654 communes)
│           └── seed.ts      # Seeds Cambodia areas + optional initial admin user
├── packages/
│   └── shared/              # Shared enums, Cambodia bounds, DTO types, and Zod schemas
├── docs/
│   ├── SECURITY.md          # Security architecture & design decisions
│   └── DEPLOYMENT.md        # Vercel + Railway production deployment guide
└── docker-compose.yml       # Local PostgreSQL 16 + PostGIS 3.4 container
```

### Key Features

- **Public Anonymous Reporting (`/report`)**:
  - Cascading Cambodian administrative area selectors (`Province / Capital` → `District / Khan` → `Commune / Sangkat`) backed by PostgreSQL.
  - Conditional flow: respondents whose nearby road has never flooded can skip detailed incident questions.
  - Interactive **Leaflet + OpenStreetMap** map pickers scoped to Cambodia with area search (Nominatim), click/tap pin placement, draggable pin adjustment, live latitude/longitude display, and explicit location confirmation.
  - Optional nearby **dry alternative road** mapping for route accessibility analysis.
  - Privacy-by-design: no user accounts, no names/phone numbers/home addresses, `Permissions-Policy: geolocation=()` to never probe device GPS.
- **Administrator Dashboard (`/admin`)**:
  - Protected by Argon2id password verification + HTTP-only `SameSite` JWT cookie authentication (`No public admin registration`).
  - Summary KPIs (`Total`, `Pending`, `Verified`, `Rejected`) and top-province breakdown.
  - Interactive Leaflet map displaying flood pins (color-coded by status) and toggleable dry roads.
  - Search, multi-field filtering, inline verification/rejection, full report editor modal, and safe **CSV** + **GeoJSON** export.

---

## Local Setup

### Prerequisites

- Node.js `>= 20` and npm `>= 10`
- PostgreSQL `16+` with **PostGIS `3.4+`** (recommended: Docker with `docker-compose.yml`, or Railway/hosted PostGIS)

### 1. Install Dependencies

```bash
npm install
npm run build:shared
```

### 2. Start PostgreSQL + PostGIS

Using Docker:

```bash
docker compose up -d
```

Wait until PostgreSQL is healthy (`docker compose ps`).

### 3. Configure Environment Variables

Copy the example environment files (never commit `.env` files):

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Update `apps/api/.env` with strong random secrets (`JWT_SECRET`, `FINGERPRINT_SECRET`) and a strong `ADMIN_SEED_PASSWORD` before seeding.

### 4. Generate Prisma Client, Run Migrations, and Seed Data

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

This creates all tables (`administrative_areas`, `flood_reports`, `flood_locations`, `dry_road_locations`, `admin_users`), enables the `postgis` extension, creates GIST spatial indexes, seeds all **1,654** Cambodian communes/sangkats across **25** provinces/capital and **210** districts/khans, and provisions the initial `SUPER_ADMIN` user if `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` are set.

### 5. Run Development Servers

In separate terminals (or using concurrently):

```bash
# Terminal 1: NestJS API on http://localhost:4000
npm run dev:api

# Terminal 2: Next.js Web on http://localhost:3000
npm run dev:web
```

- Public site: `http://localhost:3000`
- Flood reporting form: `http://localhost:3000/report`
- Admin login: `http://localhost:3000/admin/login`

---

## Testing & Verification

```bash
npm run typecheck
npm run test
npm run build
```

See [docs/SECURITY.md](docs/SECURITY.md) for security implementation details and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deploying to Vercel and Railway.
