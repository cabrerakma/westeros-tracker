# Build notes: a Dance of the Dragons map

Built on `next`, on this computer only. Nothing is committed, pushed or changed in Azure.
The switch, `DANCE_CAMPAIGN` in src/data/index.ts, is **off**.

## What was built

- **Map:** scripts/generate-dance-map.mjs draws 66 areas into src/data/dance/, with the ice wall and
  the far north as scenery.
- **Rules:** players (src/state/players.ts, game.ts), winner or draw (battles.ts), finding places (find.ts).
- **Screens:** Find box, player list, Greens against Blacks battle form, two-color key, names and badges.
- **Server:** api/src/campaigns.js accepts `dance`, stored in `dance-of-the-dragons.json`.

## Changes people will see even with the switch off

The **Find** box is on every map, including Westeros.

## Where it differs from the plan

| Plan | Built | Why |
| --- | --- | --- |
| Not listed: src/map/labels.ts, src/map/IceWall.tsx | Added | Name placement could then be tested without a browser; the wall is its own drawing |
| Names under the castle | Beside it when there is no room below | Dragonstone and Driftmark had no name in the first view |
| Not mentioned | Places wait for zooming in on phones | The brief says house names come first there |
| One or more players on each side | Exactly one | The owner, after seeing the build |

## Checks run

- 231 tests pass (173 before this feature). Type check, data check and build pass.
- Browser, switch on: 41 checks on desktop and phone sizes, including measured name overlaps at seven zoom levels.
- Browser, switch off: 42 Westeros areas, no menu, and `?campaign=dance` opens Westeros.
- Browser, both extra campaigns on: the War of the Five Kings trial passes (24 checks).
- The map files of Westeros and War of the Five Kings are unchanged.

## Before turning it on

Create `dance-of-the-dragons.json` in Azure first, or the map shows "can't be loaded".

## To try by hand

Set `DANCE_CAMPAIGN` to `true`, `npm run dev`, then http://localhost:5173/?campaign=dance (passcode
`local-test`). Add players, record a battle and a draw, find a place, move a player, reset, and try a phone.
