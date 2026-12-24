# Plan: live updates step 4 (connect the map)

Brief approved by the owner on 2026-12-23. On 2026-12-24 the owner chose to skip
the Azure logs for now.

## Files

| File | New / changed | Why |
| --- | --- | --- |
| src/state/server.ts | New | Talks to the API: load, save, check a passcode. Turns each reply into a plain result |
| src/state/sync.ts | New | Decides when to save, retry, refresh or report a clash. No React |
| src/state/server.test.ts, src/state/sync.test.ts | New | Tests, with a pretend server and clock |
| src/App.tsx | Changed | Uses the two files above. New status, messages and "Download backup". Old publish wording goes |
| src/ui/TerritoryPanel.tsx | Changed | A half-typed note survives an update |
| src/ui/BattlePanel.tsx | Changed | A half-typed battle edit survives even if the other GM deletes that battle. Saving it then records it as a new battle |
| src/state/gm.ts | Deleted | It holds `password234`. The server checks the passcode now |
| src/state/campaign.ts, campaign.test.ts | Changed | Keeps the "same map?" helper; loading moves to server.ts |
| src/state/persistence.ts | Changed | Only the backup download remains |
| scripts/dev-api.mjs, vite.config.ts | New, changed | A pretend server for `npm run dev`, kept in memory. Reuses the real save rules. Passcode `local-test` |
| README.md, _config/ | Changed (stage 05) | How saving works now, local testing |

No new packages. The deploy workflow doesn't change.

## Data and type changes

None. `public/campaign.json` stays in the repository, but on `next` the map no
longer reads it. It is only the starting map for `npm run dev`.

## How syncing works

**Saving**
- A change is sent straight away, with the version tag it started from.
- Only one save runs at a time. Changes made meanwhile go together in the next one.

**Refreshing**
- Every 5 seconds the map asks "anything newer than my version?".
- It doesn't ask while the tab is hidden or while a change is waiting to save. A
  reply that arrives after a new change has started is ignored.
- A newer map replaces the one on screen and clears undo.

**When something goes wrong**

| Situation | What the map does |
| --- | --- |
| Can't reach the server, or it has a problem | "Not saved". Keeps the change and retries every 5 seconds |
| The other GM saved first | Loads their map. Message: "The other GM saved first, so your last change wasn't kept. Check the map and make it again." |
| Our save worked but the reply got lost | Recognizes its own save, so there is no false clash message |
| Passcode no longer accepted | "Not saved", with an "Enter passcode" button. Keeps the change |
| Server refuses the data | "Not saved", no retries. Suggests undoing or downloading a backup |
| GM leaves GM mode with an unsaved change | Asks first, then goes back to the stored map |
| A viewer loses the connection | Small "Can't update, retrying" label. The last map stays visible |
| The first load fails | Says so and keeps trying. No map is shown |

## Tests

| Test (file) | Proves | Covers criterion # |
| --- | --- | --- |
| Newer map is applied; unchanged map does nothing; no checks while hidden, one at once on return (sync) | Live refresh | 1 |
| A late refresh reply never overwrites a new change (sync) | No lost edits | 1, 5 |
| Right, wrong and unreachable passcode check (server) | GM mode | 3 |
| Failed save is kept, retried, then "Saved" (sync) | Connection problems | 4 |
| Clash loads the newer map and reports it; a lost reply isn't a clash (sync) | Two GMs | 5 |
| Undo list is empty after the other GM's update (sync, with the real reducer) | Undo is safe | 7 |
| First load fails, then works: no map until then (sync) | No made-up map | 8 |
| The result of every kind of GM change passes the server's data check | The server won't refuse normal edits | 2 |

Criteria checked by command or browser instead:
- 2, 4, 5, 6, 8: Claude, in two browser windows against the pretend server.
- 3: search the built page for `password234`.
- 1 and 2 on the real site: Claude with commands, then the owner with a computer
  and a phone.

## Build order

**1. Code, tests and local trial (Claude, stage 03).**

**2. Commit and push `next` (Claude, only after the owner says yes).**

**3. Check on the real site (stage 04).** Claude with commands, then the owner
with a computer and a phone.

## Risks and questions

- **A clash loses the GM's last change**, including a battle report they had just
  submitted. They must type it again. It takes two saves within about 5 seconds,
  so it should be rare.
- **Without logs, we can't look up why a save failed on the server.** The map
  still shows that it failed. Logs can be added later without changing the map.
- **Pages already open during the update keep the old version** until refreshed.
  Only the test site is affected.
- **`npm run dev` uses a pretend campaign.** Changes made there disappear when it
  stops, and never reach Azure.
