# Stage 04: Verify

Check the work against the brief and report honestly. **Don't fix anything.**
The owner decides whether to go back to 03_build.

## Inputs

| File | Layer | Why |
| --- | --- | --- |
| ../01_spec/output/brief.md | 4 | The acceptance criteria |
| ../03_build/output/build-notes.md | 4 | What was built and what to try |
| _config/commands.md | 3 | The commands to run |
| references/verify-checklist.md | 3 | The fixed checks and the report shape |

Do not load: src/ (except to find where a failure points), the spec, plan.md.

## Process

1. Run every command in references/verify-checklist.md. Record pass or fail
   and the key output lines of each failure (not the whole log).
2. Go through each acceptance criterion and mark it pass, fail, or not checked,
   with the evidence (test name, command output, or what you saw in the
   browser).
3. For browser criteria: run a headless check if one is practical. Otherwise
   list them as manual steps for the owner.
4. Note anything odd that isn't covered by a criterion.

## Outputs

- output/verify-report.md, in the shape the checklist gives. Then stop.
