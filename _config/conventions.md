# Conventions

## Where code goes

| Folder | Holds |
| --- | --- |
| src/types.ts | The data model (GameState, Faction, Territory, Battle, LogEntry, Player, Campaign) |
| src/data/ | Static JSON data and index.ts, which lists the campaigns and their on/off switches. Westeros scenarios in scenarios/, the War of the Five Kings map in board-game/ and the Dance of the Dragons map in dance/ (both generated, except dance/factions.json) |
| src/campaign.ts | The campaign this page shows, from its address. For components and src/map/ only: src/state/ works it out from the state's `scenarioId` |
| src/state/ | Logic with no React: the reducer and history (game.ts), battles, players, find, status, backup download, talking to the server (server.ts), saving and live refresh (sync.ts) |
| src/map/ | The SVG map: MapView, CastleIcon, IceWall, colors, geometry, name placement (labels.ts) |
| src/ui/ | Sidebar panels: TerritoryPanel, BattlePanel, TeamBattleForm, PlayersPanel, LogPanel, Legend. FindBox in the top bar |
| src/App.tsx | Top bar, mode switching, wiring |
| api/ | The Azure functions. Logic in api/src (campaign.js, campaigns.js, save.js, passcodes.js: no Azure imports, tested); index.js connects it to Azure. api/shared/ reuses the map's data rules; api/generated/ is built from it |
| scripts/ | Node scripts (.mjs): generate, validate, check-colors, and dev-api (the pretend server for `npm run dev`) |

## Rules

- Every change to the game state goes through `historyReducer` in
  src/state/game.ts (from the app: `sync.dispatch`), so it's logged and can be undone. The log is never
  rewritten: undo adds a line.
- Static data (src/data) stays separate from mutable state (GameState).
- Derived values (counts, occupied state, stats) are computed, never stored.
- Anything loaded from outside (a file, the backend) goes through
  `normalizeState` before use.
- Put logic in src/state/ as plain functions, so it can be tested without a
  browser. Components stay thin.
- Tests: Vitest, in a `*.test.ts` file next to the code it tests.
- Comments: short, saying *why*. Write user-facing text in plain English.
- If you have to make an assumption, record it in the README under
  "Assumptions and decisions".
