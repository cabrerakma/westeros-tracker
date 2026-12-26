# Plan: a second campaign on the board game's map

Brief decisions of 2026-12-26: second edition, 38 areas plus two on the Wall and The Gift, no expansion, The Eyrie
starts unclaimed.

## How it works

- **Names (owner):** "Westeros" is today's map, "War of the Five Kings" is
  the board game map.
- **Each campaign has an address.** The plain link opens "War of the Five Kings",
  and adding `?campaign=westeros` opens "Westeros".
- **The menu opens the other address**, so the page loads again. Nothing from one
  campaign can then leak into the other, and the browser's existing "you have
  unsaved changes" question covers switching too. The cost: a GM types the
  passcode again after switching, because it is never stored.
- **Each campaign has its own file in Azure**: today's `campaign.json`, and a new
  `board-game.json`. Clash protection and earlier versions work per file already.
- **A saved campaign already names its starting position** (`scenarioId`). Each
  starting position will belong to one map, which tells the app and the server
  which map a file is for. The format doesn't change.

## Files

| File | New / changed | Why |
| --- | --- | --- |
| src/data/board-game/ (territories, regions, geo, two scenarios) | New | The second map, "War of the Five Kings" and "Blank" |
| scripts/generate-board-map.mjs | New | Draws the second map. Holds the approved areas and connections |
| scripts/map-geometry.mjs | New | Drawing helpers and coastline, moved out of the script below so both can use them |
| scripts/generate-territories.mjs | Changed | Uses those helpers. Its output must not change |
| scripts/validate-data.mjs | Changed | Checks both maps |
| src/data/index.ts | Changed | Lists the two campaigns, each with its map and starting positions |
| src/types.ts | Changed | See below |
| src/state/game.ts, battles.ts | Changed | Look up areas in the right map |
| src/state/server.ts | Changed | Loads and saves the chosen campaign |
| src/map/geo.ts, MapView.tsx, CastleIcon.tsx | Changed | Draw the chosen map, with a plain dot for areas without a castle |
| src/map/castleShapes.ts | New | The owner's castle and stronghold icons, redrawn as shapes. Used on the second map only |
| src/App.tsx, src/ui/*.tsx, styles | Changed | Campaign menu, campaign name in warnings and backup file names |
| api/src/campaigns.js | New | The list of campaigns the server accepts, and their files |
| api/src/index.js, save.js, api/shared/check.ts | Changed | Use the chosen file, refuse the other map's data |
| scripts/dev-api.mjs | Changed | Two pretend campaigns for `npm run dev` |
| README.md, _config/, package.json | Changed | Documentation, and a command to draw the second map |

## Data and type changes

- `GameState`: none. Existing campaigns and backup files still load.
- `Tier` gains `"none"`. Strongholds use `fortress` and castles use `castle`.
- `Territory` gains optional `sea` and `port`. Seas are in the region `the-seas`,
  which has no name on the map.
- `Territory.seatHouse` becomes optional, as the board gives areas no such house.
- API: `/api/campaign?name=board-game`. Without a name it means Westeros, so
  a map that is already open keeps working.

## Drawing the map

1. Follow the second edition board's boundaries closely (owner, 2026-12-26, after
   three drafts). They are traced from a picture of the board, which stays out of
   the repository, into scripts/source/board-map.json.
2. Pyke, Dragonstone and The Arbor are boxes, as on the board. The Green Fork and
   the Trident are drawn with a bridge at each crossing.
3. Take the connections from the approved list, never from the drawing.
4. Draw the 12 seas up to the coast and mark the 9 ports with an anchor (owner,
   2026-12-26). Seas are areas with `sea: true`, and `port` names the sea an area's
   port opens onto. No water may be left outside a sea.
5. Compare the two. Every connected pair must touch on the map. A pair that
   touches but isn't connected gets a wide river drawn between them.

The board has no larger regions, but the app shows them. The second map uses the
familiar ones: The North, The Riverlands, The Vale and so on.

**Look (owner, 2026-12-26):** no artwork, only rivers, simple mountains and
a few trees for forests. As minimalist as possible.
All water is one blue, clearly different from every faction color. A held sea
keeps that blue and shows a small ship in its holder's color; an unclaimed sea
shows none. Seas were tinted at first, which made them look like land.
Thick borders (owner): 2 units between areas, 3.4 around regions and coasts, 2.6
dashed between seas, 6.5 for wide rivers.
No lakes. Tarth, the island in Shipbreaker Bay, is part of Storm's End.

## Tests

| Test (file) | Proves | Covers criterion # |
| --- | --- | --- |
| board map data | 41 land areas, 12 seas, 9 ports, 10 strongholds, 13 castles, connections go both ways, every area starts with its usual faction, the Vale unclaimed | 1 |
| drawing against connections | Connected areas touch, and others are separated by a river | 1 |
| game.test.ts | Changes, undo and reset work on the second map and can't load the first map's starting positions | 3 |
| campaigns.test.js, save.test.js, check.test.ts | Unknown campaigns and the other map's data are refused, and a save reaches only its own file | 3, 8 |
| campaign file loading | A backup from the other map is refused with a clear message | 9 |
| server.test.ts | Each campaign loads from and saves to its own address | 2, 3 |

By command: connections against board-areas.md (1), today's map data unchanged
after `npm run generate` (5), both files on Azure compared before and after a
change (3, 5). By browser, on desktop and phone sizes: 2, 4, 5, 6, 7.

## Build order

1. Move the drawing helpers and prove today's map comes out identical.
2. Draw the second map. **Show the owner a picture before going on.**
3. Data, game logic and server, with tests.
4. Menu, links, warnings and backup names.
5. Every check, then a browser trial against the pretend server.
6. With the owner's yes: create `board-game.json` in Azure, push to `next`, and
   repeat the trial there. The file goes first, so the menu never leads to an error.

## Risks and questions

- **Two GMs, two campaigns:** the name stays in the top bar in GM mode, and every
  reset or file warning names the campaign.
- **The first push after this also carries the refresh-only change**, unless that
  is pushed earlier.
- **Starting seas and regions** are suggestions the owner
  hasn't objected to. Changing them later is easy, except for area ids once real
  battles are recorded.
