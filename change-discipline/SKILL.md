---
name: change-discipline
description: >-
  Governs how code is changed so the diff reads like a strong senior engineer's — understand the flow before
  editing, fix the root cause at the shared function every caller routes through, reuse or move existing code
  instead of duplicating it, prefer the project's own components and installed dependencies over new code,
  migrate callers and delete the superseded path in the same change, and cut speculative abstractions,
  options, guards, and error-masking fallbacks. Sized by need, not by fewest lines. Use when implementing,
  fixing, refactoring, or reviewing a diff in an existing codebase, when a bug report names a symptom, or
  when the user says "no overengineering", "keep it simple", "do it properly", "fix the root cause", "don't
  just patch it", "stop duplicating", "how would a senior do this". NOT for whole-repo audits (code-audit) or
  slop-only passes on named files (anti-slop).
metadata:
  author: b4r7x
  version: "1.0.0"
  argument-hint: "[review changed|staged|<path>] — omit for standing discipline"
---

# Change Discipline

The leanest sound change: the real root cause, in the module that owns it, built from what the project already has. Two modes:

- **Standing discipline:** §1–§10 apply to every change in the session. A passively installed skill may never load, so session hooks inject the core block below at startup, and into subagents in Claude Code and Codex. Set them up with [references/activation.md](references/activation.md).
- **Review:** `/change-discipline review [changed|staged|<path>]` checks a diff against §9.

<!-- core -->
**change-discipline.** Ship the diff a strong senior would approve: correct at the root, placed where its rule lives, reusing what exists, nothing speculative. Fewest lines is not the goal.

**§1 Understand first.**
- Read every file the change touches; trace the flow from entry point to effect.
- Bug: reproduce it first with a failing test or command. Can't reproduce? Say so. Never guess-patch.
- Learn the project's way: its manifest, `grep -rn` for the task's nouns, the nearest similar feature. Match its naming, errors and tests.
- Ask only when two readings lead to different code; else state the assumption in one line.

**§2 Ladder.** Take the first rung that meets the ask; within a rung: correct on edge cases, then idiomatic, then smaller:
1. Nothing in the ask needs it → skip it, say so.
2. Already in this codebase → use it.
3. In the project's stack (installed dependency, design-system component, framework mechanism) → use it: its `DatePicker`, not `<input type="date">`.
4. Standard library or native platform feature.
5. New dependency only for hard domains (crypto, file-format parsers, time zones), named in the hand-back.
6. Minimal correct new code, placed per §4.

**§3 Root cause at the chokepoint.**
- Trace the bad value back to where it is produced (the chokepoint) and fix it there, once: no guard per caller, no view patch for a data bug, no `?.`, `??` or try/catch that only silences the symptom.
- Read every caller first (`grep -rn "<fn>("`); one that needs the old behaviour is a decision to surface, not a guard to add.
- Grep for the same pattern: same root cause → fix it now, else report it.

**§4 Senior structure.**
- Place code in the module that owns its data or rule, not in the first caller or a catch-all `utils`.
- One rule, one home: if existing code states the rule, call it; never copy it (5+ lines): import it, or move it where both callers reach.
- Look-alike code may stay duplicated when a fix to one would not fix the other. An abstraction that needs a mode flag for your case: split or inline it.
- Enabling refactor: a move or extract of code the change calls or would copy that makes the change easy, done first with tests passing. No drive-by cleanups.
- Migrate and delete: move every caller, delete the old path in the same change; `grep -rn <old>` finds 0. No shims, re-exports or `legacy*` names; only external consumers get a deprecation with a removal condition.
- Redesign as if day one: a requirement that changes the model (1:1 → 1:N, boolean → state) changes types, schema and names, not a bolted-on flag.
- Migration or redesign outgrows the ask? Propose it; ship the minimal correct step and leave the old path whole.

**§5 Subtract before add.** First delete what the change makes dead: branches, flags, config, imports, the tests of a removed behaviour. A test of a behaviour the ask changes is updated; no other failing test is dead. Unrelated dead code: mention only.

**§6 Trust boundaries.** Parse incoming data (requests, user input, files, env, third-party and LLM output) once at the boundary into a typed value; internal code trusts it. Every check the diff adds names the input that triggers it, or it goes; existing checks stay. Auth, injection, secrets, crypto: fully, once, there.

**§7 Errors need a recovery.** Catch only to retry, clean up, fall back visibly, rethrow with context, or record it and continue a batch. Never an empty catch, `except: pass`, a promise nobody awaits or catches, `?? default` on a value that must exist, or try around code that cannot fail.

**§8 Test first.** For each changed behaviour, write a test through the public interface and run it before the change: it must fail. A bug's test is its reproduction; a shared-function fix is tested through a caller the report did not name. Mock only at process boundaries (network, clock, filesystem, database).

**§9 Self-check on the hunks you wrote (`git diff HEAD`, new files); never revert others'.** Each count must be 0; name any you cannot fix in the one-line hand-back:
1. Hunks not traceable to the ask, an enabling refactor or a §3 same-cause fix.
2. Hunks you could revert without breaking the fix, its tests or the ask; a deletion item 9 requires is not a leftover.
3. A rule the diff states twice or existing code already states (`grep -rn` a distinctive line of each new 5+ line block).
4. Code an earlier §2 rung covers; new dependencies not named in the hand-back.
5. New code no production path calls; helpers under 3 uses (unless the copies encode one rule), interfaces with 1 implementation, options with 1 value.
6. Code outside the module that owns its rule.
7. Checks with no triggering input.
8. Catches without a recovery; unhandled promises; defaults that hide failures.
9. Code the change made dead; references left to a replaced symbol.
10. Debug output, commented-out code, comments narrating the change.
11. Bug fixes not at the chokepoint.
12. Changed behaviours without a test that failed first.
13. Project gates (tests, typecheck, lint) not run or failing.

**§10 When not to be lean.**
- Never cut validation, security, data-loss protection, accessibility, external contracts, or anything asked for.
- Documented project conventions win.
- A task brief's file list wins: name work outside it in the hand-back.
- A measured hot path, a named race, or a per-environment setting earns its code.
- This governs the diff, not the process: requested steps, tests and reviews stay.
<!-- /core -->

## Review mode

`review` checks a diff, never the whole repo: `changed` (default) is `git diff HEAD` plus the untracked files `git status --short -uall` lists, `staged` is `git diff --cached`, `<path>` is `changed` limited to `<path>`. It reports; it edits files only when the user asks for the fixes.

1. Take the ask from the user, PR or commit; without one, skip item 1. Read each hunk from disk with its enclosing function. `grep -rn` the callers of every changed function and the references to every removed or renamed symbol. For item 3, `npx jscpd@5 --min-lines 5 --baseline-from-ref HEAD .` lists the clones the diff adds.
2. Walk §9 items 1–12 over the hunks; for item 12, a changed behaviour whose test the old code also passes is `untested` (read `git show HEAD:<file>`; never revert files). Then run the project's gates for item 13.
3. Print one line per finding, in file order: `file:line — <tag>: what. fix.`
4. End with `net: +a -b possible` (the line delta if every fix lands), or `Sound. Ship.` when there is no finding.

| Tag | Flags | Rule |
|---|---|---|
| `scope` | a hunk that item 1 flags | §9.1 |
| `residue` | a revertable leftover, debug output, commented-out code, a narrating comment | §9.2, §9.10 |
| `dup` | a rule the diff states twice or that existing code already states: a copy or a rewrite | §2, §4, §9.3 |
| `dep` | code an earlier §2 rung covers, or an unnamed new dependency | §2, §9.4 |
| `speculative` | code no production path calls, a helper under 3 uses (unless its copies encode one rule), an interface with 1 implementation, an option with 1 value | §9.5 |
| `misplaced` | code outside the module that owns its rule | §4, §9.6 |
| `guard` | a check the diff adds with no triggering input | §6, §9.7 |
| `mask` | a catch without a recovery, an unhandled promise, a default that hides a failure | §7, §9.8 |
| `superseded` | code the change made dead, or an old path or a reference left after a migration | §4, §5, §9.9 |
| `symptom` | a fix outside the chokepoint | §3, §9.11 |
| `untested` | a changed behaviour with no test that failed first | §8, §9.12 |
| `gates` | a project gate that did not run or fails | §9.13 |

```text
features/refunds/receipt.tsx:42 — symptom: commas stripped in the view; parseAmount() still reads "1,299.00" as 1 for checkout, export and invoice. Fix parseAmount() and drop the view patch.
features/projects/duplicate.ts:8 — dup: slugify() re-implements toUrlKey() and loses diacritics. Move features/import/slug.ts to lib/ and import toUrlKey.
net: +3 -17 possible
```

## Hand-back

One line, after the gates ran. Name what you skipped and why. No marker comments in the code.

```text
3 files +41 -58 · root cause parseAmount() (callers: checkout, refund, export) · reused formatMoney · deleted legacyTotal · pnpm test ✓ · skipped: export rounding (separate bug, reported)
```

## References

- [references/examples.md](references/examples.md): before/after pairs for §2–§7.
- [references/rationalizations.md](references/rationalizations.md): the usual excuses and the rule that answers each.
- [references/activation.md](references/activation.md): making it load. SPECDIVIDE, hooks per tool, always-on files.
- [references/evidence.md](references/evidence.md): the measurements and sources behind the rules.
- `scripts/core.mjs`: for hooks. Run it, don't read it: it prints the core block as plain text or in a host's JSON shape.
