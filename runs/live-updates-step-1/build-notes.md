# Build notes: live updates step 1 (put today's app on Azure)

## Files changed

- .github/workflows/deploy-azure.yml (new): on a push to `next`, runs the tests
  and build, then deploys dist/ to Azure. No app code changed.

## Azure and GitHub setup (done by the owner, checked 2026-12-23)

- Microsoft.Web is registered.
- Resource group `rg-westeros-tracker`, East Asia.
- Static Web App `westeros-tracker`, Free plan:
  https://mango-flower-079add500.5.azurestaticapps.net
- GitHub secret `AZURE_STATIC_WEB_APPS_API_TOKEN` exists. Its value is only
  proven by the first deploy.

## Departures from the plan

- The owner's terminal is Git Bash, so step 5 was given in a Git Bash version.
  The plan still shows PowerShell; the other commands work in both.

## Left undone

- Budget alert (criterion 1): no budget found on the subscription yet.
- First deploy: waits for the owner's go-ahead to commit and push `next`.
- README and _config/stack.md updates belong to stage 05.

## Checks run

- `npm test`: 54 passed. `npm run build`: passed, data OK.

## To try by hand after the first deploy

- Open the Azure link on a computer and a phone, click a territory, enter GM
  mode. The map shown is the older campaign saved on `next`.
