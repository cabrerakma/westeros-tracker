# Brief: live updates step 1 (put today's app on Azure)

**Blocking questions:** none.

## Goal

The app on `next` opens at an Azure link, and pushing `next` updates it. The
owner runs the Azure setup and understands what each piece is for.

## In scope

- A monthly budget alert of US$1 (or about the same in the billing currency),
  set up before anything else.
- One resource group that holds everything for this project.
- One Static Web App on the Free plan.
- A GitHub Actions workflow that runs the tests, builds, and deploys `next` to
  Azure. Its deployment token is stored as a GitHub secret.
- A short "Azure setup" section in the README: what exists, how to deploy, and
  how to delete it all.

## Out of scope

- Storage, the API, passcodes, autosave and live refresh (steps 2 to 4).
- Any change to how the app looks or works.
- Any change to `main`, the current site or the live campaign data.
- A custom domain.

## Acceptance criteria

| # | Criterion | Checked by (test / command / browser) |
| --- | --- | --- |
| 1 | A US$1 monthly budget exists with an email alert | Browser (Azure portal) |
| 2 | The resource group contains only the Static Web App, on the Free plan | Command (`az`) |
| 3 | The Azure link shows the map; clicking a territory opens its panel; GM mode works as it does today | Browser, on a computer and a phone |
| 4 | Pushing `next` runs the tests and build, then updates the Azure site | Command (`gh run list`) and browser |
| 5 | If a test fails, nothing is deployed | Reading the workflow: the deploy comes after the tests |
| 6 | The deployment token is not in the repository | Command (search the files) |
| 7 | The current GitHub Pages site still works, and `main` has no new commits from this work | Browser and `git log` |

## Open questions (non-blocking)

- Which region? (my default: East Asia, the closest to the owner.
  The website itself is served worldwide.)
- Names? (my default: resource group `rg-westeros-tracker`, app
  `westeros-tracker`)

## Good to know

- The Azure copy will show the older campaign saved on `next`, not the current
  one. The real campaign moves over in step 5.
- The link is public to anyone who has it, like today's site. The old
  `password234` still works on this copy, but edits there affect nobody else.
- The first deploy needs a commit and push to `next`. Both wait for the owner's
  go-ahead.
