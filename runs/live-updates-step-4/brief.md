# Brief: live updates step 4 (connect the map)

**Blocking questions:** none.

## Goal

On the Azure site, a GM's change saves by itself and appears on everyone's open
map within about 5 seconds. Nobody handles `campaign.json` by hand any more.

## In scope

- **Loading:** the map opens with the campaign stored in Azure.
- **Live refresh:** an open map checks for changes every 5 seconds. It pauses
  while the tab is hidden and checks at once when you come back.
- **GM mode:** the server checks the passcode. The passcode is no longer in the
  page's code, and is forgotten when the page is closed or refreshed.
- **Autosave:** every GM change saves by itself: holders, notes, battles, undo,
  redo, reset and loading a file.
- **Status in the top bar (GM mode):** "Saving", "Saved" or "Not saved".
- **When a save fails:**
  - Connection problem: the change stays on screen and the map keeps retrying.
  - The other GM saved first: the map loads their version, and a message asks
    you to redo your change.
  - Passcode no longer accepted: the change stays on screen and the map asks for
    the passcode again.
- **Backup:** "Save to file" becomes "Download backup". "Load from file" stays.

## Out of scope

- Any change to `main`, the current site or its campaign file.
- A new passcode, hiding the site and moving the group over (step 5).
- Showing who made a change, or who else is in GM mode.
- Merging two GMs' changes automatically.
- Working offline.
- Azure logs (Application Insights): skipped for now (owner, 2026-12-24).

## Acceptance criteria

| # | Criterion | Checked by (test / command / browser) |
| --- | --- | --- |
| 1 | A change made in GM mode on one device appears on another within about 5 seconds, without a refresh. One of the two is a phone | Browser |
| 2 | After "Saved" shows, refreshing the page still shows the change | Browser |
| 3 | A wrong passcode doesn't open GM mode, and `password234` is no longer in the page's code | Test and command (search) |
| 4 | With the connection cut, the status says "Not saved" and closing the page gives a warning. When it returns, the change saves by itself | Test and browser |
| 5 | If both GMs change the map at the same moment, one change is kept. The other GM sees the newer map and a message to redo theirs | Test and browser |
| 6 | An update arriving while a GM is typing a battle report or note doesn't erase what they typed | Browser |
| 7 | Undo never removes the other GM's changes | Test |
| 8 | If the campaign can't be loaded, the page says so and keeps trying. It never shows a made-up starting map, and nothing can be edited until it loads | Test and browser |

## Open questions (non-blocking)

None.

## Good to know

- **Changes are public straight away.** There is no separate publish step, so a
  mis-tap shows on everyone's map until it is undone. Reset and "Load from file"
  still ask for confirmation first.
- **An update from the other GM clears your undo list**, as already decided in
  docs/live-updates-plan.md. This is what makes criterion 7 hold.
- `password234` leaves the page's code, but it is still in the public repository
  and its history. Only a new passcode fixes that (step 5).
- Our tests will change the Azure copy. The real campaign is imported again in
  step 5.
