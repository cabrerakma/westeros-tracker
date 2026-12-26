# Verify report: Dance of the Dragons map

**Verdict:** ready to ship, switched off

## Checks

| Check | Result | Notes |
| --- | --- | --- |
| Branch | Pass | `next` |
| `npm test` | Pass | 231 tests in 17 files |
| `npm run validate` | Pass | 42 territories, 53 board areas, 66 Dance areas |
| `npm run check-colors` | Ran | Advisory. Covers the Westeros factions only, which didn't change |
| `npm run build` | Pass | |
| `git status` | Pass | No change to public/campaign.json, archive/ or the map files of the other two maps |
| Switches | Pass | `DANCE_CAMPAIGN` and `SECOND_CAMPAIGN` are both `false` |
| Secrets | Pass | No passcode, storage key or email address in the changed files |

Browser trials, all against the pretend server: Dance on, 41 checks; both extra maps on,
24 checks; both off, 5 checks. All pass.

## Acceptance criteria

| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Houses match the approved list | Pass | campaigns.test.ts; a separate comparison with house-list.md for places and sides |
| 2 | Starts 9 / 8 / 49, shown in the key | Pass | Test and browser |
| 3 | Changing an area by hand | Pass | Test and browser (dropdown and painting) |
| 4 | Scenery can't be tapped | Pass | Browser |
| 5 | Sides clear without color | Pass | Seen in screenshots: G and B badges; the panel names the side |
| 6 | Switch off: as today, plus Find | Pass | Test and browser |
| 7 | Other campaigns are left alone | Pass | Test; browser compared the saved data before and after |
| 8 | Another map's data is refused | Pass | Test and browser |
| 9 | Names readable and never overlapping on a phone | Pass | Measured at seven zoom levels, phone and desktop |
| 10 | Add, rename, move, remove a player | Pass | Test and browser, including a refresh |
| 11 | One dropdown per side, only that team | Pass | Browser |
| 12 | Old battles after a move, removal or rename | Pass | Test and browser |
| 13 | Reset and backup keep the players | Pass | Test and browser |
| 14 | The winner gets the area | Pass | Test and browser |
| 15 | A draw changes nothing | Pass | Test and browser |
| 16 | Find from a few letters | Pass | find.test.ts |
| 17 | Picking a match zooms and opens it | Pass | Browser: keyboard on desktop, tap on phone |

## Manual checks for the owner

- Try it on a real phone. Phones were only simulated.
- After the push: the Azure site still shows Westeros only, now with the Find box.

## Other observations

- The one-player rule is in the battle form. The server doesn't check it.
- Not tried against real Azure storage. `dance-of-the-dragons.json` must be created there
  before the switch is turned on.
- Pushing makes the new map's code and data public, because the repository is public.
