# Crew defaults, ladder and detection

The defaults encode one owner's policy from a long multi-model run (2026-10). Override any seat from the
invocation; the ladder stays on unless `--no-fallback`.

## Seats

| Role | Default seat | Why |
|---|---|---|
| owner | `claude:opus` | writes tests and briefs, runs gates, judges; strong at reading a tree, never grades its own brief |
| impl | `opencode:opencode-go/deepseek-v4.1-flash` | cheap, proven on ordinary packages; add a second provider with `*weight` when one is available |
| hard | `codex:gpt-6.1-sol@xhigh` | merge logic, state machines, concurrency; used instead of DeepSeek on a `hard: yes` package, not after it fails |
| review | `codex:gpt-6-astra@high` (engine and core packages); `codex:gpt-6.1-sol@xhigh` acceptable for the rest | one to two points above Sol on broad reasoning; few calls, cost irrelevant; independent of every author |
| fix | `codex:gpt-6.1-sol@xhigh` | fixes review findings in one workspace-write round |
| gate | `claude:opus` | fresh context, bug hunt across packages, level-2 gates |

Weighted rotation: with `impl=A*2,B*1` and packages P1..P6, the seats are A, A, B, A, A, B. A package
the plan marks `hard` skips the rotation and takes the hard seat. A reviewer never grades code its own
model wrote in the same package when another seat is available; when it must, the LOG line says so.

The session that loads the skill is the conversation holder. Spawned owners run on the owner seat.
The session never calls a stronger "advisor" or review tool that forwards the whole transcript; the
conformance review is the independent check.

## Fallback ladder

| Spent | Detected by | Move to |
|---|---|---|
| DeepSeek via the API provider (`deepseek/*`) | opencode error envelope `provider.quota`, `"status":429`, "usage limit exceeded" | `opencode:opencode-go/deepseek-v4.1-flash` for every impl call until it recovers |
| both DeepSeek providers | the same envelope from `opencode-go/*` | impl alternates `claude:claude-sonnet-5-5` and `codex:gpt-6.1-sol`; LOG records `impl: sonnet|sol` per package so the user can compare |
| codex | "You've hit your usage limit. Visit … or try again at/in …" | review and fix move to the owner model in a fresh context (same review template, LOG says "review: owner model, codex spent"); impl stays on DeepSeek |
| claude (the owner seat) | `is_error` result text "You've hit your … limit · resets …", "Credit balance is too low", "API Error … 429" | stop the run; report the reset time; nothing else can judge |

A fallback is one LOG line: `- <HH:MM> — fallback: <seat> spent (<signature>) → <seat>`.

## Detection: usage versus everything else

Match against the worker's failure output (stderr, the error envelope, the `is_error` result), never
against task output. Lower-case the text first.

| Kind | Signatures | Action |
|---|---|---|
| usage (confirmed) | `you've hit your usage limit`, `you've reached your … limit`, `usage limit`, `quota exceeded`, `insufficient_quota`, `exceeded your current quota`, `credit balance is too low`, `provider.quota`, `resource_exhausted`, `quota reached`, `exhausted your` | switch per the ladder |
| throttle (weak) | a bare `429`, `rate limit`, `too many requests`, `retry-after` without a usage noun | retry 3 times with backoff (30 s, 60 s, 120 s); then treat as usage |
| input too large | `input_too_large`, `input exceeds the maximum length` | not a fallback: shrink the prompt (drop full-file context, then unrelated diffs) and retry once |
| auth | `not logged in`, `not authenticated`, `401`, `please run /login`, `invalid api key`, `oauth token has expired` | halt the package; report the tool's login command |
| missing model | `unknown model`, `model not found`, `invalid model` | halt the package; report the tool's model listing command |
| spawn | `unknown option`, `unknown flag`, `unrecognized argument`, `requires permissions`, `blocked by permissions` | halt the package; the recipe does not match the installed version |

Exit codes alone decide nothing: codex exits 1 on a usage limit and on an ordinary failure; opencode
exits 0 beside a `{"type":"error"…}` line; claude `-p` exits 0 with `is_error: true` in the result.

Before a fallback starts a new attempt: confirm the previous process exited (`ps`), inspect the
partial edits in the owned files (`git status --short -- <owned>`), decide continue (keep the edits,
brief says "finish this") or clean (restore the owned files from the package snapshot), and record
the decision in LOG. A fallback never resets the package's attempt budget.
