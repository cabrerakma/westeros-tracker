# Brief: live updates step 3 (let the GMs save, safely)

**Blocking questions:** none.

## Goal

The server accepts a changed campaign from either GM, and from nobody else. It
never stores broken data, and never lets one GM silently overwrite the other.

## In scope

- Saving: `PUT /api/campaign` replaces the stored campaign.
- One passcode per GM (the owner and the backup GM), kept only in the app's
  Azure settings. Either can be changed or removed without affecting the other.
  At least 8 characters (owner's decision).
- A way for the map to check a passcode without saving anything. Step 4 needs it
  when a GM enters GM mode.
- Checking the data before saving, with the same rules the map uses, plus a size
  limit.
- Clash protection: a save must say which version it started from. If the stored
  version is newer, the save is refused.
- A note on each stored version of which GM saved it.
- Tests for all of the above.

## Out of scope

- Any change to the map or its GM mode (step 4). Until then, saving is only
  tried with test commands.
- Limiting the number of passcode guesses.
- Showing in the map who made a change.
- Any change to `main`, the current site or its campaign file.

## Acceptance criteria

| # | Criterion | Checked by (test / command / browser) |
| --- | --- | --- |
| 1 | With a correct passcode and the latest version tag, a save is stored, and `/api/campaign` returns it with a new tag | Test and command |
| 2 | A wrong, missing or removed passcode is refused, and nothing is stored | Test and command |
| 3 | A save based on an older version is refused with a clear "someone else saved first" reply, and nothing is stored | Test and command |
| 4 | A save that doesn't say which version it started from is refused | Test |
| 5 | Broken, invalid or oversized data is refused, and nothing is stored | Test and command |
| 6 | If no passcodes are set up in Azure, or one is too short, that passcode never works | Test |
| 7 | Passcodes are not in the repository, the site's public files, any reply or the server log | Test and command (search) |
| 8 | Reading `/api/campaign` still works without a passcode, and the Azure map opens as before | Command and browser |

## Open questions (non-blocking)

- What should each GM be called in the saved versions? (my default: `owner` and
  `backup`, so no names are stored)

## Good to know

- This is the first time anything online can change the campaign data. It only
  affects the Azure copy: the group's live map doesn't use it.
- Test saves will change that copy. That's fine, because the real campaign is
  imported again at the switch in step 5. We'll put it back afterwards anyway.
- The passcode will be `password234` (owner's decision: personal use, nothing
  sensitive). It is in the public repository, so anyone who finds the site could
  edit the map. Earlier versions are kept for 30 days if that happens.
- The map's data rules are written in TypeScript, so the function gains a small
  build step.
