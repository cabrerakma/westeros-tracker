# Build notes: a second campaign on the board game's map

Built on `next`, on this computer only. Nothing is committed, pushed or changed in Azure.

## What was built

- **Data:** src/data/index.ts lists the two campaigns; src/campaign.ts picks one from the address.
- **Rules:** changes, resets, backups and saves only accept data for the campaign they belong to
  (src/state/game.ts, persistence.ts, server.ts, api/shared/check.ts).
- **Server:** api/src/campaigns.js maps the two allowed names to their files. Anything else gets 404.
- **Map:** seas, ports, ships, wide rivers, bridges, trees and the owner's icons (src/map/).
- **App:** the campaign menu, campaign names in the reset and file messages and in backup file names.
- **Checks:** validate-data.mjs checks both maps. 36 new tests, 173 in total.

## Switched off (owner, 2026-12-26)

`SECOND_CAMPAIGN` in src/data/index.ts is `false`, because the owner hasn't decided how the map will be
played. The app then shows only Westeros, without a menu. The code and data are still included.

## Where it differs from the plan

| Plan | Built | Why |
| --- | --- | --- |
| Two scenario files for the new map | Worked out from the areas in src/data/index.ts | Nothing to keep in step by hand |
| A test that the drawing matches the connections | `npm run generate:board` checks it and stops on a mismatch | It needs the drawing's source, which the app doesn't use |
| Border thickness in map units | In screen pixels | Borders stay thick at every zoom, like the other map |
| `CAMPAIGN_FILE` setting for local trials | `CAMPAIGN_FILE_PREFIX` | One file name can't serve two campaigns |
| `territoryName` in battles.ts looks in the right map | Removed | The battle panel already knows the area's name |

Zoomed out, only strongholds are named, because all 41 names overlap at that size. The rest appear on zooming in.

## Also in these uncommitted changes

The refresh-only change made before this run (`LIVE_UPDATES` in src/App.tsx).

## Before pushing

- Nothing in Azure needs to change while the second campaign is off.
- Before turning it on, create `board-game.json` in Azure, or the plain link shows "can't be loaded".
- The traced boundaries become public with the push, because the repository is public.

## To try by hand

Set `SECOND_CAMPAIGN` to `true`, `npm run dev`, then http://localhost:5173 (passcode `local-test`). Try the menu, a sea, a port, a battle and a phone.
