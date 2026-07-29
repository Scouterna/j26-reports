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
- `src/lib/reports.ts` — **the report registry and the authorization model.**
  Access is per report, with no blanket role: `staff-dietary` → `diet:read`
  (pre-existing, already assigned in Keycloak — do **not** rename it to match the
  slug), `staff-presence` → `presence:read`. Roles are named by subject, so the
  registry entry is the only mapping; `ReportRole` is the closed union of known
  role names, so a typo won't compile. Client-safe; keep it free of server-only
  imports.
- `src/lib/report-guard.ts` — `guardReport(user, slug)` for a route's
  `beforeLoad`: redirects to `/?denied=<slug>` when the role is missing. This is
  **UI only**; real enforcement is `requireReportRole` in `src/server/auth.ts`,
  which every report server fn (report **and** export) must call first.
  `hasAnyReportRole` gates the two app-level endpoints (`api/refresh`,
  `api/app-config`) since the cache and the nav entry are shared.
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
- `src/reports/shared/` — the staff-side model every report needs:
  - `camp.ts` — populations (fees + `Q_LEADER_CHECKBOX`), the day universe,
    `PERIODS` / `CHILD_DAYS` / `LEADER_DAYS`, `PERIOD_RANGES` (period presets).
  - `values.ts` — defensive answer readers (multiselect = **array** of option
    ids, boolean = `"0"`/`"1"`, text = string).
  - `populations.ts` — classify `staff`(fee 32207) / `child`(32359, ignore guest
    32810) from the staff project; `leader-staff` from participants (fee 32348
    **or** checkbox `89316`). Dedupe by `member_no`, priority staff>leader>child.
  - `presence.ts` — `presentDays = ⋃(selected-period days) − ⋃(absence days of
    checked periods)`; **child `91058` is positive** (attend-days, not absence);
    leader-staff fixed **25 Jul–1 Aug**.
  - `people.ts` — `loadStaffPeople()`: fetch both projects → classify → dedupe,
    plus the oldest `fetchedAt`. **Server-only** — reach it via a `core.ts`.
- `src/reports/<report>/` — one folder per report (server fn + logic).
- `src/routes/_authenticated/reports.<report>.tsx` — the report page.

## Adding a report

1. Add the report to `REPORTS` in `src/lib/reports.ts` (slug, title, description,
   path, role) and widen `ReportSlug` + `ReportRole`. The index page picks it up
   automatically — it lists whatever the user's roles allow.
2. Add a `src/reports/<name>/report.ts` server fn (call
   `requireReportRole({ data: roleForReport("<name>") })` first, wrap in
   `withLogging`). Same for an `export.ts`.
3. Add a `src/routes/_authenticated/reports.<name>.tsx` route (loader → server fn,
   `beforeLoad: ({ context }) => guardReport(context.user, "<name>")`, MUI
   render, `useAppBarTitle(...)`).
4. Create the `<slug>:read` role on the `j26-reports` Keycloak client (repo
   `j26-keycloak`) and assign it — nobody can open the report until then.

## Reports

- **staff-dietary** (`src/reports/staff-dietary/`) — the real dietary-per-day
  report. Populations/days/presence come from `src/reports/shared/`; this folder
  holds only what's diet-specific:
  - `constants.ts` — the hardcoded dietary question/choice tables, taken from the
    live form defs (staff 43853, child 43854, participant 43844). Regenerate via
    the discovery script if forms change.
  - `diet.ts` — allergens/prefs unified by Swedish label across **three** form
    schemas (`STAFF_DIET` 43853, `CHILD_DIET` 43854, `PARTICIPANT_DIET` 43844 —
    each has its own question IDs); section gates; consent gates diet for **all
    three** populations — staff `90431`, child `90437`, leader-staff `90424`
    (diet hidden unless consent is "1").
  - `core.ts` — server-only orchestration (`runStaffDietaryReport`): fetch →
    classify → dedupe → presence+diet → filter → aggregates. **Not** a server fn,
    so both `report.ts` and `export.ts` reuse it.
  - `report.ts` / `export.ts` — the `createServerFn` entry points (auth-gated).
    Keep server-only imports (data/cache/node:fs, node-xlsx) reachable **only**
    through a server-fn handler or `core.ts`; a plain exported fn that pulls them
    into a client-imported module breaks the browser build.

- **staff-presence** (`src/reports/staff-presence/`) — headcount per day:
  member number, name, deltagartyp and the day matrix, no dietary data. Same
  filters as staff-dietary (minus diet) plus period preset chips, built for
  planning förläger/lägerperiod/**efterläger**. Day columns, the per-day
  headcount (split by population) and the "Dagar" count are all scoped to the
  selected range; `totalDays` keeps the whole-camp count. Only people present on
  at least one day of the range are listed. Same `core.ts` / `report.ts` /
  `export.ts` split as staff-dietary; no consent gate and no download
  acknowledgement, since it carries no health data.
