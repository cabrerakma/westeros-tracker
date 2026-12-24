# Build notes: live updates step 4 (connect the map)

## Changed files

- **New:** src/state/server.ts (talks to the API), src/state/sync.ts (saving,
  refreshing, clashes), their two test files, and scripts/dev-api.mjs (pretend
  campaign for `npm run dev`, passcode `local-test`).
- **Changed:** src/App.tsx, src/ui/TerritoryPanel.tsx, src/ui/BattlePanel.tsx,
  src/state/campaign.ts and its test, src/state/persistence.ts, vite.config.ts.
- **Deleted:** src/state/gm.ts, which held `password234`.

## Departures from the plan

- The undo history now lives in sync.ts instead of App.tsx. An arriving update
  and a new change can then never overlap. All changes still go through
  `historyReducer`.
- A battle edit form left open now closes when the GM leaves GM mode. It used to
  stay open.
- No logs, and api/ is untouched (owner's decision, 2026-12-24).

## Tried so far

- 133 tests pass, and so do the type check and the build. Neither `password234`
  nor `local-test` is in the built page.
- Three automated Chrome windows (two GMs and a phone-size viewer) against the
  pretend server: criteria 1 to 8 behave as the brief asks. A change took 3.5
  seconds to reach the viewer.
- Not tried yet: the real Azure site, or a real phone.

## Known limits

- If both GMs write a note on the same territory, the last one to finish typing
  wins. The other GM's note is replaced without a message.
- README.md still describes the old way of publishing. Stage 05 updates it.

## For the owner to try (optional)

Run `npm run dev`, open the link in two windows, and enter GM mode in one with
`local-test`. Nothing done there reaches Azure.
