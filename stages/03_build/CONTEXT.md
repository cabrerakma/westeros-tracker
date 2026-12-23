# Stage 03: Build

Write the code and tests the plan calls for. Nothing more.

## Inputs

| File | Layer | Why |
| --- | --- | --- |
| ../02_plan/output/plan.md | 4 | What to change, in what order |
| ../01_spec/output/brief.md | 4 | The acceptance criteria, to keep the work on target |
| _config/conventions.md | 3 | Where code goes, state rules, test style |
| _config/design.md | 3 | Only if the plan touches UI or styles |
| _config/commands.md | 3 | Which commands to run while building |
| The files listed in the plan | — | The code you are changing |

Do not load: westeros-map-spec-v2.md, dist/, src/data/territories.geo.json,
scripts/source/, files the plan doesn't list (unless you need a function's
signature; read just that part).

## Process

1. Check that you're on the `next` branch (or the branch the owner named).
   Never build on `main`.
2. Follow the plan's build order. Write the tests the plan lists.
3. Run `npm test` as you go. Fix your own failures.
4. If the plan turns out wrong or incomplete, make the smallest sensible fix
   and record it in the build notes. If it needs a real decision, stop and ask.
5. Don't add features, refactors or dependencies the plan doesn't call for.
6. Don't commit.

## Outputs

- Code and tests in src/ (and scripts/ if planned).
- output/build-notes.md: files changed, where and why you departed from the
  plan, anything left undone, and what the owner should try by hand. Then stop.
