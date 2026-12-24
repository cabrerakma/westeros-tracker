# Release notes: live updates step 4

On the Azure site (the group's current map is unchanged):

- A GM's change saves by itself and shows on every open map within about 5
  seconds. No more replacing campaign.json.
- GMs see "Saving…", "Saved" or "Not saved". An unsaved change is kept and
  retried. If both GMs save at once, the second is told to redo theirs.
- The server checks the GM passcode. It is no longer in the page's code.
- "Save to file" is now "Download backup" in the Changes tab.
- `npm run dev` uses a pretend campaign.

Docs touched: README.md, _config/conventions.md, _config/stack.md,
docs/live-updates-plan.md.

Proposed commit message:

> Document live saving and close live updates step 4
