# Verify checklist

## Fixed checks (run every time)

1. `git branch --show-current` (must not be `main` unless the owner said so)
2. `npm test`
3. `npm run validate`
4. `npm run check-colors` (advisory: note any new warnings, it doesn't fail)
5. `npm run build`
6. `git status --short`: list changed files and confirm nothing in dist/,
   public/campaign.json or archive/ changed unless the brief asked for it.

## Report shape (output/verify-report.md)

```markdown
# Verify report: <run name>

**Verdict:** ready to ship / needs work / blocked

## Checks
| Check | Result | Notes |
| --- | --- | --- |

## Acceptance criteria
| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |

## Manual checks for the owner
- ...

## Other observations
- ...
```
