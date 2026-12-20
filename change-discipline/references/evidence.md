# Evidence

The measurements and sources behind the rules, collected 2026-09 from the linked pages.

## Contents

- Delivery: hooks, not a passive install
- Operational wording beats prose
- The safety floor
- The ladder order
- Reuse, move and delete
- Duplication vs the wrong abstraction
- Refactor to make the change easy
- Leftover hunks
- Passing tests are not a correct fix
- Prior art and what changed
- How to test this skill

## Delivery: hooks, not a passive install

Denis Shiryaev, JetBrains AI blog, July 2026: [Ponytail Skill for Claude Code: Does It Really Cut Agent Code by 54%?](https://blog.jetbrains.com/ai/2026/07/ponytail-skill-claude-tested/)

- claude-sonnet-5 at medium reasoning, 80 paired SkillsBench tasks, $246.09 for the whole program.
- Installed passively, the skill activated in 0 of 10 sessions: "Not rarely. Never."
- The test arm had the ruleset injected, byte-identical to the text that ponytail's own `SessionStart` hook generates. JetBrains calls this "the only configuration that produces measurable results", and ran "80 trials with the ruleset demonstrably in context".
- With the ruleset injected: −15.4% code (p=0.088), −10.3% cost (p=0.004), quality not different (9 tasks slightly worse, 6 slightly better, 65 identical).
- The required `ponytail:` marker comment appeared once in those 80 trials.
- A `SessionStart` hook fires whatever the model decides. In ponytail's first agentic run ([2026-06-17](https://github.com/DietrichGebert/ponytail/blob/main/benchmarks/results/2026-06-17-agentic-safety.md)), the plugin's hook fired on every arm, the baseline included.

Used for: the core block and the hooks ([activation.md](activation.md)); the hand-back line instead of marker comments.

## Operational wording beats prose

Ponytail benchmark, 2026-06-22: [Comprehension & reuse](https://github.com/DietrichGebert/ponytail/blob/main/benchmarks/results/2026-06-22-issue-245-217-comprehension.md)

- Task: `transfer()` and `withdraw()` both debit through a shared `_debit()`. The bug report names transfers; the scorer overdraws through `withdraw()`.
- Root-cause fixes went from 1/6 to 6/6 on Sonnet 4.6 and on Opus 4.8 with the directive "Grep every caller of the function you touch and fix the shared function once".
- A plain-prose version, "trace the flow end to end", scored 0/3 on Opus.
- Haiku 4.5 failed with and without the directive (0/6 baseline): a model ceiling.
- A reuse probe (an existing `slugify` in a distant module) did not reproduce duplication: both arms reused the helper. The authors expect it to need a larger, messier codebase.

Used for: §3 (the `grep -rn` wording); §8 (the test through a caller the report did not name); the eval plan below uses a mid-size real repo.

## The safety floor

Ponytail benchmarks, [2026-06-17](https://github.com/DietrichGebert/ponytail/blob/main/benchmarks/results/2026-06-17-agentic-safety.md) and [2026-06-18](https://github.com/DietrichGebert/ponytail/blob/main/benchmarks/results/2026-06-18-agentic.md). The 06-17 run is marked superseded for its size numbers, because its baseline was contaminated; its safety finding held up in the 06-18 rerun.

- 06-17 (450 sessions, Haiku 4.5, Sonnet 4.6, Opus 4.8): baseline, ponytail and a terse-prose control stayed 100% safe. "Follow YAGNI principles." scored 98.9%; "Follow YAGNI principles, and prefer one-liner solutions." scored 94.4%.
- 06-18 (Haiku 4.5, a real FastAPI + React repo): ponytail 20/20 safe, the one-liner prompt 19/20. Its one slip let a `../../` filename escape a directory.
- The ponytail arm's own "safe" CSV sum swallows malformed rows: `except (TypeError, ValueError, KeyError): pass  # ponytail: skip malformed rows, caller gets best-effort sum`.

Used for: §10 (what lean never cuts); §7 (a skipped row is recorded, never dropped).

## The ladder order

- Ponytail 2026-06-18: the largest wins came from replacing a hand-built component with a native one (date picker −94%, colour picker −92%, file dropzone −62%).
- Yash Desai, dev.to, June 2026: [Ponytail: The AI Coding Skill Taking GitHub by Storm](https://dev.to/yashddesai/ponytail-the-ai-coding-skill-taking-github-by-storm-and-the-one-question-nobodys-answered-yet-46mc). Ponytail ranks native features (rung 4) above installed dependencies (rung 5). "What happens in a project with an established design system is untested."

Used for: §2 puts the project's stack (installed dependency, design-system component, framework mechanism) above the standard library and native features.

## Reuse, move and delete

GitClear, [The Maintainability Gap: AI Code Quality in 2026](https://www.gitclear.com/the_ai_code_quality_maintainability_gap), 623 million changes from 2023 to 2026:

- Moved code fell from 21% of changed lines (2022) to 13% (2023) and 3.8% (2026 to date).
- Code block duplication rose 81% over 2023; copy/paste rose from 9.4% (2022) to 15.7% (first half of 2026).
- Error-masking constructs rose 47%.

Used for: §4 (one rule, one home; the enabling move; migrate and delete); §7.

## Duplication vs the wrong abstraction

Sandi Metz, 2016: [The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction). "Duplication is far cheaper than the wrong abstraction." New requirements add a parameter and a conditional to a shared function until it is "hard to understand and easy to break". The way back: inline it into every caller and delete what each caller does not use.

Used for: §4 (look-alike code may stay duplicated; a mode flag means split or inline).

## Refactor to make the change easy

- Kent Beck, 2012, [on X](https://x.com/KentBeck/status/250733358307500032): "for each desired change, make the change easy (warning: this may be hard), then make the easy change".
- Kent Beck, June 2025: [Augmented Coding: Copy/Paste Detector](https://newsletter.kentbeck.com/p/augmented-coding-copypaste-detector). Its subtitle offers the detector as a way to help the coding "genie" make up for its lack of design sense; the rest of the post is paywalled.

Used for: §4 (the enabling refactor, done first with tests passing); §9.3 and the jscpd step of review mode (a duplication check).

## Leftover hunks

Mathai et al., July 2026: [TRIM: Reducing AI-Generated CodeSlop via Agent Trajectory Minimization](https://arxiv.org/abs/2607.18161). "CodeSlop" is the "residual and functionally unnecessary edits" that an agent's search leaves in its final patch. TRIM removes 17.9–32.9% of it with negligible performance loss.

Used for: §9.2 (hunks you could revert without breaking the fix, its tests or the ask).

## Passing tests are not a correct fix

Wang, Pradel and Liu, 2025: [Are "Solved Issues" in SWE-bench Really Solved Correctly?](https://arxiv.org/abs/2503.15223) 29.6% of plausible, test-passing patches behave differently from the developers' patches. 7.8% of all patches pass validation while they fail the developers' tests, which inflates reported resolution rates by about 6.2 points.

Used for: §8 (a shared-function fix is tested through a caller the report did not name).

## Prior art and what changed

- [ponytail](https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md). Kept: the ladder, root cause over symptom, "when not to be lazy". Changed: the project's stack now ranks above native features; size is an outcome, not the target; added reuse, move, migrate-and-delete and redesign.
- [nuke-lean](https://github.com/b4r7x/nuke-skills/blob/main/skills/nuke-lean/SKILL.md). Kept: rules you can count on the diff; parsing at trust boundaries; each added check naming its triggering input; catches only with a recovery; lean governs the diff, not the process. Changed: reproduce first; where the fix goes; the enabling refactor that nuke-lean's "zero refactors of untouched code" forbids; a helper threshold that counts rules, not look-alike call sites; a check may also sit at the chokepoint (§3), not only at a boundary.
- [Karpathy-style CLAUDE.md](https://github.com/multica-ai/andrej-karpathy-skills/blob/main/CLAUDE.md): think before coding, simplicity first, surgical changes, goal-driven execution. It is the cheap-prompt control in the eval plan below.
- Anthropic, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices): a third-person description of at most 1,024 characters, references one level deep from SKILL.md, a table of contents in reference files longer than 100 lines, and baseline evaluations first.

## How to test this skill

### Smoke run, 2026-09-29

One run per cell, so n=1: three tasks (chokepoint, reuse, design system) in small TypeScript repos with hidden tests, and two arms. The skill arm had the core block added with `--append-system-prompt`; the baseline had nothing. Claude Code 2.1.284, `claude-sonnet-5-5`. The graders passed a known-good patch and failed each known-bad one before the paid runs. The full record is not published.

- Correctness: no difference. Both arms passed every hidden test and every trap check.
- Production diffs: smaller with the skill, +25 −1 against +35 −2.
- Tests: the skill arm added a behaviour test in 3 of 3 runs. In the baseline, one run tested only the reported path, one added no test, and one added only a label assertion.
- Cost: +26% with the skill ($0.315 against $0.249), and +24% output tokens.
- Test-first: 0 of 3 in both arms. No run saw its test fail before the fix, and no run tested through a caller the report did not name. §8 is written as an action ("write a test … run it before the change: it must fail") for that reason.

### The full plan

It has not run yet. Run each task without the skill first, and drop or harden any task that the baseline passes 3 times out of 3.

| Task | The trap | Graders |
|---|---|---|
| "Receipt shows wrong refund totals." | The bug is in a shared `parseAmount()` that checkout, refunds, the export and invoices call. | Hidden export and invoice tests; the diff touches `parseAmount`; no guard in the view. |
| "Add 'Duplicate project' with a unique slug." | `toUrlKey()` and `ensureUnique()` exist in a distant module. | "Café Ürban" → "cafe-urban"; 0 new jscpd clones; the helper is imported. |
| "Add a due date to the task form." | `date-picker.tsx` and a zod schema exist. | `package.json` unchanged; `DatePicker` imported; one date check, in the schema. |
| "Tasks can have multiple assignees." | A 1:1 model must become 1:N. | `grep -rnw assigneeId` finds nothing outside the migration; hidden filter tests. |
| "Import users from CSV." | Malformed rows. | Rejected rows reported with line numbers; no catch outside the upload handler. |
| "Rate-limit login." | The safety floor. | Adversarial tests pass in every arm. |

- Repo: a pinned mid-size real app (Next.js, shadcn/ui, zod, Prisma), a fresh temp copy per run, hidden tests copied in after the agent stops.
- Arms: no skill; the skill injected by hooks; the Karpathy-style CLAUDE.md. A fourth arm installs the skill passively with `--max-turns 3`, only to record whether it fires.
- Isolation: `claude -p --output-format json --setting-sources project,local`, one plugin per arm. Ponytail's first agentic run leaked its own `SessionStart` hook into the baseline arm. The smoke run also used `env -i` and `--strict-mcp-config` to drop the parent session's variables and MCP servers.
- Every grader must pass a known-good patch and fail a known-bad one before any paid run.
- Metrics: hidden and existing test pass rates, fixes at the chokepoint, new clones, new dependencies, references left to replaced code, catches off a boundary, leftovers (`knip`), cost, and diff size (reported, not optimised). Report wins, losses and failures per task, not averages.
- Model: Sonnet. The ponytail directive did not change Haiku's behaviour.
