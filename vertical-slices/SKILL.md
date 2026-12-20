---
name: vertical-slices
description: >-
  Plans work as vertical slices, each step exactly one commit that goes through every layer it needs (the
  code, its wiring into the app, a test that drives it the way a person uses it, the docs that name it) and
  leaves the app building and green. The same rule splits a messy working tree or branch into commits and
  checks a branch's commits. Use when planning a task into steps, committing work or reviewing a branch, or
  when the user says "plan this in slices", "vertical slices", "zaplanuj kroki", "plan the commits", "split
  into commits", "rozbij na commity", "commit this properly", "are my commits right". NOT for writing the
  commit message (human-commit) or PR descriptions, turning a vague idea into a plan (deep-plan), or what
  the diff itself should contain (change-discipline).
metadata:
  author: b4r7x
  version: "1.0.0"
  argument-hint: "[plan <brief> | split [<base>] | check [<range>]]"
---

# Vertical Slices

Plan the work as steps, where each step is one vertical slice and exactly one commit. A slice goes through every layer one behaviour needs, and nothing else. After it the app builds, starts and passes its gates, and a person can see the new thing, or the same thing done by better code. A step is not a layer, not a file, and not half of a change.

One rule, three uses:

- **plan:** before coding, turn a brief into a list of slices.
- **split:** cut a messy working tree or branch into such commits.
- **check:** report which commits of a range break the rules. Read-only.

The range is the branch's own commits, `<base>..HEAD`, unless the user names others.

## Rules

**§1 A step is a vertical slice.** It holds what one behaviour needs:

- the code;
- the wiring that makes it reachable: a production caller, a route, a button, a flag;
- a test that drives it the way a person uses it (the UI, the CLI, the public API), plus fast tests for its branchy logic;
- the docs and help text that name it.

Write a check line for every step: "after this step a person does X and sees Y". If you cannot, the step is a layer, not a slice ([example](references/examples.md#1-a-layered-series-re-planned-as-slices)). A step with no new behaviour (a refactor, a move, a clean-up) writes "nothing new: X looks and works the same" and names the tests that show it.

Make the first slice the thinnest path through every layer, and let later slices widen it. Cut a big slice thinner (fewer cases, one control), never into layers.

**§2 New code goes live in the commit that adds it.** No commit adds a module, a function or an API that the entry point (the app's start, the CLI, a library's public API) cannot reach at that commit; a caller that is itself unreachable does not count. No later commit only says "wire X in": bisect would blame the wiring for bugs that live in the earlier ones. A preparatory commit is fine when existing code calls what it adds, such as an extracted function the old caller now uses.

**§3 The test goes in the commit of the code it checks.**

- **Feature:** its tests ship with it.
- **Bug fix:** its regression test ships with it.
- **Refactor or shrink:** each part that could change behaviour has a pin, shipped with it. A pin is a new test that holds the current behaviour, or existing tests that the notes name with their run on the mutant. The commit edits no existing test, so the old assertions stand.
- **Test infrastructure** (a fixture, a helper): goes with the first slice that uses it.
- **Test-only commit:** allowed only when no commit of the range changes the code the test checks, as when a review asks for a stronger test of code the range leaves alone. Otherwise the test goes into the commit that changes that code, before the test or after it.
- **Never red:** no commit carries a failing test, not even an "expected failure" placeholder. Bisect reads red as the regression.

The proof is a run on the parent's code, not a commit ([recipe](references/git-recipes.md#proof)): a fix's test fails there on its assertion; a pin passes there, and fails once you plant the named mutant (a deliberate break of the guarded code). A failure on an import proves nothing: drive the behaviour through an interface the parent already has. Record the results as §10 says.

**§4 Keep structure apart from behaviour.** A move, a rename, an extraction or a refactor is its own commit, one unit per commit, and changes no behaviour: the same tests pass before and after (only their imports may change). A move does not edit what it moves; the edit is the next commit. Structure that makes a behaviour change easy comes first. A local rename inside code the commit already changes may stay.

**§5 Clean-ups: one commit per module, not one per line.** Behaviour-neutral clean-ups of one module (dead branches, unused parameters, narrating comments) go into one commit, with its pins (§3). Three things leave it for commits of their own: a behaviour change, even at an edge (a new exception on an input nobody sends counts); the removal of an API; anything in another module.

**§6 Mechanical changes get their own commit.** A tree-wide rename, a formatter or import-sorter run, a codemod: each is one commit, however many files it touches, and its message names the command so a reviewer can re-run it. List formatter commits in `.git-blame-ignore-revs`. Generated output a change needs (a lockfile after a bump, a regenerated client) goes with that change.

**§7 Every commit is green.** Each commit builds, passes the project's gates (tests, typecheck, lint), and the app starts from that commit's code. Check every commit, not only the tip (check, step 2).

**§8 Size: reviewable in one sitting.** About 100 changed lines is usually fine, about 1000 usually too many; many files count as more. Too big: cut the slice thinner, or lift a structure commit out first. Too small: it means nothing alone, like a pin without its change.

**§9 One thing per commit.** A subject that needs "and" is probably two commits. [The table](references/examples.md#same-commit-or-separate) lists what must share a commit and what must not. A fix of an earlier commit of the range goes into that commit (`--fixup` while unpushed), unless it brings a behaviour of its own with its own test.

**§10 The message stays human-commit's.** This skill adds no lines to it. The check line and the proof go into the task's notes or the PR description; the message may say in one sentence how the change was checked, or which command made a mechanical change.

**§11 Project rules win.** When a project's documented rule asks for a different cut, such as a pin committed before its change, follow the rule and name the conflict in the hand-back. In check the tag stays, marked `(exception: <where the rule is written>)`.

## plan: before coding

1. List the behaviours the brief adds or changes, as a person would notice them.
2. Order them: structure steps that make the work easy, then the thinnest end-to-end slice, then the slices that widen it.
3. Write one entry per step in the task's notes or the PR description: its title, a `holds:` line (code, wiring, test, docs) and its check line ([example](references/examples.md#1-a-layered-series-re-planned-as-slices)).
4. Build one step at a time: its test first (red, unless it is a pin), then the code and the wiring, the gates and the proof run (§3), then the commit. A slice found on the way becomes a new entry, not part of the current step. A fix to an earlier, unpushed step is a `git commit --fixup=<sha>` (§9), folded in at the end ([recipe](references/git-recipes.md#fold-and-reorder)).

## split: existing work

The same rule, for work that was not built step by step. [git-recipes.md](references/git-recipes.md) gives each step without an editor or an interactive prompt.

1. **Guard.** Rewrite only unpushed commits, or a branch only this user works on; otherwise ask first. Check `git status` for files that must not be committed, commit the rest as `WIP`, and save the state: `git branch backup/<branch>`.
2. **Read the end state, not the path:** `git diff <base>...HEAD` and `git log --stat <base>..HEAD`. The history you want is the final change cut into slices, not the order you wrote it in.
3. **Write the target list** as in plan step 3, adding the files and hunks each entry takes. A fix of an earlier commit joins that commit's entry (§9).
4. **Build it** the lightest way. To fold and reorder: a scripted rebase, or `git reset --soft`. To re-cut: `git reset <base>`, then per entry stage its files and hunks, test the staged state alone, and commit.
5. **Verify.** `git diff --exit-code backup/<branch> HEAD` prints nothing (the end tree is the same) and every commit is green (check, step 2). Then delete the backup branch.

## check: report on a range

Read-only: it never rewrites a commit and never checks out in the user's working tree.

1. **Range:** `<base>..HEAD` (usually `<main>..HEAD`), or what the user names. Read each commit's `git show --stat` and diff, and any PR description or task notes you can reach. Match notes to commits by subject too, since a rebase changes hashes; a proof run on a pre-rebase parent counts, and the report says so.
2. **Gates per commit** with [the loop](references/git-recipes.md#gates-per-commit): in a detached worktree, from the gates' own directory, with the app started under a time limit, and no green while a module loads from another tree. Install the dependencies there, or say you skipped the gates.
3. **Tag each commit that breaks a rule.** Tags add up: a commit gets every tag that fits.
   - `half` (§1 §2): adds code the entry point cannot reach, or a feature or fix whose test or wiring comes later.
   - `test-only` (§3): changes only tests, and another commit in the range changes the code they check.
   - `wiring-only` (§1 §2): mostly connects code that earlier commits added.
   - `mixed` (§4 §6 §9): does two things that [the table](references/examples.md#same-commit-or-separate) keeps apart, such as a fix and a clean-up.
   - `fixup` (§9): fixes an earlier commit of the range, unless it brings a behaviour of its own with its own test.
   - `red` (§7): fails a gate, or the app does not start.
   - `crumb` (§5 §8): one piece of a module's clean-up, or meaningless alone.
   - `big` (§8): cannot be reviewed in one sitting.
   - `unproven` (§3 §10): a fix or a pin with no proof in the notes, PR description or message, or a refactor or shrink with a part no pin guards; say where you looked.
4. **Print** one line per finding, `<sha> <subject> — <tag>: what. fix: how.`, then the proposed list of slices, or `Commits are right.` when nothing is tagged ([example](references/examples.md#a-check-report)). Each proposed slice is one behaviour within §8 and names what it takes from which commit (a function, a test). History already pushed to a shared branch is only reported, never rewritten: its `fix:` says how to cut such work next time.

## References

[git-recipes.md](references/git-recipes.md) · [examples.md](references/examples.md) · [rationalizations.md](references/rationalizations.md) (excuses, red flags) · [sources.md](references/sources.md)
