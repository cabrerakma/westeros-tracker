# Live updates on Azure: plan (approved 2026-12-23)

**Goal:** a GM's change saves by itself and shows on everyone's open map within
about 5 seconds. A second GM can edit too. No more replacing `campaign.json`.

**Second goal:** learn Azure. Each step introduces one Azure idea and ends with
something you can see working.

Replaces docs/multi-session-plan.md.

**Changed 2026-12-25 (owner's choice):** open maps no longer check every 5
seconds. People refresh the page to see changes. The live version is still in
the code: set `LIVE_UPDATES` to `true` in src/App.tsx to bring it back.

## How it fits together

```
Browser (the same React app)
   |  GET  /api/campaign    everyone, when the page opens
   |  PUT  /api/campaign    GMs only, sent with their passcode
   v
Azure Static Web Apps, free plan: the website + a small API (Azure Functions)
   v
Azure Blob Storage: one private file, campaign.json
```

## Decisions

- **One campaign, two GMs.** The second GM is a backup who updates the map when
  the owner can't. Both have the same editing powers.
- **One passcode per GM**, stored in Azure settings and checked by the API,
  never in the page's code. `password234` is public, so it is retired. Use long
  random passcodes, because the first version has no limit on guesses.
- **Update on page refresh only** (since 2026-12-25). Checking every 5 seconds,
  paused while the tab is hidden, is built and switched off.
- **Send the full map only when it changed.** Otherwise the API replies "nothing
  changed", which keeps data use far below the free plan's monthly limit.
- **Two GMs saving at once:** the second save is refused, that GM's map
  refreshes, and a message asks them to redo the change. Nothing is silently
  overwritten.
- **Undo** covers your own changes since the last update from the other GM.
- **Backups:** Azure keeps earlier versions of the file. "Download backup" and
  reset stay.
- **Code stays on GitHub.** Pushing `next` deploys to Azure. `main` and the
  current site are untouched until the switch.

## Steps

| # | What we do | What you learn | Done when |
| --- | --- | --- | --- |
| 1 (done 2026-12-23) | Set up the account, a budget alert and a resource group; put today's app online | Subscriptions, resource groups, Static Web Apps, deploying from GitHub | The map opens at an Azure link |
| 2 (done 2026-12-23) | Create the storage, upload a copy of the campaign, add the read API | Storage accounts, Functions, app settings and secrets | `/api/campaign` returns the campaign |
| 3 (done 2026-12-23) | Add the save API: passcodes, checks on the data, clash protection | Protecting an API, ETags (version tags on a file) | A wrong passcode or outdated save is refused, with tests |
| 4 (done 2026-12-25) | Connect the app: autosave, 5-second refresh, "Saved" / "Not saved" status | Reading logs: skipped for now | A change on one device appears on another |
| 5 | Try it with both GMs on the copy, then switch | Monitoring and costs | The group uses the new link |

**Before step 5 (owner, 2026-12-25):** add a second campaign on the same map, so
the group has a reason to move. It is its own run.

Each step is one run through the stages, with your review in between.

## The switch (step 5)

1. Stop editing the old map.
2. Import the latest `campaign.json` from `main` into Azure.
3. Check that holders, battles and the log match.
4. Share the new link. Keep the old site as a fallback, with a "we've moved"
   notice if you approve that change to `main`.

### Must fix at go-live: hide the site

The owner postponed this on 2026-12-23 and asked that it not be forgotten.
**Step 5 is not done until these are settled:**

- [x] Replace `password234` with a passcode that isn't in the code or on GitHub.
      Done 2026-12-25. Never write the new one in this repository.
- [ ] Make the GitHub repository private. It shows the site's link. Only do this
      once the group has moved: on GitHub's free plan it takes the old map
      offline.
- [ ] Decide whether a private link is enough, or viewers need a shared code or
      an invitation too.

## Cost

The website and API use the free plan. Storage should cost pennies a month. The
budget alert sends an email; it does not stop spending. To remove everything,
delete the one resource group.

The subscription is a free trial with Azure's spending limit on (checked
2026-12-23), so it can't run up charges for now. To keep the site running after
the trial, the owner must upgrade to pay-as-you-go, which has no built-in cap.
Decide before the trial ends, and before the group switches in step 5.

## Technical notes

- Static Web Apps' built-in API can't use a managed identity, so the storage
  connection string is a secret in app settings. It never goes in the repo.
- Send the passcode in a custom header. Static Web Apps uses `Authorization`
  itself.
- The API refuses to save anything `normalizeState` would have to repair.
- The function runs on Node 22, and so does this computer.
- The server's data check reuses `normalizeState` from src/, bundled by
  `npm run build:api`.

- Azure logs (Application Insights) were skipped on 2026-12-24. The first 5 GB a
  month is free, then US$4.03 per GB in East Asia. Set a daily limit if added.

## Not included

Player accounts, players logging battles, a custom domain.
