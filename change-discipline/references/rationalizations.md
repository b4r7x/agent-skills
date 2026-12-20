# Rationalizations

The excuses that pull a change off the rules, and the rule that answers each. If you catch yourself thinking the left column, do the right one.

| Excuse | Reality |
|---|---|
| "The ticket names this screen, so I fix it here." | A ticket names a symptom. `grep -rn` the function that produced the bad value; its other callers carry the same bug (§3). |
| "A small guard is harmless." | A `?.` or `??` that silences a crash hides the bug and gets read forever. Fix the producer, or name the input that legitimately triggers the guard (§3, §6). |
| "I can't reproduce it, but this should fix it." | That is a guess. Say that you could not reproduce it (§1). |
| "Smallest diff wins." | The smallest diff in the wrong place is a second bug. Size follows correctness and placement, not the other way round. |
| "Copying is faster than finding the helper." | Five copied lines are two places to fix from now on. The grep takes a minute (§4). |
| "DRY: two similar blocks, so I extract a helper." | Code that looks alike is one rule only if a fix to one would fix the other. The wrong abstraction costs more than the duplication (§4). |
| "I'll add a flag to the existing function." | A mode flag is how a wrong abstraction starts. Split the function or inline it into its callers (§4). |
| "An interface keeps it flexible." | With one implementation it is indirection. Add the interface when the second implementation exists (§9.5). |
| "Keep the old function for backwards compatibility." | Inside one repo there is no "backwards". Migrate every caller, delete the old path, grep finds 0. If that outgrows the ask, propose it and leave the old path whole. Only external consumers get a deprecation (§4). |
| "One caller needs the old behaviour, so I add a flag for it." | That caller is a decision to raise with the user, not a guard or a flag to add (§3). |
| "A boolean is less work than changing the schema." | The requirement changed the model. A bolted-on field makes every reader handle two shapes forever (§4). |
| "Native `<input type="date">` is simpler." | Not in an app with a design system: it is the one field that looks and behaves unlike the rest. Rung 3 comes before rung 4 (§2). |
| "A library is the standard way to do this." | A new dependency is a permanent cost. Only hard domains earn one, and the hand-back names it (§2). |
| "While I'm here, I'll clean this up." | A drive-by is a separate change. Refactor only code the change calls or would copy, when it makes the change easy, done first with tests passing (§4). |
| "Catch it so it doesn't crash." | The crash says where the bug is. Catch only when there is a recovery: retry, clean up, a visible fallback, context, or record and continue (§7). |
| "`?? []` just in case." | On a value that must exist, the default moves the bug somewhere harder to find (§7). |
| "It's fire-and-forget, so there is no need to await it." | A promise nobody awaits or catches drops its failure silently. Await it, or attach a handler that recovers (§7). |
| "Validate it again here to be safe." | A value parsed at the boundary is trusted inside. A second check with no triggering input is noise (§6). |
| "This existing check looks pointless, so I remove it." | §6 governs the checks the diff adds; existing checks stay. To learn why one is there, run `git log -S '<symbol>'`. |
| "This test fails now, so it is obsolete." | Only the tests of a removed behaviour are dead, and a test of a behaviour the ask changes is updated. For any other failing test, fix the code or raise the behaviour change with the user (§5). |
| "The tests pass, so the fix is right." | 29.6% of test-passing SWE-bench patches still behave differently from the developer's fix. Test a caller the report did not name (§8). |
| "I'll write the test after the fix." | A test that never failed proves nothing. Write it first, run it, and watch it fail (§8). |
| "More tests are better." | A test earns its place by pinning a behaviour through the public interface. Tests that pin internals break on every refactor (§8). |
| "Mocking our service makes the test easy." | A mock of your own logic tests the mock. Mock only at process boundaries (§8). |
| "That leftover hunk is harmless." | Every hunk costs review time. If you can revert it without breaking the fix, its tests or the ask, revert it. A deletion that dead code requires is not a leftover (§9). |
| "Keep it simple, so skip the validation and the tests." | Lean governs the design, never safety, and never the steps the user asked for (§10). |
| "The user asked for the full version, but the light one is better." | Build the full version (§10). Name the lighter option once at most; do not argue for it. |
