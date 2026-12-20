# Git recipes

Every command here runs without an editor and without an interactive prompt, so an agent can run it as well as a person. Each was run by hand on git 2.39.5 ([sources.md › Checked by hand](sources.md#checked-by-hand)). `<base>` is the commit the branch starts from, `<branch>` its name, `<gates>` the project's test, typecheck and lint commands, and `<dir>` the directory the gates run from, relative to the repository's root (`.` unless the repository holds more than one project). Run each recipe from the repository's root.

## Contents

1. Proof: a fix's test or a pin, run on the parent (SKILL.md §3)
2. Fold and reorder: when the commits hold the right changes (split, step 4)
3. Re-cut: when the cut itself is wrong (split, step 4)
4. Gates per commit: every commit of a range, with the app start and two controls for code from another tree (check, step 2)

## Proof

Before committing a fix or a pin, run the new test file against the code as it is without the change:

```bash
P=$(mktemp -d) && git worktree add --detach "$P" HEAD     # HEAD is still the parent of the commit you are making
cp <dir>/tests/test_export.py "$P/<dir>/tests/"            # only the new or changed test file
(cd "$P/<dir>" && <test command> tests/test_export.py)     # fix: fails on its assertion. pin: passes.
# pin only: break the guarded code inside "$P" (the named mutant) and run it again: it must fail.
git worktree remove --force "$P"
```

- A failure on an import or a missing name proves nothing: a test of a brand-new function fails there on its import. Drive the behaviour through an interface the parent already has.
- A pin made of existing tests: copy nothing. Plant the mutant in `"$P"` and run those tests there: they must fail. The notes name the tests and the mutant.
- Python reuses a compiled module while the source keeps its size and its modification second, so a same-size mutant planted right after a run goes unseen and the pin seems to miss it. Run the proof with `PYTHONDONTWRITEBYTECODE=1`.
- The worktree may load code from another tree, such as the main checkout that already holds the change, and then the run says nothing about the parent. Run the tests through `leaks.py` ([Gates per commit](#gates-per-commit)): `<test command>` becomes `python - "$P" tests/test_export.py < <path of leaks.py>`, and no `outside:` line may name the project's own code.
- Write each result as one line in the task's notes or the PR description, for example `test_refund_total: red on the parent (expected -12.50, got 12.50)`. The commit message may say it in one sentence (SKILL.md §10).

## Fold and reorder

When the commits already hold the right changes and only need joining or a new order:

- **A scripted todo.** Write the todo to a file: `pick <sha>` lines in the new order, and `fixup -C <sha>` to fold a commit into the one above it while keeping its own message. Then:

  ```bash
  GIT_SEQUENCE_EDITOR="cp <todo-file>" git rebase -i <base>
  ```

- **Fold `fixup!` commits** made with `git commit --fixup=<sha>`:

  ```bash
  GIT_SEQUENCE_EDITOR=: git rebase -i --autosquash <base>
  ```

- **Join the last few commits:** `git reset --soft <sha>`, then commit again.
- **A conflict:** if the rebase stops on one, `git rebase --abort` restores the branch. Re-cut instead.

## Re-cut

When the cut itself is wrong, start from the end state:

```bash
git reset <base>     # every change stays in the working tree, nothing is staged
```

Then, for each entry of the target list, in order:

1. Stage whole files: `git add <paths>`.
2. Stage part of a file: cut its hunks out of `git diff -U0 <file>` into a patch file, then `git apply --cached --unidiff-zero <patch>`. `-U0` keeps nearby edits in separate hunks.
3. A file that two entries share and that will not cut into hunks (a new file, one long hunk): write it as it must be at this commit and `git add` it. Later, restore its final form with `git checkout backup/<branch> -- <path>`.
4. Test the staged state alone, then commit:

   ```bash
   git stash push --keep-index --include-untracked   # the working tree now matches the index
   (cd <dir> && <gates>)
   git commit -F <message-file>
   git stash pop
   ```

At the end, `git diff --exit-code backup/<branch> HEAD` must print nothing: the end tree is the same as before the re-cut.

## Gates per commit

In a detached worktree, so the user's working tree and the branch stay as they are. Fill in, for the project:

- `<other gates>`: the gates other than the tests (lint, typecheck, build), as the project runs them from `<dir>`.
- `<pytest args>`: the arguments of the project's test run. The tests run through `leaks.py` (below), which hands them to pytest.
- `<start>`: a command that starts the app from the worktree's code: the interpreter on the package's entry point (`python -m <package>`, `node <entry file>`), never an installed script, which may load another tree's code. A GUI runs in its toolkit's headless mode, usually set by an environment variable (Qt: `env QT_QPA_PLATFORM=offscreen python -m <package>`). A library with no app has no `<start>`: drop the three lines that start and stop it.
- `python`: the interpreter the gates use.

Set the worktree up the way the gates need (install the dependencies there), or skip the gates and say so.

**Code from another tree.** The worktree shares the user's environment, and that environment may load the project from the main checkout: an editable install, a path entry, a linked package. Breaking a file in `"$P"` does not catch all of it: a module that a commit does not have yet can still load from the main checkout (in Python, a directory with no `__init__.py` is one package across every path entry). So, two controls:

1. **Before the loop,** break one source file in `"$P"` and run the gates in `"$P/<dir>"`. They must fail; if they stay green, they do not run the worktree's code at all. The loop's `checkout -f` discards the break.
2. **On every commit,** `leaks.py` runs the tests, then prints an `outside:` line for each module loaded from neither the worktree nor the environment's own directories, and the loop marks that commit `UNSURE`. A line that names the project's own code is a leak: the commit has neither green nor RED until the environment is fixed. When every line names a dependency installed from its own checkout, the green or RED after `UNSURE:` stands. For another stack, print where the tests' imports resolve, and read the paths the same way.

`leaks.py` sees only the modules of its own process. Tests in worker processes (pytest-xdist, even when the project's config turns it on) print nothing, so add `-n 0` to `<pytest args>`. A copy of the project installed into the environment, not editable, sits in the environment's directories and is skipped too: uninstall it, or use a fresh environment.

On a leak, give the worktree an environment of its own (a new virtual environment with the project installed from `"$P"`), run the loop with its interpreter, and do both controls again.

`leaks.py`, saved outside the worktree and run from `"$P/<dir>"` as `python - "$P" <pytest args> < leaks.py`. Fed on standard input, it has the current directory on the import path, as `python -m pytest` does:

```python
import os, sys, pytest
skip = tuple(os.path.realpath(p) + os.sep for p in (sys.argv[1], sys.prefix, sys.base_prefix))
code = pytest.main(sys.argv[2:])
for name, module in sorted(sys.modules.items()):
    path = getattr(module, "__file__", None)
    if path and not os.path.realpath(path).startswith(skip):
        print("outside:", name, os.path.realpath(path))
sys.exit(code)
```

The loop:

```bash
P=$(mktemp -d) L=$(mktemp -d) && git worktree add --detach "$P" <tip>
# save leaks.py as "$L/leaks.py"
# control 1: break one source file in "$P", run the gates in "$P/<dir>", see them fail
for c in $(git rev-list --reverse <base>..<tip>); do
  git -C "$P" checkout -q -f "$c"
  ( cd "$P/<dir>" || exit
    { <other gates> && python - "$P" <pytest args> < "$L/leaks.py"; } > "$L/$c.log" 2>&1; r=$?
    <start> > "$L/$c.app" 2>&1 & a=$!
    sleep 10   # the time limit: an app still running then, or one that exited 0, has started
    if kill -0 $a 2>/dev/null; then kill $a; wait $a 2>/dev/null; elif ! wait $a; then r=1; fi
    [ $r = 0 ] && v=green || v="RED, see $L/$c.log and $L/$c.app"
    grep -q '^outside:' "$L/$c.log" && v="UNSURE: $v; modules from outside:"
    echo "$c $v"
    grep '^outside:' "$L/$c.log" )
done
git worktree remove --force "$P"
```

Count a commit green only from a line that says `green` right after its hash. `sleep` and `kill` stand in for `timeout`, which macOS does not ship. The branch's hash does not change: the loop only checks out inside `"$P"`.
