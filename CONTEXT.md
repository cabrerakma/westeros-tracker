# Routing

## Which stage to start at

| Task | Start at |
| --- | --- |
| New feature or a build step of docs/live-updates-plan.md | stages/01_spec |
| Small bug fix with a clear cause | stages/02_plan (write a 3-line brief into 01_spec/output/brief.md first) |
| Tiny change (copy, a color, one line of CSS) | No stages. Just do it, then run `npm test` and `npm run build`. |
| "Is it working?" / check before a merge or deploy | stages/04_verify |
| Docs only, after work is merged | stages/05_ship |
| Exploratory debugging (live sync, odd browser behavior) | No stages. Work with the owner directly. |

## The stages

| Stage | Job | Writes |
| --- | --- | --- |
| 01_spec | Turn the request into a short, testable brief | stages/01_spec/output/brief.md |
| 02_plan | Decide which files change, data shapes, tests | stages/02_plan/output/plan.md |
| 03_build | Write the code and tests the plan calls for | code in src/ (and scripts/), stages/03_build/output/build-notes.md |
| 04_verify | Run every check, compare against the brief | stages/04_verify/output/verify-report.md |
| 05_ship | Update the README, prepare the commit | stages/05_ship/output/release-notes.md |

Each stage reads the previous stage's output. If the owner has edited that
file, their version wins.

## Runs

One run is one feature (for example "live updates step 2: storage and read API").
Before starting a new run at stage 01, check whether any stages/*/output/ folder
still holds files. If so, move them to runs/<short-run-name>/ first, so the new
run never reads stale work. Ask the owner for the run name if it's unclear.

## Shared reference

- _config/stack.md: versions, pins, hosting, branches
- _config/conventions.md: where code goes, coding and test style
- _config/design.md: look and feel, colors, accessibility
- _config/commands.md: npm scripts and when to run them
- README.md: data rules ("Data files") and past decisions ("Assumptions and decisions")
- docs/live-updates-plan.md: the current planned work
- westeros-map-spec-v2.md: the original spec. Partly out of date: its
  "Revision 3" box overrides the rest. Read it only when a stage says to.

Each stage's CONTEXT.md says which of these to load. Don't load the others.
