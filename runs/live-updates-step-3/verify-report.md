# Verify report: live updates step 3 (let the GMs save, safely)

**Verdict:** ready to ship

## Checks
| Check | Result | Notes |
| --- | --- | --- |
| Branch | Pass | `next` |
| `npm test` | Pass | 96 tests |
| `npm run validate` and `npm run build` | Pass | |
| `npm run check-colors` | Pass (advisory) | Faction colors not changed |
| Changed files | Pass | public/campaign.json and archive/ untouched |

## Acceptance criteria (tried on the real Azure site)
| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | A good save is stored and returned with a new tag | Pass | 200 for both GMs; the data read back is identical |
| 2 | Wrong, missing or removed passcode refused | Pass | 401 for wrong and removed; missing covered by tests |
| 3 | Outdated save refused | Pass | Four rounds of two simultaneous saves: one 200 and one 412 each time |
| 4 | A save without a version refused | Pass | 428 |
| 5 | Broken or oversized data refused | Pass | 400 for a damaged battle, 413 for 1.1 MB; nothing stored |
| 6 | Unset or short passcodes never work | Pass | 401 with nothing set up; short passcode by test and local run |
| 7 | Passcodes not in the repository, site, replies or log | **Accepted exception** | `password234` is in the public code by the owner's choice, until go-live. Replies and log: tests and local run |
| 8 | Reading works without a passcode, map opens | Pass | 200 for both |

## Other observations
- **A changed passcode takes about a minute to settle.** Azure rolls settings out
  gradually, so both old and new answers can appear for a while. The first
  simultaneous-save test was spoiled by this and was repeated.
- The Azure copy now matches the live campaign at eddb066.
- Only `GM_PASSCODE_OWNER` is set. Both GMs share it, so saves say `owner`.
- Must fix at go-live: see docs/live-updates-plan.md.
