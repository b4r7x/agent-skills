# Review contract

Every package ends with a conformance review by a seat that did not write the code, in a fresh
read-only context, then one fix round, then a confirmation by the same reviewer. The standard is the
12-tag checklist below: a diff that is correct at the root cause, placed where its rule lives, built
from what the project already has, with nothing speculative and every changed behaviour tested first.

## Independence

- The reviewer runs in a separate agent context. A different model from the implementer is preferred.
- When the fallback ladder puts the review on the owner's model, the LOG line records it.
- The reviewer sees the contract, the owned files, the package delta and the rules. It does not see
  the implementer's explanation of what it did.

## Review prompt (write it to `<run>/<pkg>-review.md`)

```text
You review ONE work package, read-only. Do not edit files. Verdict first, then findings.

Contract: <the package's behaviour paragraph and acceptance evidence, copied>
Owned files: <list>
Delta: run `git diff <before-tree> <after-tree> -- <owned files>` (both hashes given); new files are in it.
Pre-existing edits in these files, not part of this package: <list or "none">
Project rules: <copied from the repository instructions>

Answer with:
1. Verdict: CONFORMS | CONFORMS WITH FINDINGS | DOES NOT CONFORM.
2. Contract coverage table: one row per contract sentence → the test or hunk that proves it, or MISSING.
3. Findings, one per line, in file order: `file:line — <tag>: what. fix.`
4. Do the named tests prove the claim? Name any test the old code would also pass.
Tags: scope, residue, dup, dep, speculative, misplaced, guard, mask, superseded, symptom, untested, gates.
```

## Tags

| Tag | Flags |
|---|---|
| `scope` | a hunk not traceable to the contract or an enabling refactor |
| `residue` | a revertable leftover, debug output, commented-out code, a narrating comment |
| `dup` | a rule the diff states twice or that existing code already states |
| `dep` | code the project's stack already provides, or an unnamed new dependency |
| `speculative` | code no production path calls, an option with one value, an interface with one implementation |
| `misplaced` | code outside the module that owns its rule |
| `guard` | a check with no triggering input |
| `mask` | a catch without a recovery, an unhandled promise, a default that hides a failure |
| `superseded` | code the change made dead, or an old path left after a migration |
| `symptom` | a fix outside the chokepoint |
| `untested` | a changed behaviour with no test that failed first |
| `gates` | a project gate not run or failing |

## Verdict meanings

| Verdict | Owner's next step |
|---|---|
| CONFORMS | level-1 gates already green → LOG line, report `done` |
| CONFORMS WITH FINDINGS | one fix round by the fix seat, owner re-runs level-1, confirmation |
| DOES NOT CONFORM | one fix round if the findings are bounded and inside the owned files; else `blocked` with the verdict text |

## Fix round brief (`<run>/<pkg>-fix.md`)

The review file verbatim, the owned files, the project rules, "fix every finding inside the owned
files; a finding outside them goes under `open`; never weaken a test; never stage or commit". The fix
seat runs workspace-write. The owner re-runs the level-1 gates; the fixer's gate claims are not evidence.

## Confirmation prompt (same reviewer, read-only)

```text
Re-read your review at <path> and the new delta `git diff <before-tree> <after-tree> -- <owned files>`.
Per finding answer FIXED | DEFERRED (with the reason given) | STILL OPEN. One line each. Then the final verdict.
```

STILL OPEN: trivial → the owner fixes it and re-runs level-1; otherwise the package is
`done-with-open-items` only when the acceptance evidence and gates pass and the item cannot invalidate
a dependent package's prerequisite; else `blocked`.

## Wave gate review

The gate agent walks the tag list above over the whole wave delta with
the acceptance criteria, repository rules, gate commands and the diff, no implementer explanations and
no package verdicts. It fixes trivial `residue`, `dup`, `guard` and `mask` inside the wave's files and
lists the rest; it never weakens a test.
