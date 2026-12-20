# Examples

Each example shows a "before" series, the kind an agent tends to produce, and the "after" series this skill asks for. They all use one small web app: an order list with a CSV export, a Python backend and a TypeScript front end. In every "after", the check lines and the proof live in the task's notes or the PR description; the commit message stays human-commit's (SKILL.md §10).

## Contents

1. A layered series re-planned as slices (§1, §2, §3)
2. A pin folded into the change it pins (§3, §5, §10)
3. A mixed commit split (§4, §6, §9)
4. A module's crumbs joined (§5, §8)
5. A test-only commit that is right (§3)
- A check report (check mode)
- Same commit or separate (§9)

## 1. A layered series re-planned as slices

Before: one file per commit. The tests come at the end, the wiring comes last, and a bug fix sits in between.

```text
1 Add the CSV serializer               export/csv.py            +94
2 Add a column formatter               export/columns.py        +72
3 Add the export endpoint              api/orders.py            +41
4 Add the Export button                ui/OrderList.tsx         +38
5 Wire the export into the order page  ui/OrdersPage.tsx        +24 -3
6 Fix commas breaking the columns      export/csv.py            +3 -3
7 Add end-to-end tests for the export  tests/export.test.ts     +260
```

What is wrong with it:

- Commits 1 to 4 add code the app cannot reach (`half`). Commit 5 only connects it (`wiring-only`). Nobody can try the export before commit 5, and no test checks it before commit 7.
- `git bisect` that lands on commits 1 to 6 learns nothing: either the code is dead or nothing tests it.
- The fix in commit 6 has no test of its own, because its test sits in the 260-line commit 7.
- Commit 2 adds a formatter that a later review deletes, because no slice ever needed it.

After: the plan, written before any code, in the task's notes. Each entry is one commit.

```text
1. Export the order list as CSV
   holds: export/csv.py · GET /orders.csv · Export button on /orders · test: click Export, parse the file
   check: open /orders, click Export: the file has one row per order, with the columns of the table
2. Quote fields that contain commas
   holds: the quoting in export/csv.py · test: an order for "Smith, J" exports as one column
   check: export an order whose customer name has a comma, open it in a spreadsheet: one column
3. Export only the orders the filter shows
   holds: the filter passed to GET /orders.csv · the button sends it · test: filter by "paid", click Export
   check: filter by "paid", click Export: only paid orders in the file
```

The formatter never appears, because no slice asked for it. The comma bug is caught by slice 2's test before it ships, instead of being fixed after the fact.

## 2. A pin folded into the change it pins

Before: the pin and the rewrite it guards are two commits.

```text
1 Add tests for CSV quoting               tests/test_csv.py   +14
2 Simplify quote()                        export/csv.py       +9 -19
```

Commit 1 guards a change that only commit 2 makes, so a reviewer reads it without the thing it guards (`test-only`). Commit 2 cannot be read alone either: it relies on a test from somewhere else.

After: one commit. It adds the pin and changes no existing test. The message stays short:

```text
Escape CSV fields in one place

quote() escapes quotes once and wraps any field that holds a comma, a
quote or a newline. A new test shows the output did not change.
```

The task's notes (or the PR description) carry the rest:

```text
check: nothing new: a field with a comma, a quote or a newline exports byte for byte as before
proof: test_quote_kinds green on the parent; red on the mutant that leaves newlines out of the check
```

Proof commands: [git-recipes.md › Proof](git-recipes.md#proof).

## 3. A mixed commit split

Before: one commit does three things.

```text
Fix the total for refunded orders and tidy the export
  export/csv.py   formatter run over the whole file (+140 -138)
  export/csv.py   rename row() to order_row() (+6 -6)
  export/csv.py   refunded orders now export a negative total (+4 -1)
  tests/          test for the refund total (+12)
```

The fix is four lines inside a 290-line diff. A reviewer cannot see it, and a revert of the fix also reverts the formatting.

After: three commits, in this order.

```text
1 Format export/csv.py with ruff
  message: "Made with `ruff format export/csv.py`; no other change." Listed in .git-blame-ignore-revs.
2 Rename row() to order_row()
  holds: every caller, test and doc that uses the name
  notes: nothing new; the same tests pass
3 Export refunded orders with a negative total
  holds: the fix and its regression test
  notes: proof: test_refund_total red on the parent (expected -12.50, got 12.50)
         check: refund an order, click Export: its total is negative
```

## 4. A module's crumbs joined

Before: one module's clean-up, one line per commit.

```text
1 Remove the unused default for the delimiter              -3
2 Drop the comments that repeat the column names           -5
3 Inline the one-line header helper                        +1 -4
4 Add a test for the header row                            +7 (test)
5 Build the header from the column list                    +2 -6
```

Each commit means little alone (`crumb`), and commit 4 is a pin split from commit 5 (`test-only`).

After: one commit, "Simplify the exporter's internals". It edits no existing test. Its pins: the new header test guards the header code, and the existing export tests guard the inlined helper, named in the notes with their run on a mutant. The unused default and the comments cannot change behaviour and need no pin. Its notes say nothing changes for a user (the same file comes out) and give each pin's proof; a part that could change behaviour with no pin would make the commit `unproven`. If one of the steps had changed behaviour, for example by raising on an input nobody sends, that step would leave for a commit of its own, named as a behaviour change.

## 5. A test-only commit that is right

A review finds that the export test only checks `rows.length > 0`, so a broken column order would pass. No code change is planned.

```text
Check the exported columns against the table's order
  tests/export.test.ts   +9 -2
  notes: the old check passed with any non-empty file; the new one fails when two columns swap
```

This is right as a test-only commit: no commit of the range changes the column code it checks. Had one of them changed that code, before this test or after it, the test would belong in that commit.

## A check report

`check` on the "before" of example 1, with made-up hashes for its commits 1 to 7: a1b2c3d, b2c3d4e, c3d4e5f, d4e5f6a, e5f6a7b, f6a7b8c, a7b8c9d.

```text
a1b2c3d Add the CSV serializer — half: the app cannot reach to_csv until e5f6a7b. fix: fold into slice 1.
b2c3d4e Add a column formatter — half: nothing in the range calls it. fix: drop it; no slice needs it.
c3d4e5f Add the export endpoint — half: no route reaches it until e5f6a7b. fix: fold into slice 1.
d4e5f6a Add the Export button — half: not on any page until e5f6a7b. fix: fold into slice 1.
e5f6a7b Wire the export into the order page — wiring-only; half: its test comes in a7b8c9d. fix: fold into slice 1.
f6a7b8c Fix commas breaking the columns — half: its test comes in a7b8c9d; fixup: fixes the serializer from a1b2c3d, with no test of its own; unproven: no proof in the message, no notes or PR description found. fix: slice 2, the quoting as a behaviour of its own, with its test and its run on the parent.
a7b8c9d Add end-to-end tests for the export — test-only: a1b2c3d to f6a7b8c change the code it checks. fix: move each test into its slice.
proposed: 1. Export the order list as CSV: to_csv (a1b2c3d), the endpoint (c3d4e5f), the button (d4e5f6a), the wiring (e5f6a7b), the click-Export test (a7b8c9d); about 350 changed lines · 2. Quote fields that contain commas: the quoting (f6a7b8c), the "Smith, J" test (a7b8c9d)
```

e5f6a7b and f6a7b8c carry more than one tag. The formatter is in no proposed slice, and no proposed slice is over §8's size. Three more forms of a line:

- **Pushed history** is only reported; its `fix:` says how to cut such work next time: `a1b2c3d Add the CSV serializer — half: ... fix: next time, build the serializer, endpoint, button, wiring and test as one slice.`
- **A documented project exception** keeps the tag and names where it is written: `a1b2c3d Add the CSV serializer — half: ... (exception: the task's brief asked for one file per commit). fix: ...`
- **A proof from a pre-rebase parent** counts, and gets one line after the proposed list: `proof: <sha>, <test> red on the pre-rebase parent <old sha> (task notes, found by subject).`

## Same commit or separate

| Same commit | Separate commits |
|---|---|
| code, its wiring, its test, its docs | a bug fix and an unrelated clean-up |
| a bug fix and its regression test | a move and an edit of the moved code |
| a refactor and the pin it needs | a formatter run and a logic change |
| a rename and every caller and doc that uses the name | two features, or a feature and a bug found on the way |
| a removal and the tests and docs of what it removes | a refactor and the behaviour change it prepares (refactor first) |
| a dependency bump, its lockfile and the code it forces | a behaviour change hidden in a clean-up |
| a behaviour change and the existing tests whose expectation it changes | |
| a change and the code it leaves dead (the old path the new one replaces) | |

If the subject needs "and", it is probably two commits. A plan entry may still list the parts of one slice: code, wiring, test, docs.
