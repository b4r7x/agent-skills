# Rationalizations

The excuses that pull a plan or a commit series off the rules, and the rule that answers each. If you catch yourself thinking the left column, do the right one.

| Excuse | Reality |
|---|---|
| "Small commits are better, so one file per commit." | Small means one logical change, not one file. A file with no caller and no test is nothing anyone can check (§1, §2). |
| "I'll build it layer by layer and sort the history out at the end." | A squash at the end gives one big commit, not slices, and a re-cut costs more than a plan. Plan the slices first and build them one at a time (plan, §8). |
| "I'll add the tests in the next commit." | Then this commit is unverified and the next one is test-only. Write the test first and commit it with the code (§3). |
| "The UI is another layer, so it's another commit." | Layers organise the code, not the history. A step is done when a person can use what it adds (§1). |
| "The pin has to be committed first to show it passes on the old code." | The proof is a run: run the new test on the parent's code and write the result in the notes or the PR description (§3, §10). |
| "The check line and the proof belong in the commit message." | The message stays human-commit's. The notes or the PR description carry them; the message may say in one sentence how the change was checked (§10). |
| "Each shrink in its own commit is easier to review." | Five one-line commits in one module are one clean-up. One commit with its pins reads faster (§5). |
| "It's only a refactor; I'll fix this bug on the way." | The fix gets lost in the refactor's diff. Make two commits, the refactor first (§4, §9). |
| "One 'address review' commit for all the fixes." | Each fix is a slice of its own, or a `--fixup` into the unpushed commit it corrects (§9). |
| "The test is red for now; the next commit fixes it." | A red commit breaks bisect for everyone after you (§7). |
| "The tree is the same at the end, so the order doesn't matter." | Every commit in between is a state someone will check out to bisect, revert or cherry-pick (§7). |
| "A rule says a refactor leaves the test files untouched, so its pin has to land first." | Such a rule protects the existing assertions. A commit that adds the pin and edits no existing test keeps them. If the rule's text really asks for a separate commit, follow it and name the conflict in the hand-back (§3, §11). |

## Red flags

- A subject that names a file or a layer ("Add csv.py", "Add the API", "Wire up X") instead of a behaviour.
- A subject starting with "Test", "Add tests for" or "Pin" just before a commit that changes the same code.
- "and" in a subject.
- A step you cannot write the check line for.
