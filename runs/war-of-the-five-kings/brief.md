# Brief: a second campaign on the board game's map

**Blocking questions:** none.

## Goal

The site holds two separate campaigns, and anyone can switch between them. The
first keeps today's map. The second uses the areas of *A Game of Thrones: The
Board Game* (second edition): the same territories, castles and connections, and none of its rules.
This gives the group a reason to move to the Azure site.

## In scope

- A menu in the top bar that switches between the two campaigns.
- A second map with the board game's areas: their names, which have a castle, a
  stronghold or neither, and which areas connect.
- It is drawn in this app's own style on the coastline we already have. Areas are
  in the right place, but their borders won't match the board exactly.
- Each campaign has its own holders, notes, battles, change log, undo, reset and
  backup, and its own link. The plain link opens War of the Five Kings.
- The same GM passcode works for both.

## Out of scope

- Armies, ship pieces, orders, influence, supply, power tokens, rounds and counting
  castles towards a win.
- Any change to today's map or its data.
- Copying the board's artwork.
- A separate passcode or GM for each campaign.
- More than two campaigns, or a button to create them.
- Moving the group over. That run is on hold until this one is done.

## Acceptance criteria

| # | Criterion | Checked by (test / command / browser) |
| --- | --- | --- |
| 1 | The second map's areas, castles, strongholds and connections match the list the owner approved | Test, and the owner against the board |
| 2 | Choosing the other campaign in the menu shows its own map, battles and log | Browser |
| 3 | A change, undo or reset in one campaign leaves the other exactly as it was | Test, and command on Azure |
| 4 | Opening a campaign's link goes straight to it, and refreshing stays on it | Browser |
| 5 | The first campaign opens from its own link, with nothing lost from it | Browser and command |
| 6 | In GM mode it is always clear which campaign is being edited, including on a phone | Browser |
| 7 | Switching with an unsaved change asks first | Browser |
| 8 | The server refuses an unknown campaign, and data that belongs to the other map | Test |
| 9 | A backup from one map can't be loaded into the other | Test |

## Decisions

Owner, 2026-12-26:

1. **Map:** the second edition's 38 areas, listed in
   [board-areas.md](board-areas.md), without the *Mother of Dragons* expansion.
   One change (owner): Castle Black is split into Shadow Tower, Castle Black and
   Eastwatch, each with a castle and held by the Night's Watch. The Gift, south of the Wall, is a Night's Watch area
   without a castle, cut from Winterfell. That makes 41.
2. **The Eyrie** stays on the map and starts unclaimed. There is no House Arryn,
   because the campaign is set in the War of the Five Kings.

Suggested, and used unless the owner says otherwise:

3. **Seas and ports (owner, 2026-12-26):** the board's 12 sea areas and 8 ports, plus a port at Eastwatch.
   A faction can hold a sea like any other area. A port belongs to whoever holds
   its area. To be confirmed: the six seas that start held, see board-areas.md.
4. **Factions:** the same list as today.
5. **Start (owner, 2026-12-26):** every area starts with the faction it normally
   belongs to: see board-areas.md. The Vale is unclaimed. King's Landing,
   Crackclaw Point and Blackwater are Lannister (Joffrey). Storm's End and
   Kingswood are Tyrell (Renly), so Baratheon is Stannis on Dragonstone.
6. **Names (owner, 2026-12-26):** "Westeros" for today's map and "War of the
   Five Kings" for the board game map. The plain link opens War of the Five Kings.

## Good to know

- First comes a written list of areas and connections for the owner to check. The
  map is drawn only after that, because fixing a list is much easier.
- It adds almost nothing to the Azure cost.
- **The Azure upgrade can't wait for this.** The site goes off if the free trial
  ends first.
