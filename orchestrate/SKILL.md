---
name: orchestrate
description: >-
  Orchestrates a multi-model implementation: decompose a step into work packages, run each package through
  one loop (owner writes failing tests and a brief → an implementer model builds → the owner runs the gates →
  an independent model reviews for conformance → one fix round → confirmation), schedule packages in waves
  with fresh gate agents, fall back along a model ladder when a provider's usage is spent, and commit only at
  a green gate. Works in any repository; the project's gates and conventions are discovered, never assumed.
  Use when the user says "orchestrate this with the crew", "plan into packages, implement, review, fix",
  "run the package loop", "crew: impl=… review=…", or wants cheap models to build what a strong model
  planned and another model to check. NOT for a one-file change (do it directly), not for a repo-wide
  audit, and not for a single plan built by one tool.
metadata:
  author: b4r7x
  version: "1.0.0"
  argument-hint: "[owner=<seat>] [impl=<seat>[*<weight>],...] [hard=<seat>] [review=<seat>] [fix=<seat>] [gate=<seat>] [--no-fallback] [--one-package] <step | plan file>"
---

# Orchestrate

A crew of models builds a step the way a senior team would: one seat plans and tests, cheaper seats
implement, an independent seat reviews, a strong seat fixes what the review found. This skill owns
decomposition, scheduling, acceptance, retries and run state. Executors (`claude`, `codex`, `opencode`,
or a project's own pipeline CLI for one package) own launching a worker and collecting its result. The
skill runs in any repository and depends on no other skill or tool. The review standard is the
12-tag checklist in [references/review-contract.md](references/review-contract.md): every review and
every gate agent grades against it.

## When to use / when not

- **Use** for a step that splits into 2+ work packages with their own tests, where the user wants a
  cheaper model to implement and a different model to check, overnight or unattended.
- **One package** (`--one-package`): a defect fix with one owner, one implementer, one review. No waves.
- **Not** for a change one agent finishes in one sitting, for a repo-wide audit, or when the user named
  one tool to build one plan (one planner session, one implementer per task, one review: that is the
  tool's own pipeline, not a crew).

## Crew and override grammar

| Role | Does | Default seat |
|---|---|---|
| owner | writes failing tests and the brief, runs gates, judges, never implements | `claude:opus` |
| impl | ordinary packages | `opencode:opencode-go/deepseek-v4.1-flash` |
| hard | packages marked hard (merge logic, state machines, concurrency) | `codex:gpt-6.1-sol@xhigh` |
| review | read-only conformance review | `codex:gpt-6-astra@high` |
| fix | one fix round after each review | `codex:gpt-6.1-sol@xhigh` |
| gate | fresh bug hunt over a wave diff plus the level-2 gates | `claude:opus` |

```text
crew: [owner=<seat>] [impl=<seat>[*<weight>],...] [hard=<seat>] [review=<seat>] [fix=<seat>] [gate=<seat>]
      [--no-fallback] [--one-package]
seat := tool ":" model ["@" effort]        tool ∈ claude | codex | opencode
```

Parse `*weight` then `@effort` from the right; a model id is an opaque string for its tool. Weights are
positive integers, default 1; weighted rotation follows package order. Reject unknown or duplicate keys
before dispatch. `review=` replaces every conditional default. `owner=` selects the package-owner
workers; it cannot change the session that runs this skill. Overrides pick the initial seats; the
fallback ladder stays on unless `--no-fallback`. Full table, ladder and detection signatures:
[references/defaults.md](references/defaults.md). The session that loads this skill holds the
conversation and spawns owners; it does not implement and does not grade its own briefs.

## Preflight (once per run)

1. Read the repository instructions in scope (`AGENTS.md`, `CLAUDE.md`, scoped copies) and the manifest.
2. Resolve the three gate levels from the docs or the manifest scripts; ask once when they are not named.
   Template: [references/gate-levels.md](references/gate-levels.md).
3. `command -v` each seat's tool; a missing tool is a preflight failure, not a silent fallback.
4. Record the run baseline: `git rev-parse HEAD`, `git status --short -uall`; list pre-existing edits.
5. Ask once whether this session may commit at green gates (a standing instruction counts).
6. Set bounds: 2 implementer attempts per package, 1 review → fix → confirm cycle per package,
   wall-clock cap per worker call (executors reference), packages per wave. Resuming or switching
   providers never resets a budget.
7. Create the run directory and `LOG.md`: [references/run-state.md](references/run-state.md).
8. Print the normalized crew, the gate commands and the bounds before the first dispatch.

## Decompose into packages

Each package gets a contract the owner can test and the reviewer can grade: a name, the behaviour in
one paragraph, the acceptance evidence (named tests, or another executable check for docs or config
work), the owned files (plus their colocated tests), the dependencies on other packages, `hard: yes|no`,
and any pre-existing edits in its files. Schedule by declared dependencies and shared resources (files,
generated outputs, lockfiles, ports, build directories); disjoint files alone do not authorise parallel
execution. Packages that share a resource form one sequential chain; independent chains run in parallel.

## Package loop (one owner agent per package)

1. **Read** the owned files; verify every line reference in the contract against the tree.
2. **Snapshot** the package baseline (tree hash of tracked and untracked files, run-state reference).
3. **Tests first.** Write the failing tests; run them; see them fail for the stated reason. A defect is
   reproduced before it is fixed.
4. **Brief.** Write `<run>/<pkg>-brief.md` through the host's file-write tool, never a shell heredoc
   (shell guards reject heredocs that mention git). Content: behaviour, owned files, failing tests,
   project rules from the repository instructions, "edit only these files", "never stage or commit".
5. **Implement** with the package's seat (`hard` → the hard seat). Command shapes and caps:
   [references/executors.md](references/executors.md). The implementer's own test claims are not
   evidence; a test its sandbox could not run is unverified.
6. **Level-1 gates**, run by the owner: lint on the changed files, typecheck, the tests of the owned
   files. The owner may repair test-only breakage and trivial residue. A production miss goes back
   to the implementer as one fix round (attempt 2 of 2).
7. **Conformance review** by the review seat, read-only, in a context that did not write the code:
   contract, owned files, the package delta (snapshot → now), project rules, the tag checklist. Verdict
   CONFORMS / CONFORMS WITH FINDINGS / DOES NOT CONFORM plus findings `file:line — tag: what. fix.`
   Template: [references/review-contract.md](references/review-contract.md).
8. **Fix round** by the fix seat (workspace-write) on the findings, then the owner re-runs level-1,
   then the same reviewer confirms FIXED / DEFERRED / STILL OPEN per finding. STILL OPEN after the
   round: trivial → the owner fixes it; else the package is `blocked`.
9. **Record.** One `LOG.md` line (time, package, what, gates, verdict → confirm, open items) and the
   structured report (run-state reference). The owner's final text is that report.

The owner never takes over implementation when the bounds are spent. It reports `blocked`.

## Waves and gates

A wave is the set of chains that can run together. After each wave a fresh gate agent (gate seat) runs
the level-2 gates and a tag-checklist review over the whole wave delta with a context that holds
the acceptance criteria, the repository rules, the gate commands and the diff, but no implementer
explanations or prior verdicts. It fixes a package's own small mistakes inside that package's files,
never weakens a test to make it green, names every red test, and answers GO or STOP for the next wave
(STOP when typecheck is red or more red tests remain than the preflight bound allows). The last wave's
gate runs level 3. Script skeleton for a workflow host:
[references/workflow-script.md](references/workflow-script.md).

## Fallback ladder

Switch seats only on a confirmed usage or quota signature from the provider, or after a bounded retry
budget (3 tries with backoff) on a bare `429` / rate-limit message. Before any switch: confirm the
previous worker exited, inspect its partial edits, record continue-vs-clean. Auth signatures halt.

| Spent | Move to |
|---|---|
| DeepSeek via the API provider | `opencode:opencode-go/deepseek-v4.1-flash` for every impl call |
| both DeepSeek providers | impl alternates `claude:claude-sonnet-5-5` and `codex:gpt-6.1-sol`; LOG records which built each package |
| codex (review, hard and fix seats refuse) | review and fix move to the owner model in a fresh context, LOG records it; impl stays on DeepSeek |
| the owner's own provider | stop the run and report; nothing else can judge |

Every fallback is one LOG line with the time. `--no-fallback` turns each row into a `blocked` package.

## Commit rule

Workers never run `git add`, `git stage`, `git commit`, `git stash`, `git checkout --`, `git reset`
or a build that deletes outputs. The session commits only when the user authorised it in preflight,
at a green level-2 gate, only this run's changes, one line in the repository's own commit style
(read the last five subjects), no body, no trailers unless the repository requires them.

## Wake-up discipline (unattended runs)

- One timed watcher per running wave. Never wait on an agent's idle; every wait is a timed loop.
- No polling messages to a running worker. Cancellation, corrected requirements and a dependency's
  failure are sent at once.
- A worker call runs under its wall-clock cap. When the host's shell tool caps timeouts lower, run the
  call in the background with its log on disk and wait with a timed loop.
- Read `LOG.md` tail and the report files after any context reset; they are the state.

## Report (the session's final text)

Packages by state (`done`, `done-with-open-items`, `blocked`) with verdicts, the gate results per
wave, every fallback taken, the commits made or the reason none was, and the open items with their
owner package or decision. The optional live-run defect loop for a tool that is itself under
development: [references/live-run-defect-loop.md](references/live-run-defect-loop.md).

## Common mistakes

- **The owner implements** when the implementer stalls. The bound exists so the report says `blocked`.
- **Reviewing against `HEAD`** in a shared tree: pre-existing and sibling edits land in the review.
  Diff snapshot → snapshot.
- **Trusting the implementer's test line.** The owner runs the gates. A sandbox cannot prove a test ran.
- **Parallel on file disjointness alone.** A shared lockfile or generated output serialises the chain.
- **Falling back on a bare 429.** Retry first; switch on a confirmed usage signature.
- **The gate agent knows the briefs.** Then it sees what the authors saw. Give it criteria and the diff.
- **Reviewer = author's model and nobody wrote it down.** Record every independence loss in LOG.
