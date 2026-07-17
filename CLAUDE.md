# j26-reports — notes for Claude

Purpose-built reports app for Jamboree26. **One page per custom report.** Less
generic than `j26-signupinfo` (no dynamic question discovery / chip columns);
each report hardcodes the questions and columns it needs. Reads from the Scoutnet
Project API — **owns no data, has no database.**

## Stack

- TanStack Start (React 19 + Nitro SSR), TypeScript (ESM, strict), pnpm, Vite 7.
- Material-UI v7 (`sx` prop + theme; no Tailwind/CSS modules). Copy `theme.ts`.
- Biome (tabs, double quotes). Run `pnpm check`.
- Path alias: `#/*` → `src/*`.

## Layout

- `src/lib/base.ts` — `BASE = "/_services/reports"`, the single source of truth
  for the mount path. Consumed by `vite.config.ts` and `src/router.tsx`.
- `src/lib/auth.ts`, `src/server/auth.ts` — auth, mirrored from `j26-platsbank`.
  Reads cookie `j26-auth_access-token`, verifies the Keycloak JWT via JWKS
  (`KEYCLOAK_DISCOVERY_URL`), roles from `resource_access["j26-reports"].roles`.
  `requireUser()` guards every report server fn.
- `src/routes/_authenticated.tsx` — requires a logged-in user (this is an
  internal tool; unlike platsbank it does not allow anonymous access).
- `src/server/scoutnet/` — the data layer:
  - `config.ts` — flat per-project env vars (`STAFF_*`, `PARTICIPANTS_*`) →
    `getStaffProject()` / `getParticipantsProject()` / `getAllProjects()`. The
    two projects are named in code, not configured as generic data (staff live
    in a funktionär project AND in the participants project).
  - `client.ts` — `@scouterna/scoutnet` client + `scoutnetGet` + `normalize`.
  - `cache.ts` — in-memory TTL cache + serve-stale; dev fixture mode via
    `USE_FIXTURES=true` (reads `./fixtures/<key>.json`). No runtime disk writes.
  - `data.ts` — `getParticipants(project)`, `getAllPeople()`.
- `src/reports/<report>/` — one folder per report (server fn + logic).
- `src/routes/_authenticated/reports.<report>.tsx` — the report page.

## Adding a report

1. Add a `src/reports/<name>/report.ts` server fn (call `requireUser()` first,
   wrap in `withLogging`).
2. Add a `src/routes/_authenticated/reports.<name>.tsx` route (loader → server fn,
   MUI render, `useAppBarTitle(...)`).
3. Link it from `src/routes/_authenticated/index.tsx`.

## Reports

- **staff-roster** (`src/reports/staff-roster/`) — trivial proof-of-concept:
  merged roster across both projects, check-in filter. Touches only
  `name`/`fee`/`checked_in`.
- **staff-dietary** (`src/reports/staff-dietary/`) — the real dietary-per-day
  report. Module layout:
  - `constants.ts` — all hardcoded question/choice tables, taken from the live
    form defs (staff 43853, child 43854, participant 43844). Regenerate via the
    discovery script if forms change.
  - `values.ts` — defensive readers (multiselect = **array** of option ids,
    boolean = `"0"`/`"1"`, text = string).
  - `populations.ts` — classify `staff`(fee 32207) / `child`(32359, ignore guest
    32810) from the staff project; `leader-staff` from participants (fee 32348
    **or** checkbox `89316`). Dedupe by `member_no`, priority staff>leader>child.
  - `presence.ts` — staff/child period model: `presentDays = ⋃(selected-period
    days) − ⋃(absence days of checked periods)`; **child `91058` is positive**
    (attend-days, not absence); leader-staff fixed **25 Jul–1 Aug**.
  - `diet.ts` — allergens/prefs unified by Swedish label across the two form
    schemas; section gates; consent `90424` gates diet **only for leader-staff**
    (staff/child forms have no consent question).
  - `core.ts` — server-only orchestration (`runStaffDietaryReport`): fetch →
    classify → dedupe → presence+diet → filter → aggregates. **Not** a server fn,
    so both `report.ts` and `export.ts` reuse it.
  - `report.ts` / `export.ts` — the `createServerFn` entry points (auth-gated).
    Keep server-only imports (data/cache/node:fs, node-xlsx) reachable **only**
    through a server-fn handler or `core.ts`; a plain exported fn that pulls them
    into a client-imported module breaks the browser build.
