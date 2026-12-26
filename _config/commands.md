# Commands

| Command | What it does | When |
| --- | --- | --- |
| `npm run dev` | Dev server at http://localhost:5173 | To try things in a browser |
| `npm test` | Vitest, all unit tests | During build; always in verify |
| `npm run validate` | Checks the src/data files and public/campaign.json | After any data change; always in verify |
| `npm run check-colors` | Color-blind and grayscale check of faction colors (advisory, doesn't fail) | When faction colors change; in verify |
| `npm run build` | validate, then `tsc --noEmit`, then a static build into dist/ | Always in verify |
| `npm run build:api` | Bundles the server's data check into api/generated/. Part of `npm run build` | Before running the functions locally |
| `npm run generate` | Rebuilds territory shapes and adjacency. Overwrites territories.geo.json, seats, adjacency and region labels. | Only when the task is about map geometry |
| `npm run generate:board` | Redraws the War of the Five Kings map into src/data/board-game/, and stops if the drawing and the connections disagree. | Only when the task is about that map |
| `npm run generate:dance` | Redraws the Dance of the Dragons map into src/data/dance/ (not factions.json). | Only when the task is about that map |
| `npm run preview` | Serves dist/ | To check the built site |

Notes:
- This is Windows. Run npm from PowerShell or Git Bash; both work.
- A browser check (when the brief has UI criteria) can use a throwaway headless
  script in the scratchpad. Don't add it to the repo unless asked.
