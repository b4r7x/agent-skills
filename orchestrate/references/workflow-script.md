# Workflow script skeleton

For a host with a Workflow tool (scripted fan-out with `agent()`, `parallel()`, `phase()`, `log()`,
structured output through `schema`). A host without one runs the same loop by spawning owners with its
agent tool; the mechanics below are what the script adds: deterministic chains, barriers only at the
gates, agents visible per phase, every literal inlined so a resume reproduces the run.

Rules the skeleton encodes:

- Everything an owner needs is a LITERAL in the script (paths, seats, bounds, the run directory).
  External args can arrive undefined and crash the run before an agent starts.
- `COMMON` is the package loop once; `PK[pkg]` is only what differs: contract, owned files, seat, reviewer.
- A chain is an async function awaiting its packages in order; chains run together in `Promise.all`.
  `parallel([...])` is for side packages with no shared resource.
- `phase:` on every agent inside a chain or `parallel` so the panel shows which group it belongs to.
- A gate agent is a barrier by design: it needs the whole wave.
- `agent()` returns `null` when a worker dies; `.filter(Boolean)` before summarising.
- No `Date.now()` / `new Date()` in the script; owners take the time from `date +%H:%M` in their shell.
- Agents never stage or commit; the script never runs git either.

```js
export const meta = {
  name: '<step>-waves',
  description: '<step>: packages → implementer → owner gates → conformance review → fix → confirm; gate after each wave',
  phases: [
    { title: 'Wave 1', detail: '<chain A>; <chain B> in parallel' },
    { title: 'Gate 1', detail: 'level-2 gates, tag-checklist review, GO/STOP' },
    { title: 'Wave 2', detail: '<packages>' },
    { title: 'Gate 2', detail: 'level-3 gate, ready for commit' },
  ],
}

const REPORT = { /* the report schema from references/run-state.md */ }
const RUN = '<absolute run directory>'
const OWNER = 'opus'                         // the owner seat's model for the host's agent()
const GATES_L1 = '<lint files> · <typecheck> · <tests of owned files>'
const GATES_L2 = '<the project's level-2 command line>'
const GATES_L3 = '<the project's level-3 command line>'

const COMMON = `
You own ONE work package in <absolute project root> (branch <name>, baseline <hash>). Other owners work in the same tree on other packages. Rules:
- Read first: ${RUN}/PLAN.md (section 0 and YOUR package's section), ${RUN}/LOG.md (last 40 lines). Verify every line reference against the tree before editing.
- Edit ONLY the files your section's "Owns" line names (plus colocated tests). A needed change elsewhere goes under "open" with the file and the owning package. Never git add / stage / commit / stash / checkout -- / reset / build. Do not message anyone; your final text is your report.
- Discipline: failing tests first, fix at the chokepoint every caller routes through, migrate callers and delete the old path, no speculative options or guards, self-check against the review tags before handing back.
- Keep your context small: grep logs for FAIL / error, never cat a whole log; write briefs and prompts to files with the file-write tool, not heredocs.
The package loop:
1. Snapshot: the before-tree (temporary-index write-tree, record the hash). Read the owned files. Write the failing tests; run them; see them fail for the right reason.
2. Brief to ${RUN}/<pkg>-brief.md (behaviour, owned files, failing tests, project rules, no git). Run the seat your section names:
   - opencode: \`opencode run -m <model> --auto --title <pkg> "$(cat ${RUN}/<pkg>-brief.md)"\` (cap 15 min)
   - codex: \`codex exec -m <model> -c model_reasoning_effort=<effort> --sandbox workspace-write --skip-git-repo-check "$(cat ${RUN}/<pkg>-brief.md)"\` (cap 30 min; its sandbox cannot run git-fixture tests: its claims are not evidence)
   - claude: \`claude -p --model <model> --effort <effort> --permission-mode acceptEdits --output-format json < ${RUN}/<pkg>-brief.md\` (cap 20 min)
   On a usage signature follow the ladder in your section; record the fallback in LOG.
3. YOU run level-1: ${GATES_L1}. Test-only breakage and trivial residue: fix. A production miss: one fix round with the same seat (attempt 2 of 2).
4. Snapshot the after-tree. Conformance review, read-only, by the reviewer your section names, prompt in ${RUN}/<pkg>-review.md per the review contract (contract, owned files, both tree hashes, rules, the tag checklist, verdict + coverage table + findings). codex: \`codex exec -m <reviewer> -c model_reasoning_effort=high --sandbox read-only --skip-git-repo-check -o ${RUN}/<pkg>-conformance.md "$(cat ${RUN}/<pkg>-review.md)"\`.
5. Findings → one fix round by the fix seat (workspace-write, brief ${RUN}/<pkg>-fix.md = review + owned files + rules), YOU re-run level-1, snapshot again, the same reviewer confirms FIXED / DEFERRED / STILL OPEN. STILL OPEN: trivial → fix yourself; else report it.
6. Append one LOG line and return the report. Blocked when a budget is spent; never take over the implementation.
`

const PK = {
  P1: `Your package: P1 (section "P1: <title>"). Seat: <tool:model@effort>. Reviewer: <tool:model@effort>. Fix seat: <…>. Hard: no. Owns: <files>. Depends on: none. <contract made concrete against the tree>`,
  P2: `Your package: P2 … Depends on: P1 (shared <file>). …`,
  P3: `Your package: P3 … (independent)`,
}

const run = (pkg) => agent(COMMON + `\n\n${PK[pkg]}`, { label: pkg, phase: 'Wave 1', schema: REPORT, model: OWNER })

phase('Wave 1')
const chainA = (async () => [await run('P1'), await run('P2')])()
const side = parallel([() => run('P3')])
const [a, s] = await Promise.all([chainA, side])
const wave1 = [...a, ...s].filter(Boolean)
log(`wave 1: ${wave1.length} reported; blocked: ${wave1.filter(r => r.status === 'blocked').map(r => r.pkg).join(', ') || 'none'}`)

const summary = rs => rs.map(r => `${r.pkg}: ${r.status}; seat ${r.seat}; review ${r.reviewVerdict}; files ${r.filesChanged.join(', ')}; open: ${r.open.join(' | ') || 'none'}`).join('\n')

phase('Gate 1')
const gate1 = await agent(`You gate wave 1 in <absolute project root>. Acceptance criteria: ${RUN}/PLAN.md section 0. Reports:\n${summary(wave1)}\n\nDo: 1. \`git status --short | wc -l\`, \`git diff --stat <baseline> | tail -1\`. 2. ${GATES_L2} (timeout per the executors cap; grep the output for FAIL / error, never cat it). A failure that is a package's own mistake inside its files: fix and re-run the affected files; otherwise report the exact failing names. NEVER make a test green by weakening what it asserts. 3. Walk the review tag checklist over the wave delta; fix trivial residue/dup/guard/mask, list the rest. 4. Append a LOG line (time, "gate 1", gates, red tests, findings). Never git add/commit/stash/build. Return the gates, the red tests and one word GO or STOP (STOP only if typecheck is red or more than <bound> tests are red after your fixes).`, { label: 'gate 1', phase: 'Gate 1', model: OWNER, effort: 'high' })

if (typeof gate1 === 'string' && /\bSTOP\b/.test(gate1) && !/\bGO\b/.test(gate1)) {
  log('gate 1 says STOP; wave 2 not started')
  return { wave1, gate1, wave2: null, gate2: null }
}

phase('Wave 2')
const run2 = (pkg) => agent(COMMON + `\n\n${PK[pkg]}`, { label: pkg, phase: 'Wave 2', schema: REPORT, model: OWNER })
const wave2 = (await parallel([() => run2('P4'), () => run2('P5')])).filter(Boolean)

phase('Gate 2')
const gate2 = await agent(`You gate wave 2 … same rules … run ${GATES_L3} … set the LOG line "waves 1–2 gated, ready for commit". Return the gates and the red tests.`, { label: 'gate 2', phase: 'Gate 2', model: OWNER, effort: 'high' })

return { wave1, gate1, wave2, gate2 }
```

## One-package shape (`--one-package`)

One `agent()` call with the whole loop in its prompt and `phases: [{ title: 'Fix' }]`: the defect
record, the contract, the chokepoints, "failing tests first (you)", the implementer command, the owner's
gate command, the review and fix round, the final level-2 or level-3 gate, one LOG line, the report
with a status from the run-state enum (a red final gate is `blocked`, the red gates named in `gates`). The session then commits per the commit rule.

## Resume

Relaunch the saved script with the host's resume option: the unchanged prefix of `agent()` calls
returns cached results, the first changed call runs live. Read the journal before trusting a cached
result; a cached `null` is a worker that died.
