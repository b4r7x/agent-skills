# Live-run defect loop (optional)

For a project that is itself an agent tool or a long-running CLI: the crew builds a step, the user runs
the built tool live (often on its own repository), and every defect the live run exposes becomes one
package. This loop keeps the two apart: nobody edits the checkout while a run lives, and a defect is
fixed, gated, committed, rebuilt and smoke-tested before a new run starts.

## Classes of what a live run shows

| Class | Example | Action |
|---|---|---|
| 1 — a tool defect that blocks the run | a halt misread, a crash, a wrong state transition | End the run; record it; fix with the one-package loop; gates; commit; rebuild; smoke; NEW run |
| 2 — cosmetic | a label, a misaligned column | note it in a debt file; the run goes on |
| 3 — weak seat output | an implementer skipped tests | a correction through the tool's own channel; no code change |

Never rebuild while a run lives when the build deletes the outputs the run executes from.

## One-package defect fix

The `--one-package` shape with the defect record as the contract: the owner reproduces it with failing
tests at the chokepoints, the hard seat implements, the owner runs the scoped gates, the review seat
reviews, one fix round, the confirmation, then level 2 plus the e2e cases the defect touches. Docs that
describe the changed behaviour are updated in the same package as prose. Report
a status from the run-state enum; a red final gate is `blocked`, with the red gates named in `gates`.

## Smoke before every full run

After the commit and the rebuild, run the built tool on a trivial two-task feature in a scratch
repository with the real seats, end to end through its own stages. Only a green smoke starts the real
run. A new typed contract (a schema the tool sends to a model) gets a live probe before its first run.

## Hang guard (the orchestrator watching a live run)

- "No update for" ≥ 10 min → inspect: `ps` for the tool's child process and its CPU, the tail of the
  tool's own session log.
- Child alive and busy (test runner, compiler) → wait; re-check every 5 min; hard cap 25 min of silence
  per tool call.
- Child idle or absent and no events for 10 min → a hang: End the run, class-1 defect report with the
  evidence.
- A run is never left hanging unattended: one timed watcher per run checks the tool's pane or log when
  the run exceeds its expected duration without a report; re-arm the watcher after each check.

## Babysitter hand-off

A babysitter agent watches one run and returns one report: `applied` (the run finished and its result
was applied), `ended-on-defect` (with the class-1 record), or `hung`. The session reacts: `applied` →
level 2, commit, rebuild, next step; `ended-on-defect` → one-package fix, commit, rebuild, smoke, a NEW
babysitter for a NEW run of the same step with the defect note; `hung` → End the run through the tool's
own UI, treat as a defect report. The babysitter never edits the checkout and never messages a running
lane agent.
