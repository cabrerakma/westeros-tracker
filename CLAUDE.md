# Westeros Tracker

A browser map tracking which faction holds each of 42 territories in a friends'
wargame campaign, with a battle history per territory. One GM edits; everyone
else watches. No turns, no game rules: it is a tracker only.

This folder is an ICM workspace. Start by reading CONTEXT.md, which tells you
which stage to run for the task. Load only the files that stage lists.

Hard rules:
- `main` is the live campaign on GitHub Pages. Never commit, merge or push to
  it unless the owner says so in this conversation. Planned work goes on `next`.
  Restore point: tag `stable-2026-11-24`.
- Never commit or push without the owner's go-ahead.
- Never read or edit dist/ or node_modules/.
- Don't hand-edit src/data/territories.geo.json. Change the tables at the top of
  scripts/generate-territories.mjs and run `npm run generate`.
- Don't edit public/campaign.json or archive/ (live campaign data) unless the
  task is about that data.
- Work one stage at a time. Write the stage's output, then stop and wait.
- If something is ambiguous, ask or flag it in your output. Where the owner has
  already said "simplest option wins", build the smaller thing.
