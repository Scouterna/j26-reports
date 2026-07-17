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

## Future work — the real "staff dietary info per day" report

Not built yet. Known complexity to respect when building it:
- **Days are layered & population-specific.** Presence per day is a multi-select
  answer, but earlier form questions let people opt out of specific days, and the
  calculation differs for **staff vs participants vs child-of-staff** (child-of-
  staff live in the staff project under a different fee + form). Compute per
  population kind (`project.kind` + fee).
- **Diet data is consent-gated & sensitive.** Reuse the question-ID map and
  consent gating from `j26-signupinfo/pyapp/app/scoutnet_forms.py`
  (`_j26_question_hack_individual`): consent flags `90424`/`90433`, allergies
  `88199`, preferences `89292`, extra-restricted `88206`, health section `21334`.
  Apply role-based redaction. `data.ts` should expose the raw `questions` map for
  the report to decode.
- The current staff-roster report deliberately touches none of this — only
  `name` / `fee` / `checked_in`.
