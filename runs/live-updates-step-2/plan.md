# Plan: live updates step 2 (store the campaign in Azure and read it)

Brief approved by the owner on 2026-12-23, with both defaults: earlier versions
are kept 30 days, and players' names may be readable at `/api/campaign`.

## Files

| File | New / changed | Why |
| --- | --- | --- |
| api/package.json, api/package-lock.json | New | The function's own dependencies: `@azure/functions`, `@azure/storage-blob`. Kept apart from the map's |
| api/host.json | New | Standard Azure Functions settings |
| api/src/campaign.js | New | The logic: turn a storage result into a reply. No Azure imports, so it can be tested anywhere |
| api/src/campaign.test.js | New | Tests for that logic |
| api/src/index.js | New | Connects the logic to Azure: `GET /api/campaign`, reads the file from storage |
| azure/storage-lifecycle.json | New | The rule that deletes earlier versions after 30 days |
| public/staticwebapp.config.json | New | Tells Azure to run the function on Node 22. Holds no secrets |
| vite.config.ts | Changed | Lets `npm test` find the tests in api/ |
| .gitignore | Changed | Ignore `api/local.settings.json`, which holds the connection string locally |
| .github/workflows/deploy-azure.yml | Changed | `api_location: api`, so the function is published with the site |
| README.md | Changed (stage 05) | Storage, app setting, running the function locally |

Plain JavaScript, so the function needs no build step.

## Data and type changes

None. The file has the same shape as today's `campaign.json`, and the function
returns its bytes unchanged. Checking the data matters when saving, in step 3.

## How the function replies

| Situation | Reply |
| --- | --- |
| Normal | 200, the file, an `ETag` (version tag) and `Cache-Control: no-cache` |
| Caller sends the latest tag in `If-None-Match` | 304, no body |
| File missing | 404, `{"error": "No campaign has been stored yet."}` |
| Setting missing or storage failing | 503, `{"error": "The campaign can't be loaded right now."}`. Details go to the server log only |

Azure may add a `W/` prefix to the tag when it compresses a reply, so the
function ignores that prefix when comparing.

## Tests

| Test (file) | Proves | Covers criterion # |
| --- | --- | --- |
| Returns the bytes unchanged, with the tag (campaign.test.js) | The normal reply | 1 |
| Same tag, with and without `W/`, gives 304 and no body | "Nothing changed" works | 2 |
| Old tag gives 200 with the full file | Updates are not missed | 2 |
| Missing file gives 404 | Clear error | 3 |
| Storage error containing a fake key gives 503 without it | Nothing leaks | 3 |

Criteria checked by command or browser instead: 1, 2, 4, 5, 6, 7 (last section).

## Build order

**1. Code and tests (Claude, stage 03).** Nothing in Azure changes.

**2. Turn on the storage service (owner, Git Bash; run all of these from the
project folder, in one terminal).**

```bash
az provider register --namespace Microsoft.Storage --wait
```

**3. Check the name is free (owner).** Storage names are shared by all of Azure.
If `nameAvailable` is false, pick another (lowercase letters and digits only) in
the first line. Later steps use `$SA`.

```bash
SA=westeroscampaign
az storage account check-name --name $SA
```

**4. Create the storage account (owner).** Private, and the cheapest kind.

```bash
az storage account create --name $SA --resource-group rg-westeros-tracker --location eastasia --sku Standard_LRS --kind StorageV2 --allow-blob-public-access false --min-tls-version TLS1_2 --query "{name:name,state:provisioningState}"
```

**5. Keep earlier versions for 30 days (owner).**

```bash
az storage account blob-service-properties update --account-name $SA --resource-group rg-westeros-tracker --enable-versioning true --query isVersioningEnabled
az storage account management-policy create --account-name $SA --resource-group rg-westeros-tracker --policy @azure/storage-lifecycle.json --query name
```

**6. Read the connection string without showing it (owner).** It gives full
access to the storage. Never paste it anywhere.

```bash
CONN=$(az storage account show-connection-string --name $SA --resource-group rg-westeros-tracker --query connectionString -o tsv | tr -d '\r')
```

**7. Create the container and upload a copy of the live campaign (owner).** This
only reads from `main`.

```bash
git fetch origin main
git show origin/main:public/campaign.json > /tmp/campaign.json
az storage container create --name campaign --connection-string "$CONN"
az storage blob upload --container-name campaign --name campaign.json --file /tmp/campaign.json --content-type application/json --connection-string "$CONN" --query etag
```

**8. Give the connection string to the site (owner).** `--output none` matters:
without it, the command prints the secret.

```bash
az staticwebapp appsettings set --name westeros-tracker --resource-group rg-westeros-tracker --setting-names "CAMPAIGN_STORAGE=$CONN" --output none
unset CONN
```

**9. Try the function on this computer (optional, see the question below).**

**10. Commit and push `next` (Claude, only after the owner says yes).**

**11. Check it (Claude, stage 04).**

## How each criterion is checked

| # | Check |
| --- | --- |
| 1 | Download `/api/campaign` and compare it with the uploaded copy |
| 2 | Ask again with the returned tag; expect 304 and 0 bytes |
| 3 | The tests above |
| 4 | Open the file's direct storage address without a key; expect a refusal |
| 5 | Upload the same copy again, then list versions; expect two |
| 6 | Search the repo and the published files for `AccountKey` |
| 7 | Open the Azure map; check `git log origin/main` |

## Risks and questions

- **Question: install Node 22 on this computer?** The local Azure Functions tool
  and the newest storage library need Node 22 or later; this computer has 20.11.
  *My default: yes, install Node 22 LTS before step 9.* Node 20 is past its end
  of support anyway. The map's Vite and Vitest versions stay as they are. If you'd
  rather not, skip step 9: the tests cover the logic, and we try the rest on the
  Azure site, which nobody else uses yet.
- **The 30 days count from when a version was saved**, not from when it was
  replaced. After a quiet month, the version you just replaced may be deleted
  within a day or so. "Download backup" covers that case.
- **Step 3 needs the map's data check (`normalizeState`) on the server.** That
  code is TypeScript in src/, so step 3 will add a small build step for the
  function. Not needed yet.
- **To undo:** delete the storage account and the app setting. The live campaign
  is not involved.
