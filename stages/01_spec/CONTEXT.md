# Stage 01: Spec

Turn a request into a short brief that can be tested. This is where the owner
makes the most edits, so keep it easy to edit: plain words, short lists.

## Inputs

| File | Layer | Why |
| --- | --- | --- |
| The owner's request in the conversation | 4 | What they asked for |
| docs/live-updates-plan.md | 3 | Current planned work, decisions and open questions |
| README.md, sections "Assumptions and decisions" and "Using it" | 3 | What the app does today and what's already decided |
| _config/stack.md | 3 | What is possible on this stack and hosting |
| references/brief-template.md | 3 | Shape of the brief |
| westeros-map-spec-v2.md | 3 | **Only** if the task touches the map, territories or factions. Its Revision 3 box overrides the rest. |

Do not load: src/, scripts/, other _config files, other stages' outputs.

## Process

1. Check stages/*/output/ for leftovers from an earlier run. If there are any,
   stop and ask the owner to archive them (see CONTEXT.md "Runs").
2. Restate the goal in one or two sentences.
3. Write what is in scope and, just as clearly, what is out of scope.
4. Write acceptance criteria as checks someone can do: "In GM mode, X happens
   when Y." Aim for 3 to 8. Mark each one as checkable by a unit test, a
   command, or by hand in a browser.
5. List open questions that only the owner can answer. Don't guess the
   answers. If a question blocks the run (for example, the backend isn't
   chosen), say so at the top.

## Outputs

- output/brief.md, following references/brief-template.md. Then stop and ask
  the owner to review and edit it.
