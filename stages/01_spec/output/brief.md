# Brief: live updates step 2 (store the campaign in Azure and read it)

**Blocking questions:** none.

## Goal

A copy of the current campaign is stored in Azure, and the address
`/api/campaign` on the Azure site returns it. The owner creates the storage and
understands how the function gets access to it.

## In scope

- A storage account in `rg-westeros-tracker`, with one private container that
  holds `campaign.json`. Earlier versions of the file are kept as backups.
- A copy of the current campaign from `main`, uploaded to it.
- A small server function that reads the file and returns it. It is read-only.
- A "nothing changed" reply when the caller already has the latest version.
- The storage connection string, kept only in the app's Azure settings.
- The deployment updated to publish the function with the site.
- Tests for the function, and a way to run it on this computer.

## Out of scope

- Saving, passcodes and clash protection (step 3).
- Connecting the map to the function (step 4). **Until then the Azure map keeps
  showing the older campaign from `next`.** Only `/api/campaign` shows the
  current one.
- Any change to `main`, the current site or its campaign file.

## Acceptance criteria

| # | Criterion | Checked by (test / command / browser) |
| --- | --- | --- |
| 1 | `/api/campaign` on the Azure site returns the uploaded campaign, identical to the copy taken from `main` | Command |
| 2 | Asking again with the latest version tag returns "nothing changed" (HTTP 304) and no data | Test and command |
| 3 | If the file is missing or storage fails, the reply is a plain error with no secrets or internal details | Test |
| 4 | The file can't be opened directly from storage without permission | Command |
| 5 | Replacing the file keeps the earlier version | Command (`az`) |
| 6 | The connection string is not in the repository or in the site's public files | Command (search) |
| 7 | The Azure map still opens as before, and `main` has no commits from this work | Browser and `git log` |

## Open questions (non-blocking)

- How long should earlier versions be kept? (my default: 30 days, then deleted
  automatically, so storage doesn't grow forever)
- Are you happy for players' names in the battle history to be readable at
  `/api/campaign`? (my default: yes. They are already public in today's
  `campaign.json`.)

## Good to know

- This is the first part that can cost money: pennies a month at most for a file
  this small. The $1 alert covers it.
- The function uses Node 22, which Azure lists as supported. This computer has
  Node 20.11, so the plan must say how to test locally.
- The function can't use Azure's passwordless access on this plan, which is why
  it needs a connection string.
- New dependencies: Azure's own libraries for functions and storage. They are
  used by the server function only, not by the map.
- The campaign copy is a snapshot. The final import happens at the switch in
  step 5.
