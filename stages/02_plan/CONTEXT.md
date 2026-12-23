# Stage 02: Plan

Decide how to build what the brief asks for.

## Inputs

| File | Layer | Why |
| --- | --- | --- |
| ../01_spec/output/brief.md | 4 | What to build (the owner may have edited it; their version wins) |
| _config/conventions.md | 3 | Where code goes and the rules for state |
| _config/stack.md | 3 | Versions, hosting, what not to add |
| README.md, section "Data files" | 3 | Data rules, only if the plan touches src/data |
| references/plan-template.md | 3 | Shape of the plan |
| src/types.ts and the specific src files the change touches | — | Read only what you need to name the changes precisely |

Do not load: westeros-map-spec-v2.md, dist/, src/data/territories.geo.json,
scripts/source/.

## Process

1. If the brief has unanswered blocking questions, stop and say so.
2. List every file to create or change, with one line on why.
3. Note any change to src/types.ts, GameState or the JSON data shapes, and
   what happens to existing files (for example, an old campaign.json).
4. List the tests to add and what each one proves. Map every acceptance
   criterion to a test, a command, or a browser check.
5. Break the work into small steps in build order.
6. Flag risks and anything in the brief that's ambiguous. Don't guess.

## Outputs

- output/plan.md, following references/plan-template.md. Then stop.
