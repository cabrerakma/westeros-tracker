# Plan: live updates step 1 (put today's app on Azure)

## Files

| File | New / changed | Why |
| --- | --- | --- |
| .github/workflows/deploy-azure.yml | New | Tests, builds and deploys `next` to Azure |
| README.md | Changed (stage 05) | "Azure setup": what exists, how to deploy, how to delete it |
| _config/stack.md | Changed (stage 05) | Record that pushing `next` now deploys |

The existing deploy.yml is not touched. It only runs on `main`.

## Data and type changes

None. No app code changes.

## The workflow

Runs only on a push to `next`: `npm ci`, `npm test`, `npm run build`, then

```yaml
- uses: Azure/static-web-apps-deploy@v1
  with:
    azure_static_web_apps_api_token: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN }}
    action: upload
    app_location: dist        # the folder the build step just made
    api_location: ""          # the API arrives in step 2
    output_location: ""
    skip_app_build: true
    production_branch: next   # so it updates the main Azure link, not a preview
```

GitHub stops at the first failed step, so failing tests mean no deploy.

## Tests

No new unit tests, because no app code changes. The existing tests run before
every deploy.

Criteria checked by command or browser instead: all (1 to 7), see the last
section.

## Build order

Owner = you run it in the VS Code terminal (PowerShell). Wait for each command
to finish before the next.

**1. Budget alert (owner, Azure portal).** At portal.azure.com search for "Cost
Management", open Budgets, then Add: scope Azure subscription 1, monthly, amount
1 (US dollars, or about the same in your currency), email alert at 100% of
actual cost.

**2. Turn on the web service for this subscription (owner).** New subscriptions
start with most services off. This takes a minute or two.

```powershell
az provider register --namespace Microsoft.Web --wait
```

**3. Create the resource group (owner).** The folder for everything we make.

```powershell
az group create --name rg-westeros-tracker --location eastasia
```

**4. Create the website on the Free plan (owner).** It shows a placeholder page
until the first deploy.

```powershell
az staticwebapp create --name westeros-tracker --resource-group rg-westeros-tracker --location eastasia --sku Free
```

**5. Give GitHub permission to deploy (owner).** The first line reads the
deployment token without showing it, the second stores it as a GitHub secret,
the third clears it. Anyone with this token can replace the site, so never paste
it anywhere.

```powershell
$token = az staticwebapp secrets list --name westeros-tracker --resource-group rg-westeros-tracker --query "properties.apiKey" -o tsv
gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN --repo cabrerakma/westeros-tracker --body $token
Remove-Variable token
```

**6. Write the workflow file (Claude, stage 03).**

**7. Commit and push `next` (Claude, only after the owner says yes).** This is
the first deploy.

**8. Check it (both, stage 04).**

## How each criterion is checked

| # | Check |
| --- | --- |
| 1 | The budget is listed in the portal |
| 2 | `az resource list --resource-group rg-westeros-tracker -o table` shows one item; `az staticwebapp show` says Free |
| 3 | Open the Azure link on a computer and a phone; click a territory; enter GM mode |
| 4 | `gh run list --branch next` shows a green run, and the link shows the map |
| 5 | Read the workflow: the deploy comes after tests and build |
| 6 | Search the repo: only the secret's name appears, never its value |
| 7 | The GitHub Pages link still opens; `git log main` has no commits from this work |

## Risks and questions

- **The budget page may not be ready.** On a new subscription, cost data can
  take a day or two to appear. If so, carry on and add it later: the free
  trial's spending limit protects you meanwhile.
- **East Asia might be refused** for a trial subscription. Fallback: West US 2.
  Visitors would hardly notice.
- **The app's web address is random** (Azure picks it). A custom domain is out of
  scope.
- **To undo everything:** `az group delete --name rg-westeros-tracker` removes
  the site. Then delete the GitHub secret and the workflow file.
