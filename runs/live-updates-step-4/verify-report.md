# Verify report: live updates step 4 (connect the map)

**Verdict:** ready to ship

## Checks
| Check | Result | Notes |
| --- | --- | --- |
| Branch | Pass | `next`, deployed to Azure at 4e5584a |
| `npm test` | Pass | 133 tests |
| `npm run validate` and `npm run build` | Pass | |
| `npm run check-colors` | Pass (advisory) | Faction colors not changed |
| Changed files | Pass | public/, archive/ and api/ untouched. `main` still at eddb066 |

## Acceptance criteria
Tried on the real Azure site with three automated Chrome windows: two GMs and a
phone-size viewer.

| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | A change appears on another device within about 5 seconds | Pass | 3.8 seconds to the phone-size window. The owner confirmed it on a real phone |
| 2 | A saved change survives a refresh | Pass | |
| 3 | Wrong passcode refused; `password234` not in the page's code | Pass | Searched the script on the live Azure page |
| 4 | Connection cut: "Not saved", a warning on closing, saves when back | Pass | Saved 2.4 seconds after the connection returned |
| 5 | Two GMs at once: one change kept, the other GM told | Pass | |
| 6 | Half-typed report and note survive an update | Pass | Also when the battle being edited is deleted by the other GM |
| 7 | Undo never removes the other GM's changes | Pass | Test, and Undo was greyed out after the clash |
| 8 | Load failure: message, no made-up map, no editing, recovers | Pass | |

## Manual checks for the owner
- Computer and phone together: done, works.

## Other observations
- The campaign copy in Azure was put back after the automated trial. The owner's
  own trial changes came later and may still be in it. Step 5 imports the real
  campaign again.
- Known limit: if both GMs write a note on the same territory, the last one to
  finish typing wins, without a message.
