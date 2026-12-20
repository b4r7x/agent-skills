# Executors: command shapes per tool

Verified against the installed binaries on 2026-10-05: `opencode v2.0.22`, `codex-cli 0.160.0`,
`claude 2.1.289`. Re-check `<tool> --help` when a flag is refused (`unknown option` is a spawn
signature, never a reason to improvise). `$B` is the brief or prompt file, `$M` the model, `$E` the
effort, `$OUT` an output file. Run every command with the project root as cwd.

## Modes

| Mode | Who | Can write | Used for |
|---|---|---|---|
| workspace-write | impl, hard, fix seats | the working tree only | implementation and fix rounds |
| read-only | review seat | nothing | conformance review and confirmation |

A worker in either mode never stages, commits, stashes, resets or builds. The brief states it; the
owner checks `git status --short` for staged entries after every call.

## opencode

- effort rides in the model id: `provider/model#variant` (no `--variant` flag in 2.0.22).
- `--auto` approves tool calls that are not explicitly denied; without it a headless run stalls.
- `--title` names the session so the user can find it in `opencode` later.
- prompt as the positional argument; refuse to spawn when the brief's first character is `-`.
- exit 0 is not success by itself: a `{"type":"error"…}` line in the output is a failure.

```sh
# implementer / fixer (workspace-write)
opencode run -m $M --auto --title <pkg> "$(cat $B)"            # cap 15 min
# reviewer (read-only): use the plan agent
opencode run -m $M --agent plan --title <pkg>-review "$(cat $B)"
```

## codex

- `--sandbox read-only|workspace-write` selects the mode; `-c model_reasoning_effort=$E` carries the
  effort (`minimal|low|medium|high|xhigh`).
- `--skip-git-repo-check` lets it run in a scratch directory or a worktree.
- `-o $OUT` writes the last agent message to a file: the review verdict lands on disk without parsing.
- `-` as the prompt reads stdin (no argv cap); the positional string works for prompts under 120 KB.
- the sandbox cannot run tests that create git repositories or touch `.git`; a test claim from such a
  run is unverified and the owner reruns it.

```sh
# implementer / fixer (workspace-write)
codex exec -m $M -c model_reasoning_effort=$E --sandbox workspace-write --skip-git-repo-check "$(cat $B)"     # cap 30 min
# reviewer (read-only, verdict to a file)
codex exec -m $M -c model_reasoning_effort=$E --sandbox read-only --skip-git-repo-check -o $OUT "$(cat $B)"   # cap 30 min
# stdin form for a long prompt
codex exec -m $M -c model_reasoning_effort=$E --sandbox read-only --skip-git-repo-check -o $OUT - < $B
```

## claude

- `-p` prints and exits; the prompt comes on stdin; `--effort low|medium|high|xhigh|max`.
- `--permission-mode acceptEdits` lets it edit files without a prompt; `--permission-mode plan` is the
  read-only mode for a review; `--disallowedTools AskUserQuestion` keeps a headless review from waiting
  on a question nobody answers.
- `--output-format json` gives one result object; its `is_error` and `result` fields carry the
  outcome and the final text.

```sh
# implementer / fixer (workspace-write)
claude -p --model $M --effort $E --permission-mode acceptEdits --output-format json < $B > $OUT       # cap 20 min
# reviewer (read-only)
claude -p --model $M --effort $E --permission-mode plan --disallowedTools AskUserQuestion --output-format json < $B > $OUT
```

## Caps and background runs

| Seat call | Wall-clock cap |
|---|---|
| opencode implementer | 15 min |
| claude implementer or reviewer | 20 min |
| codex implementer, fixer or reviewer | 30 min |

Two consecutive timeouts on one package = the attempt budget is spent for that seat. When the host's
shell tool caps a foreground timeout below the call's cap, run the call in the background with
`> $LOG 2>&1` and wait with a timed loop that checks the process and the log tail; never wait on the
agent's own idle state. Stock macOS has no coreutils `timeout`; the loop enforces the deadline.

## What every brief carries

Behaviour in one paragraph, the owned files, the failing tests by name and the command that runs them,
the project rules copied from the repository instructions (import style, forbidden constructs,
naming), "edit only these files; a needed change elsewhere goes under `open` with the file and the
package that owns it", "never git add / stage / commit / stash / checkout -- / reset / build",
and "your final text is a report: files changed, tests run with their result, open items".
