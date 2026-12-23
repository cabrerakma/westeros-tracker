# Plan: live updates step 3 (let the GMs save, safely)

Brief approved by the owner on 2026-12-23, with passcodes of at least 8
characters. The GMs are called `owner` and `backup` in saved versions.

## Files

| File | New / changed | Why |
| --- | --- | --- |
| api/src/save.js | New | Save logic: passcode, version, size and data checks. No Azure imports |
| api/src/passcodes.js | New | Works out which GM a passcode belongs to, if any |
| api/src/save.test.js, api/src/passcodes.test.js | New | Tests |
| api/shared/check.ts | New | The strict data check, built on the map's own `normalizeState` |
| api/shared/check.test.ts | New | Tests, including today's campaign.json |
| api/src/index.js | Changed | Adds the two new addresses and the conditional write to storage |
| package.json | Changed | `build:api` bundles check.ts into api/generated/check.js. Part of `npm run build`. Adds `esbuild` (already installed by Vite) as a direct dev dependency at the same version |
| vite.config.ts, tsconfig.json, .gitignore | Changed | Find the new tests, type-check api/shared, ignore api/generated |
| README.md, _config/ | Changed (stage 05) | Passcodes, saving, the new build step |

The deploy workflow doesn't change: it already runs `npm run build` first.

## Data and type changes

None to the file's shape.

**The strict check.** `normalizeState` quietly repairs bad data: a damaged battle
is dropped, a missing holder returns to its starting faction. That is fine when
opening a file, but when saving it could erase history unnoticed. So the server
runs `normalizeState` and refuses the save if the result differs from what was
sent. Tried on the current campaign: it passes unchanged, and damaged copies
are caught.

## The two new addresses

`PUT /api/campaign` saves. It needs `X-GM-Passcode` and `If-Match` (the version
tag the GM started from). Checks run in this order:

| Situation | Reply |
| --- | --- |
| Wrong, missing or removed passcode | 401 |
| No `If-Match` | 428 |
| Larger than 1 MB (today: 28 KB) | 413 |
| Not valid JSON, or fails the strict check | 400 |
| A newer version is stored | 412, "Someone else saved first" |
| Storage problem | 503, details in the server log only |
| Saved | 200 and the new version tag |

`POST /api/gm-check` replies 204 if the passcode is right and 401 if not. The map
will use it in step 4 when a GM enters GM mode.

- **Clash protection is done by storage itself:** the write carries the version
  tag, so two saves at the same instant can't both succeed.
- **Passcodes** come from the settings `GM_PASSCODE_OWNER` and
  `GM_PASSCODE_BACKUP`. One that is unset or under 8 characters never works. They
  are compared in constant time and never logged.
- **Who saved** is stored as a label (`savedby`) on each version of the file.

## Tests

| Test (file) | Proves | Covers criterion # |
| --- | --- | --- |
| Good save writes once, returns the new tag, records the GM (save) | Saving works | 1 |
| Wrong, missing or removed passcode gives 401 and no write (save, passcodes) | Only GMs save | 2 |
| Storage reports a newer version: 412 (save) | No silent overwrite | 3 |
| No `If-Match`: 428 and no write (save) | Version is required | 4 |
| Bad JSON, oversized, failed check: no write (save) | Bad data refused | 5 |
| Current campaign passes; damaged battle, missing territory, empty factions and missing battle list are refused (check) | The strict check | 5 |
| Unset, blank and 7-character passcodes never match (passcodes) | Safe when not set up | 6 |
| No reply or log line contains the passcode (save) | No leaks | 7 |

Criteria checked by command or browser instead: 1, 2, 3, 5, 7, 8 on the real
site (build order, step 4).

## Build order

**1. Code and tests (Claude, stage 03).** Includes a local run with the Azure
Functions tool, using throwaway passcodes and a separate temporary test file in
the storage, deleted afterwards.

**2. Commit and push `next` (Claude, only after the owner says yes).** With no
passcodes set up, every save is refused.

**3. Set two random throwaway passcodes in Azure (Claude).** So testing never
needs the owner's real ones.

**4. Check on the real site (Claude, stage 04).** Good save, wrong passcode,
outdated save, damaged data, and a removed passcode. Then put the campaign copy
back and remove the throwaway passcodes.

**5. Set the real passcodes (owner, Git Bash).** Nothing shows while typing. Use
letters, numbers and hyphens, make the two different, and don't reuse a password.

```bash
read -rsp "Your passcode: " P1; echo; read -rsp "Backup GM's passcode: " P2; echo
az staticwebapp appsettings set --name westeros-tracker --resource-group rg-westeros-tracker --setting-names "GM_PASSCODE_OWNER=$P1" "GM_PASSCODE_BACKUP=$P2" --output none
unset P1 P2
```

To change one later, run the same command with only that setting. To remove one:
`az staticwebapp appsettings delete --name westeros-tracker --resource-group rg-westeros-tracker --setting-names GM_PASSCODE_BACKUP`

## Risks and questions

- **Short passcodes can be guessed**, because guesses aren't limited. Eight random
  characters are fine; a word such as "westeros" is not. Limiting guesses can be
  added later if wanted.
- **The generated check file isn't in the repository**, so the deploy must
  include it. If it didn't, the API would stop working; stage 04 would catch that,
  and only the test site would be affected.
- **Setting changes restart the function**, so the API may be slow or briefly
  unavailable for a moment afterwards.
- **If the map's data rules change later**, the server gets the same rules at the
  next deploy.
