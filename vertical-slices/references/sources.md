# Sources

The sources behind the rules, read 2026-12-20. "Read" means the primary text was fetched and read. "Secondary" means only search summaries or a page's opening were available.

## Primary, read

**Linux kernel, [Submitting patches: "Separate your changes"](https://docs.kernel.org/process/submitting-patches.html#separate-your-changes)**

- "Separate each **logical change** into a separate patch."
- "If you make a single change to numerous files, group those changes into a single patch."
- "Each patch should be justifiable on its own merits."
- "Ensure that the kernel builds and runs properly after each patch in the series. Developers using `git bisect` ... can end up splitting your patch series at any point."

Used for: §1, §6 (one tree-wide change is one commit), §7.

The same page, under "Style-check your changes": "when moving code from one file to another -- in this case you should not modify the moved code at all in the same patch which moves it." Used for: §4 (a move does not edit what it moves).

**Linux kernel, [A guide to the kernel development process, 5: Posting patches](https://docs.kernel.org/process/5.Posting.html)**

- "The changes you have made need to be considered in their final form, then split apart in ways which make sense ... not the path you took to get to those changes."
- "Conceptually small and amenable to a one-line description."
- "Do not mix different types of changes in the same patch."
- "One developer once posted a set of edits to a single file as 500 separate patches."
- "Whenever possible, a patch which adds new code should make that code active immediately." This is because otherwise "bisection will finger the last patch as the one which caused the problem".

Used for: §2, §8, split step 2 (read the end state, not the path). The kernel also says an API update and the new driver that uses it go in two patches. §2 keeps that case only when the preparatory commit has a caller of its own (existing code uses it), which matches the kernel's "active immediately".

**Git, [SubmittingPatches](https://git-scm.com/docs/SubmittingPatches)**

- "Make separate commits for logically separate changes."
- "A bugfix patch should include tests ... that demonstrate the breakage when the code change that implements the fix is omitted. Submit tests ... in the same commit as your code change that fixes the bug."
- "Reviewers who want to verify that your test reproduces the bug can temporarily undo the code changes while keeping the test."

Used for: §3 (the regression test goes with its fix; the proof is a run on the parent's code, not a separate commit).

**Git reference pages**

- [git-rebase](https://git-scm.com/docs/git-rebase): "SPLITTING COMMITS" (`edit`, then `git reset HEAD^`, staging and committing again; "use `git stash` to stash away the not-yet-committed changes after each commit, test, and amend"), `--exec`, `--autosquash`.
- [git-commit](https://git-scm.com/docs/git-commit): `--fixup=<commit>`, squashed by `rebase --autosquash`.
- [git-blame](https://git-scm.com/docs/git-blame): `--ignore-revs-file`, and `.git-blame-ignore-revs`.
- [git-bisect](https://git-scm.com/docs/git-bisect): `git bisect run`, which needs every commit to say good or bad by itself.

Used for: [git-recipes.md](git-recipes.md), §6, §7.

**Google engineering practices, [Small CLs](https://google.github.io/eng-practices/review/developer/small-cls.html)**

- "The right size for a CL is one self-contained change."
- "If you add a new API, you should include a usage of the API in the same CL ... This also prevents checking in unused APIs."
- "Keep related test code in the same CL."
- "It's usually best to do refactorings in a separate CL from feature changes or bug fixes ... Small cleanups such as fixing a local variable name can be included."
- "100 lines is usually a reasonable size for a CL, and 1000 lines is usually too large." File count matters too.
- "Don't Break the Build."

Used for: §2, §3, §4, §8.

**Mercurial wiki (archived), [OneChangePerPatch](https://www.mercurial-scm.org/wiki/OneChangePerPatch)**

- Never combine: "code movement, whitespace and formatting changes, style changes, unrelated typo fixes, bug fixes, new features".
- "If your description of your change uses 'and' or includes a bullet list of changes... you've probably got more than one change."
- "If you're doing some large but highly repetitive change (eg "change all uses of repo.foo to repo.bar"), then that's an acceptable single change."
- "Tests should pass before and after every change ... Do not introduce failing or incorrectly-passing tests before a change."

Used for: §6, §7, §9 (the "and" test), §3 (no red placeholder tests).

## Secondary

- **Kent Beck, *Tidy First?*** (2023). The [Substack post](https://tidyfirst.substack.com/p/management-separate-tidying) is paywalled after its opening: "I put my tidyings in with my behavioral changes. Reviewers complain that my PRs are too long." Search summaries of the book say to keep structure and behaviour changes in separate PRs or at least separate commits, with tidying usually first. Used for §4's order (structure first). It is not quoted as Beck's own wording.
- **Vertical vs horizontal slices.** Search summaries only (Industrial Logic, "Vertical and Horizontal Slices"; Tom Dalling, "Work in thin vertical slices"): a vertical slice is one complete piece of functionality through every layer, and horizontal slicing delivers value only at the end. The skill takes its name and its framing (plan the steps as slices) from this idea. Its rules, and §1's "thinnest path first", rest on the primary sources above, mainly the kernel's "active immediately" and Google's "include a usage".

## Where the sources disagree

- **Test-only commits before a refactor.** Google allows them: "*Independent* test modifications can go into separate CLs first ... submitting test CLs *before* submitting refactoring CLs can validate that the tested behavior is unchanged." Git wants a bug's test in the fix's commit, and Mercurial accepts it "either after or together". This skill takes the strict line, one commit holding the pin and the refactor, because:
  - the proof that the pin held on the old code is a run on the parent (§3), which the task's notes or the PR description record (§10);
  - a pin that lands alone guards a change the reader cannot see.

  A test-only commit stays allowed when no commit of the range changes the code the test checks, as when a review asks for a stronger test of code the range leaves alone (§3; examples.md 5).
- **An API change and its first user.** The kernel splits them; Google wants a usage in the same CL. §2 takes the side that leaves no dead code at any commit.

## Checked by hand

Run on git 2.39.5 in a scratch repo, with no editor and no interactive prompt (the commands are in [git-recipes.md](git-recipes.md)):

- a scripted todo with `fixup -C`: `GIT_SEQUENCE_EDITOR="cp <todo>" git rebase -i <base>`;
- `git commit --fixup` followed by `GIT_SEQUENCE_EDITOR=: git rebase -i --autosquash`;
- a scripted reorder that hits a conflict, then `git rebase --abort`, which restores the branch;
- joining the last two commits with `git reset --soft`;
- the whole re-cut: a WIP commit, a backup branch, `git reset <base>`, one hunk of two close edits staged with `git diff -U0` and `git apply --cached --unidiff-zero`, a new file shared by two commits written per commit and then restored with `git checkout backup -- <path>`, and `git diff --exit-code backup HEAD` empty at the end;
- `git stash push --keep-index --include-untracked`, then test, commit and `git stash pop`, with both hunks in one file;
- the proof before a commit, in a `mktemp -d` worktree at `HEAD` (a test of a new function fails on its import there, which proves nothing);
- the per-commit gate loop in a detached worktree, which left the branch hash unchanged, and the control (a broken file turned the gates red);
- the loop as it now stands, end to end in zsh and in bash, with Python 3.14 and pytest 9, in a scratch repo whose gates run from a subdirectory: a lint error, a failing test and an app that crashed on start each turned their commit RED, and an app still running after the time limit was stopped and counted as started, with no "Terminated" line from bash. One commit's test imported a module that only a later commit adds. With the main checkout on the import path, as an editable install puts it, that commit's line read `UNSURE: green` with the module's `outside:` line under it; the control with a broken file had passed and could not show it. Without that path the commit was RED;
- the proof from a subdirectory, through `leaks.py`: a fix's test failed on the parent on its assertion. With the main checkout first on the import path, the same test passed on the parent, and `leaks.py` named the package's modules as outside. A pin made of an existing test missed a same-size mutant planted within the same second, until the run had `PYTHONDONTWRITEBYTECODE=1`;
- `leaks.py` on its own: it caught an import made inside a test body, passed pytest's exit code through, and printed nothing for the virtual environment, the standard library, numpy or Qt. With pytest-xdist's `-n 2` it printed nothing at all; `-n 0` on the command line overrode a config's `-n 2` and the lines came back.

## Not used

- OpenStack's "GitCommitMessages" wiki: the site did not answer.
- `git history` (split, fixup, squash): marked experimental, and missing from git 2.39.
