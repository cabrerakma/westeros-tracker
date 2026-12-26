# Brief: a Dance of the Dragons map

**Blocking questions:** none.

## Goal

A third campaign map, set in the Dance of the Dragons, where each area belongs to
a noble house. What the map tracks is which side each house is on: the Greens
(Aegon II) or the Blacks (Rhaenyra).

## In scope

- A new map with the 66 areas in [house-list.md](house-list.md), looking like
  [house-map.png](house-map.png): 16 strongholds and 50 castles.
- Two teams, Greens and Blacks. An area is held by one of them, or is
  Undeclared (nobody's yet). Dorne counts as Undeclared. The GM can also change an area by hand, as today.
- Each area shows its house name, with the place name under it. When the whole map
  is on a small screen, place names appear only after zooming in.
- Colors (owner's idea, 2026-12-26): Greens are green with gold castles and names,
  Blacks are black with red ones.
- The key counts the areas of each team and those still Undeclared, nothing more.
- A **Find** box: type part of a place or house name ("harren", "strong"), pick it from
  the matches, and the map zooms to that area and opens it, ready to change its side or
  record a battle. It's for everyone, on every map on the site.
- Tapping an area shows the house, the place, its region, whether it is a castle or
  a stronghold, its allegiance, and its battles and notes.
- The Night's Watch, the lands beyond the Wall and Skagos are scenery, with an ice
  wall across them. They can't be tapped, held or counted.
- A player list, kept by the GM: each player's name and allegiance (Greens or
  Blacks). The GM can add, rename, move to the other side, or remove a player.
  Everyone can see the list.
- Every battle is Greens against Blacks, over one area. The GM picks one Green
  player and one Black player from dropdowns that list only that team, then the
  winner. The winner gets the area straight away.
- Its own battles, notes, change log, undo, reset, backup, saved file and link,
  like the other campaigns. Same GM passcode.
- Its own on/off switch in the code, off until the owner says otherwise.

## Out of scope

- Any rules: dragons, armies, turns, or houses following their liege lord.
- Smaller houses, seas and ports.
- Changes to the Westeros or War of the Five Kings maps (except the Find box), or turning the latter on.
- Moving the group over to Azure. That run stays on hold.

## Acceptance criteria

| # | Criterion | Checked by (test / command / browser) |
| --- | --- | --- |
| 1 | The map's houses, places, castle types and starting allegiances match house-list.md | Test |
| 2 | It starts with 9 Greens, 8 Blacks and 49 Undeclared, and the key shows those numbers | Test and browser |
| 3 | In GM mode, changing a house's allegiance recolors its area, updates the counts and adds a line to the change log | Test and browser |
| 4 | The scenery north of the Wall can't be tapped or given to anyone | Browser |
| 5 | Allegiances can be told apart without relying on color | Browser |
| 6 | With the switch off, players see what they see today, plus the Find box | Test and browser |
| 7 | With the switch on, a change, undo or reset here leaves the other campaigns as they were | Test |
| 8 | The server refuses a save, and the app a backup, that belongs to another map | Test |
| 9 | On a phone, house names are readable after zooming in and no names overlap | Browser |
| 10 | In GM mode, a player can be added, renamed, moved to the other side and removed, and the list is still there after a refresh | Test and browser |
| 11 | A battle has a Green side and a Black side, and each dropdown lists only that team's players | Browser |
| 12 | Moving or removing a player leaves the battles already recorded as they were; renaming corrects the name there too | Test |
| 13 | A reset keeps the player list; a backup includes it | Test |
| 14 | Saving a battle gives the area to the winner, whoever held it before, and the counts change | Test and browser |
| 15 | A draw is recorded and leaves the area as it was | Test |
| 16 | Finding by place or house works from a few letters, ignoring capitals, accents and apostrophes, and says so when nothing matches | Test |
| 17 | Picking a match zooms to the area, highlights it and opens its panel, also on a phone and with the keyboard alone | Browser |

## Decisions (owner, 2026-12-26)

1. **Size:** strongholds and castles only, not the version with about 127 houses.
2. **Start:** right after Aegon's crowning.
3. **Names:** the place, not the castle: the island or town where there is one,
   otherwise the castle. The two leaders' seats say "Aegon II" and "Rhaenyra".
4. **North:** the Night's Watch is joined to the lands beyond the Wall, as scenery.
5. **Players (owner, 2026-12-26):** the GM stores names and allegiances, and picks
   them from a dropdown when filling in a battle.
6. **Two teams only (owner, 2026-12-26):** areas are fought over by Greens and
   Blacks, and the winner gets the area. Nobody plays an undeclared house.
7. **Dorne (owner, 2026-12-26):** listed under Undeclared, not a side of its own.
8. **Finding areas (owner, 2026-12-26):** players often just name a place, and the GM
   needs to reach it quickly.

## Open questions (non-blocking)

- Should the other maps get the player list too? (My default: no, only this one.
  They keep typing names, so the live test site doesn't change.)
- Can a battle end in a draw? (My default: yes, and the area stays as it was.)
- What is the campaign called in the menu? (My default: "Dance of the Dragons".)

## Good to know

- Anyone with the link can see the player list, as with names in battles today. First
  names or nicknames are enough.
- The house sides come partly from memory of *Fire & Blood*. The owner should check
  house-list.md; a side is easy to change later.
- The coastline and regions come from the map data already in use (CC BY-NC-SA 3.0),
  so the existing credit applies.
- house-map-draft.mjs is the script that drew the picture, kept for the build.
