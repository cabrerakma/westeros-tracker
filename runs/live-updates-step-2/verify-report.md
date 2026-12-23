# Verify report: live updates step 2 (store the campaign in Azure and read it)

**Verdict:** ready to ship

## Checks
| Check | Result | Notes |
| --- | --- | --- |
| Branch | Pass | `next` |
| `npm test` | Pass | 61 tests, on Node 22 |
| `npm run validate` and `npm run build` | Pass | |
| `npm run check-colors` | Pass (advisory) | Faction colors not changed |
| Changed files | Pass | public/campaign.json and archive/ untouched |

## Acceptance criteria
| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | `/api/campaign` returns the uploaded campaign | Pass | 200, identical to `main`'s copy |
| 2 | The latest tag gets "nothing changed" | Pass | 304 with 0 bytes, with and without compression; tests |
| 3 | Errors are plain and reveal nothing | Pass | Tests, and the real function run against a fake failing storage |
| 4 | No direct access to the file | Pass | Opening the storage address is refused (409) |
| 5 | Replacing the file keeps the earlier version | Pass | Same file uploaded again; two versions listed |
| 6 | The connection string is not public | Pass | Key searched for in the repo and in the site's page, script and settings file |
| 7 | Azure map opens, `main` untouched | Pass | Page and script load; `main` is at 7290d88 |

## Other observations
- Compressed, the campaign is about 5 KB instead of 28 KB, so data use will be
  lower than estimated.
- The 30-day deletion rule is set, but can't be seen working for 30 days.
