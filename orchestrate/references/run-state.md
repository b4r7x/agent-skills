# Run state

The run directory is the only shared memory. The session, every owner and every gate agent read and
append to it; after a context reset the session reads `LOG.md` tail and the report files and continues.

## Layout

```text
<run>/                     default .crew/<yyyy-mm-dd>-<step>/ ; keep it out of git (.gitignore or outside the repo)
  LOG.md                   append-only, one line per event with the time
  PLAN.md                  the step, the package contracts, the chains and waves, the bounds
  <pkg>-brief.md           what the implementer got
  <pkg>-review.md          the review prompt
  <pkg>-conformance.md     the reviewer's verdict (codex -o writes it; other tools: the owner saves the final text)
  <pkg>-fix.md             the fix-round brief
  <pkg>-report.json        the owner's structured report
  gate-<wave>.md           the gate agent's result
```

## LOG line shapes

```text
- <HH:MM> — <pkg>: <what landed> · gates: <level-1 result> · review: <verdict → confirm verdict> · open: <items or none>
- <HH:MM> — fallback: <seat> spent (<signature>) → <seat>
- <HH:MM> — gate <wave>: <gate results> · red: <tests or none> · GO|STOP
- <HH:MM> — commit <short hash>: <subject>
```

Time from `date +%H:%M`. Never rewrite an earlier line.

## Package snapshot (before step 2 of the loop, and again before the review)

A tree hash of the working tree including untracked files, taken through a temporary index so the real
index is untouched. `git diff <before> <after> -- <owned files>` is then the package's delta and nothing
else: pre-existing edits and sibling packages' files are outside it.

```sh
export GIT_INDEX_FILE="$RUN/<pkg>-<before|after>.index"
git read-tree HEAD                       # `git read-tree --empty` in a repository without a commit
git ls-files -z -m -o -d --exclude-standard | xargs -0 git update-index --add --remove --
git write-tree                           # prints the tree hash; record it in the report
unset GIT_INDEX_FILE
```

The reviewer gets both hashes. Diffing a tree against the working tree directly (`git diff <tree>`)
misses untracked files; always diff tree to tree.

## Report schema (every owner returns it; the host's structured-output option enforces it)

```json
{
  "type": "object",
  "properties": {
    "pkg": { "type": "string" },
    "status": { "type": "string", "enum": ["done", "done-with-open-items", "blocked"] },
    "seat": { "type": "string" },
    "attempts": { "type": "integer" },
    "before": { "type": "string" },
    "after": { "type": "string" },
    "filesChanged": { "type": "array", "items": { "type": "string" } },
    "testsAdded": { "type": "array", "items": { "type": "string" } },
    "gates": { "type": "string" },
    "reviewVerdict": { "type": "string" },
    "open": { "type": "array", "items": { "type": "string" } },
    "handback": { "type": "string" }
  },
  "required": ["pkg", "status", "seat", "attempts", "before", "after", "filesChanged", "gates", "reviewVerdict", "open", "handback"]
}
```

`seat` names the seat that produced the accepted implementation (`impl: sonnet` when a fallback alternated).
`handback` is one line: files and line delta, the root cause fixed and its callers, what was reused,
what was deleted, the gates run, what was skipped and why. `open` items each name a file and the owning
package or the decision the user must take.

## States and transitions

| State | Meaning | Dependents |
|---|---|---|
| `pending` | not started | wait |
| `running` | an owner holds it | wait |
| `done` | acceptance evidence and level-1 gates pass; review confirmed; no open items | start |
| `done-with-open-items` | acceptance evidence and gates pass; every open item has an owner package or a named decision, and none can invalidate a dependent's prerequisite | start |
| `blocked` | attempt or review budget spent, DOES NOT CONFORM after the fix round, a halt signature, a worker exited without a report twice, or a red final gate (`--one-package`) | do not start; report |

Only the owner moves a package out of `running`. A gate agent moves nothing; it reports.

## Budgets (count toward them: every worker call for that package, on any seat)

| Budget | Default | Spent by |
|---|---|---|
| implementer attempts | 2 | first call and one fix round, including the attempt a fallback restarts |
| review cycles | 1 | review → fix → confirm |
| timeouts per seat | 2 consecutive | a call that hits its wall-clock cap |
| throttle retries | 3 | a weak 429 / rate-limit retry |

Resuming after a reset and switching seats do not refill a budget.

## Restart reconciliation

After a reset or a crash: for every package without a report, read its LOG lines, check `ps` for a
live worker, and compare the owned files against the recorded `before` tree. A live worker: wait with
a timed loop. No worker and a delta present: the owner treats the delta as attempt 1's output and runs
level-1 gates on it. No worker and no delta: the package returns to `pending` with its attempts intact.
A worker that exited without a report twice makes the package `blocked`.
