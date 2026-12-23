# Build notes: live updates step 2 (store the campaign in Azure and read it)

## Files changed

- api/: the read-only `GET /api/campaign` function, its tests and its own
  dependencies.
- azure/storage-lifecycle.json: deletes earlier versions after 30 days.
- public/staticwebapp.config.json: run the function on Node 22.
- vite.config.ts, .gitignore, .github/workflows/deploy-azure.yml: as planned.

## Checks run

- `npm test`: 61 passed (7 new). Type check and build: passed.
- The real function and storage library, run on a temporary Node 22 against a
  fake storage server: 200 with identical bytes, 304, 404 and 503 all behave as
  planned, and error details appear only in the log.

## Departures from the plan

- None in the code. The check against fake storage was extra.

## Azure setup (done by the owner, checked 2026-12-23)

- Storage account `westeroscampaign`: private, version history on, 30-day rule on.
- The stored file is identical to `main`'s campaign.json at that time.
- The site's `CAMPAIGN_STORAGE` setting matches the storage account.
- Node 22.24.0 is active on this computer. Tests and build pass on it.
- The function ran locally with the Azure Functions tool against the real
  storage: 200 with the identical file, then 304 with no data.

## Left undone

- Commit and push: waits for the owner.
- README and _config/stack.md (Node version, storage): stage 05.
