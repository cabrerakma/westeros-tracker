# Plan: a Dance of the Dragons map

Brief approved by the owner on 2026-12-26, with the house list. Plan approved the same day.

## How it works

- **A third campaign** (id `dance`) in the list the app already has, with its own map,
  file (`dance-of-the-dragons.json`), link (`?campaign=dance`), history and backups.
- **Its own switch**, `DANCE_CAMPAIGN` in src/data/index.ts, off. The menu appears when
  any extra campaign is on, and lists only those that are. The plain link keeps opening
  what it opens today.
- **Its own sides**: Greens, Blacks and Undeclared, in a separate file from the
  factions of the other maps. "Undeclared" is the built-in `neutral` side with another name.
- **Battles reuse today's format.** The winner is stored as the attacker with the outcome
  "captured", so giving the area to the winner, undo, editing, deleting and "changed
  hands" already work. A draw is stored as "draw". The screen never says attacker or
  defender on this map: it says "Greens (Ann) beat Blacks (Bob)".
- **The player list is part of the saved campaign**, so it is saved, undone, backed up
  and protected against clashes like everything else.

## Files

| File | New / changed | Why |
| --- | --- | --- |
| scripts/generate-dance-map.mjs | New | Holds the house list and draws the map |
| src/data/dance/ (factions, regions, territories, territories.geo) | New | The map and its three sides. All but factions are generated |
| src/data/index.ts | Changed | The third campaign and its switch |
| src/types.ts | Changed | See below |
| src/state/players.ts | New | Name checks, and who appears in a team's dropdown |
| src/state/game.ts | Changed | Add, edit and remove a player; keep the list on a reset; check it when loading |
| src/state/battles.ts | Changed | Turn "winner" into a stored battle and back, and its wording |
| src/state/find.ts | New | Which areas match what was typed, best match first |
| src/ui/FindBox.tsx | New | The Find box in the top bar, with its list of matches |
| src/ui/PlayersPanel.tsx | New | The two teams, in the Key tab under the counts. In GM mode: an "Add a player" form, and Edit for each player |
| src/ui/TeamBattleForm.tsx | New | Date, one Green player, one Black player, winner or draw, note. "Add a new player" at the end of each dropdown adds someone to that team without closing the form |
| src/ui/BattlePanel.tsx | Changed | Uses that form and wording on this map |
| src/ui/Legend.tsx, LogPanel.tsx, TerritoryPanel.tsx | Changed | On this map, two-color swatches in the key. Say "Undeclared" here and "Unclaimed" elsewhere, name the house, log player changes |
| src/map/geo.ts, MapView.tsx, CastleIcon.tsx, styles.css | Changed | Draw this map: house and place names, ice wall, a mark for each side |
| src/App.tsx | Changed | Menu for the campaigns that are on, the Find box and the player list |
| api/src/campaigns.js, scripts/dev-api.mjs | Changed | Accept the new campaign and its file |
| scripts/validate-data.mjs, package.json | Changed | Check the new map; `npm run generate:dance` |
| README.md, _config/ | Changed | Documentation |

## Data and type changes

- `GameState.players?: Player[]`, where a player is `{ id, name, faction }` and the
  faction is `greens` or `blacks`. **Only this campaign has it.** Files of the other two
  neither gain nor need it, so they still load and save unchanged.
- `Campaign.teams?: [FactionId, FactionId]`, set only here. It turns on the player list
  and the Greens against Blacks form.
- `Faction.accent?`: the second color (gold, red), for castles, names and the key.
- `Territory.label?`: the name on the map ("Stark", "Aegon II"). `name` is the place.
- Battles keep players' names, not ids. So moving or removing a player leaves them alone,
  and a rename changes the name in them too. Two players can't have the same name.

## Drawing the map

1. Take the coastline and regions from the map data already in use. Use the borders
   between houses from the approved picture (house-map-draft.mjs), turned into smooth
   lines that neighbors share exactly, so no gaps or overlaps.
2. Join cut-off scraps to the house around them, as in the picture. Islands stay whole.
3. Keep the approved icon positions. The Night's Watch, the lands beyond the Wall and
   Skagos go in as scenery, with the ice wall on top.
4. Greens are green with gold castles and names, Blacks black with red ones. Each side's
   second color is stored with its first, in the data. For anyone who struggles with
   colors: a small **G** or **B** badge by the castle.
5. Names: strongholds first, then castles, then places, as there is room on screen.
6. Neighbors, shown in the area's panel, are the houses that share a land border.

## Tests

| Test (file) | Proves | Covers criterion # |
| --- | --- | --- |
| campaigns.test.ts | Every house, place, type and start matches a copy of the approved list; 9 / 8 / 49 | 1, 2 |
| validate-data.test.ts | Every area is drawn, neighbors go both ways, scenery is not an area | 1, 4 |
| campaigns.test.ts | With the switch off there is no menu entry and `?campaign=dance` opens today's map | 6 |
| game.test.ts | Changing an area by hand, counts, log; undo and reset; other campaigns unaffected | 3, 7 |
| players.test.ts, game.test.ts | Add, rename, move, remove, no duplicates; old battles; kept on reset, in backups | 10, 12, 13 |
| battles.test.ts, game.test.ts | The winner gets the area from anyone, a draw changes nothing, editing the winner | 14, 15 |
| find.test.ts | Place and house names, a few letters, capitals and apostrophes, no match | 16 |
| check.test.ts, campaigns.test.js, persistence.test.ts | Other maps' data and backups are refused, both ways; a bad player list is refused | 8 |

By browser, on desktop and phone sizes: 2, 3, 4, 5, 6, 9, 10, 11, 14, 17. A script also
measures the names on screen for overlaps (9). By command: the other two maps' files are
unchanged (6), and all existing tests pass.

## Build order

1. Draw the map as real shapes. **Show the owner a picture before going on.**
2. The campaign, its sides and its switch, with tests.
3. Players and battles: logic and tests, then the screens.
4. The Find box, on every map.
5. The map on screen: names, badges, ice wall, phone sizes.
6. Every check, then a browser trial against the pretend server, switch on and off.
7. Turn the switch off again and write the build notes.

## Risks and questions

- **It builds on the War of the Five Kings work, which isn't committed.** Both would go
  up together. Safest is to commit that first (its switch is off), if the owner agrees.
- **Before turning the switch on**, `dance-of-the-dragons.json` must exist in Azure.
- **Editing an old battle:** its form also lists players who have since moved or left,
  so saving doesn't drop them.
- **Deleting a battle, or changing its winner,** asks whether to change the area too, as
  today, because later battles may have changed it since.
- **House names on phones:** 66 names can't all be readable at once. The smaller ones
  wait until there is room.
