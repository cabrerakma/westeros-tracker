# Verify report: live updates step 1 (put today's app on Azure)

**Verdict:** ready to ship

## Checks
| Check | Result | Notes |
| --- | --- | --- |
| Branch | Pass | `next` |
| `npm test` | Pass | 54 tests |
| `npm run validate` | Pass | Run as part of the build |
| `npm run check-colors` | Pass (advisory) | Lists some similar pairs in grayscale; faction colors were not changed |
| `npm run build` | Pass | |
| Changed files | Pass | No app code, campaign data or archive changes |

## Acceptance criteria
| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | US$1 monthly budget with an email alert | Pass | `DollarWarning`, on the billing account; emails when actual cost passes 100% |
| 2 | Resource group holds only the Static Web App, Free plan | Pass | `az resource list`, `az staticwebapp show` |
| 3 | Map, territory panel and GM mode work, computer and phone | Pass | Owner tried all three. The device wasn't stated, so confirm the phone if it wasn't used |
| 4 | Pushing `next` tests, builds and updates Azure | Pass | GitHub run 51286401444 succeeded; the served campaign file matches `next` |
| 5 | A failing test stops the deploy | Pass | By reading the workflow; not tried with a real failure |
| 6 | Deployment token not in the repository | Pass | Searched the tracked files |
| 7 | GitHub Pages still works, no new commits on `main` | Pass | Page loads; `main` is at 7290d88 |

## Other observations
- The budget expires on 2028-11-30.
- The repository is public. The owner plans to make it private after the switch
  in step 5. On GitHub's free plan that takes the old Pages site offline.
