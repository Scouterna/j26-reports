# j26-reports

Purpose-built reports for Jamboree26 — one page per custom report. The app reads
from the Scoutnet Project API (no database of its own) and renders each report
behind the shared j26 authentication.

Built with TanStack Start (React + Nitro SSR) and Material-UI. Mounted at
`/_services/reports` on the shared domain.

The first report is a **staff roster** proof-of-concept (confirmed people across
all configured projects, with a check-in filter) that exercises the whole
pipeline. The real staff-dietary-per-day report is future work (see `CLAUDE.md`).

## Prerequisites

- Node.js + [pnpm](https://pnpm.io/)

## Setup

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Configure environment**

   ```bash
   cp .env.local.template .env.local
   ```

   Fill in the staff/participants project ids + API keys (`STAFF_PROJECT_ID`,
   `STAFF_MEMBER_KEY`, `PARTICIPANTS_PROJECT_ID`, `PARTICIPANTS_MEMBER_KEY`, …)
   and, if needed, `KEYCLOAK_DISCOVERY_URL`. To build the UI without live
   Scoutnet credentials, set `USE_FIXTURES=true` and drop fixture files at
   `./fixtures/participants-<id>.json`.

3. **Start the dev server**

   ```bash
   pnpm dev
   ```

## Authentication

Authentication uses the shared `j26-auth` service (cookie `j26-auth_access-token`,
verified as a Keycloak JWT). Like the other j26 apps, local auth requires the
`j26-cli` dev tool:

```bash
npm install -g @scouterna/j26-cli
```

Place the `.j26.local.yaml` config (from an admin) in the project root and run
`j26 up`; the app is then reachable at https://local.j26.se/reports.

Two coordination items on the auth side:
- this app's host must be in the auth service's `ALLOWED_REDIRECT_DOMAINS`;
- a Keycloak client `j26-reports` with roles must exist (roles are read from
  `resource_access["j26-reports"].roles`).

## Data

Reports read from a fixed set of Scoutnet projects (a staff/funktionär project
and the participants project), configured via flat per-project env vars.
Responses are cached in memory (TTL + serve-stale); nothing is written to disk
at runtime. `POST /_services/reports/api/refresh` clears the cache.

## Commands

```bash
pnpm dev       # Dev server (port 3000)
pnpm build     # Production build (Nitro .output/)
pnpm test      # Run tests (Vitest)
pnpm lint      # Lint with Biome
pnpm format    # Format with Biome
pnpm check     # Lint + format combined
```
