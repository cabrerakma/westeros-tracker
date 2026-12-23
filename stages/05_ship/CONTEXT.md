# Stage 05: Ship

Update the docs and prepare the commit. Commit only after the owner says yes.

## Inputs

| File | Layer | Why |
| --- | --- | --- |
| ../04_verify/output/verify-report.md | 4 | Must say "ready to ship" (or the owner accepted the open points) |
| ../03_build/output/build-notes.md | 4 | What changed |
| ../01_spec/output/brief.md | 4 | What the feature is, in the owner's words |
| README.md | 3 | To update |
| docs/live-updates-plan.md | 3 | To tick off finished steps or record new decisions |

Do not load: src/, the spec.

## Process

1. If the verify verdict isn't "ready to ship" and the owner hasn't accepted
   the open points, stop.
2. Update the README where behavior, commands, setup or decisions changed.
   Keep the README's existing sections; edit in place.
3. Update docs/live-updates-plan.md if a build step is done or a decision
   was made.
4. Write the release notes and a proposed commit message (a short summary
   line in plain English, then a few lines of detail).
5. Ask the owner to approve. On approval, commit on `next`. Never push to or
   merge into `main` unless the owner says so in this conversation.
6. Remind the owner to archive this run's outputs to runs/<run-name>/.

## Outputs

- README.md and docs updates.
- output/release-notes.md: what changed for users, docs touched, and the
  proposed commit message. Then stop.
