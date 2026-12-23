# Build notes: live updates step 3 (let the GMs save, safely)

## Files changed

- api/src/save.js, passcodes.js (new) and index.js: `PUT /api/campaign` and
  `POST /api/gm-check`.
- api/shared/check.ts (new): the strict data check, bundled into api/generated/
  by `npm run build:api`, which is part of `npm run build`.
- Tests for all three. package.json, package-lock.json, vite.config.ts,
  tsconfig.json, .gitignore: as planned.

## Checks run

- `npm test`: 96 passed (35 new). Type check and build: passed.
- Local run with the Azure Functions tool against a temporary file in the real
  storage: wrong, short passcode 401; no version 428; damaged battle 400; good
  save 200 and stored exactly; outdated save 412; saved version labelled
  `owner`; passcode not in the log. Temporary files and their versions deleted.

## Departures from the plan

- The owner chose `password234` for the passcode after the plan was written. The
  brief is updated.
- `If-Match: *` is refused, because it would switch off clash protection.
- New optional setting `CAMPAIGN_FILE`, used only for local trials.

## Left undone

- Commit and push, then the check on the real site (plan steps 2 to 4).
- Setting the real passcode in Azure (plan step 5).
- README and _config: stage 05.
- The stored copy is older than the live campaign: `main` was updated on
  2026-12-23 at 19:53 (eddb066). Put the newer one back after testing.
