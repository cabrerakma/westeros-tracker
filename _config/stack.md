# Stack

- TypeScript, React 18, Vite 5, Vitest 2. Node 22 is installed (through nvm).
  Vite and Vitest are still pinned to these majors. Don't upgrade them without asking.
- Map: one inline SVG; pan and zoom with d3-zoom (d3-selection, d3-transition).
- Fonts are bundled locally (@fontsource/cinzel, @fontsource/im-fell-english).
  The only runtime network call allowed is to the backend, once one exists.
- Build-time only (devDependencies): d3-delaunay, polygon-clipping, shapefile.
  Never import these from src/.
- Keep dependencies few. Ask before adding a runtime dependency.

## Hosting and branches

- `main` deploys to GitHub Pages through .github/workflows/deploy.yml on every
  push to main (tests, then build, then publish). This is the live campaign.
- `next` is the live-updates version. Pushing it deploys to Azure Static Web
  Apps through .github/workflows/deploy-azure.yml (tests, build, then publish).
- Today the shared map is public/campaign.json, published by hand.
  The live-updates work replaces this with Azure Functions (api/, plain
  JavaScript on Node 22, own package.json) and Blob Storage
  (see docs/live-updates-plan.md).
- GitHub Pages is static and read-only. If routes are ever needed, use hash
  routing, not path routing.
