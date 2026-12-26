# Release notes: Dance of the Dragons map

## What changes for people using the site

- A **Find** box in the top bar: type part of a place or house, and the map zooms there and opens it.
- Nothing else yet. The new map is switched off.

## What is ready behind the switch

- A map with one area for each of 66 houses, held by the Greens, the Blacks or nobody yet.
- A player list with sides, kept by the GM.
- Battles of one Green player against one Black player. The winner gets the area.

## To switch it on

1. Create `dance-of-the-dragons.json` in the Azure storage.
2. Set `DANCE_CAMPAIGN` to `true` in src/data/index.ts and push `next`.

Docs updated: README.md, _config/.
