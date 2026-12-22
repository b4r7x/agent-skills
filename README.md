# agent-skills

Skills for GitHub Copilot CLI, Claude Code, and other agent-based tools. 35 skills in five groups: disciplines, standalone tools, an audit family, a React suite, and stack guards.

## Install all skills

```bash
npx skills add b4r7x/agent-skills
```

## Install a specific skill

```bash
npx skills add b4r7x/agent-skills@improve-prompt
```

## Disciplines

Rules an agent follows while it writes code, not an audit it runs afterwards.

### [`change-discipline`](./change-discipline/)

Makes each change the way a strong senior would: reproduce and understand first, fix the root cause where every caller routes through, reuse or move existing code instead of copying it, prefer the project's own components and installed dependencies, migrate callers and delete the old path, and cut speculative abstractions, guards and error-masking catches. Sized by need, not by fewest lines. It loads through session hooks ([activation](./change-discipline/references/activation.md)), and `review` checks the working tree (or `staged`) against its self-check.

**Triggers:** "fix the root cause", "don't just patch it", "stop duplicating", "no overengineering", "how would a senior do this"

### [`vertical-slices`](./vertical-slices/)

Plans work as vertical slices: each step goes through every layer it needs (the code, its wiring into the app, a test that drives it the way a person uses it, the docs that name it), leaves the app building and green, and is exactly one commit. `split` cuts a messy working tree or branch into such commits without an editor or an interactive prompt, and `check` reports, read-only, the commits that are half-done, test-only, wiring-only, mixed or red. Commit messages stay with [`human-commit`](./human-commit/); the check line and the proof go into the task's notes or the PR description.

**Triggers:** "plan this in slices", "vertical slices", "split into commits", "commit this properly", "are my commits right", "rozbij na commity"

## Standalone tools

### [`human-commit`](./human-commit/)

Reads your staged (or unstaged) git diff and generates 3 commit message options that sound like a developer wrote them — not AI. Matches the repo's existing commit style (plain vs Conventional Commits).

**Triggers:** "commit message", "what should I write for commit", "human-like commit"

### [`humanize-readme`](./humanize-readme/)

Rewrites a `README.md` to strip out AI-generated patterns — buzzwords, generic openers, fake enthusiasm — and replace them with direct, honest prose. Keeps code blocks and commands untouched.

**Triggers:** "humanize readme", "remove AI slop", "fix the README", "make it sound human"

### [`improve-prompt`](./improve-prompt/)

Takes a rough prompt idea and turns it into a structured AI coding prompt (Role, Context, Task, Constraints, Output format, Acceptance criteria), after researching your actual project context first.

**Triggers:** "improve this prompt", "refine my prompt", "ulepszony prompt", "dopracuj prompt"

### [`deep-plan`](./deep-plan/)

Takes a rough idea and autonomously turns it into an implementation plan: researches the project, asks up to 5 clarifying questions, generates an internal prompt, executes it, and produces a structured plan with todos.

**Triggers:** "plan this", "deep plan", "turn this into a plan"

### [`sota-structure`](./sota-structure/)

Research-backed file/folder structure doctrine for TypeScript projects and monorepos — naming, barrels, test placement, per-surface taxonomies (React SPA, Ink TUI, command CLI, Hono server, publishable libs) — plus the audit procedure and mass-rename refactor protocol. Backed by measured data ([evidence](./sota-structure/references/evidence.md)).

**Triggers:** "fix the structure", "structure audit", "where does this file go", "barrel files"

### [`orchestrate`](./orchestrate/)

Runs a multi-model implementation in any repo: decomposes a step into work packages, and for each one an owner agent writes the failing tests and a brief, a cheaper implementer model builds, the owner runs the project's gates, an independent model reviews for conformance, one fix round, a confirmation. Packages run in waves with fresh gate agents, seats fall back along a usage ladder, and commits happen only at a green gate when authorised.

**Triggers:** "orchestrate this with the crew", "plan into packages, implement, review, fix", "run the package loop", "crew: impl=… review=…"

### [`jargon-leak`](./jargon-leak/)

Discovers a repo's internal vocabulary (codenames, pet abstractions, project-specific shorthand), finds it leaking onto public surfaces (docs, APIs, CLI output, errors), and prices each rename by ripple cost.

**Triggers:** "jargon audit", "internal names leaking", "is our API vocabulary public-ready"

### [`ai-tool-malware-check`](./ai-tool-malware-check/)

Checks a machine for malware and supply-chain attacks that target AI coding tools: Claude Code, Codex, Gemini CLI, Cursor, opencode, Copilot, Kiro, Antigravity, VS Code-family extensions, MCP servers, skills and plugins. A read-only scan matches a catalog of known incidents (each fact marked verified or unverified) and runs generic checks for hooks, MCP servers, persistence, worm files and exposed tokens. It never prints a secret value, and it removes nothing until you approve the list.

**Triggers:** "am I affected", "malware check", "IOC scan", a pasted security advisory about an AI tool

## Audit family

Start with the router if you are not sure which audit fits.

### [`audit-toolkit`](./audit-toolkit/) — the router

Maps the whole audit-and-fix toolkit and routes by goal: readiness gate vs deep audit vs one focused dimension vs audit-to-fix pipeline. A map, not a bundle — it names the one skill to invoke.

**Triggers:** "what audit should I run", "is this ready", broad quality asks with no named dimension

### [`code-audit`](./code-audit/)

Parallel-agent codebase audit over a 15-section checklist (DRY, SRP, naming, types, errors, dead code, patterns, architecture, reusability, anti-slop) → findings report → fix plan → executes fixes.

**Triggers:** "code audit", "quality check the codebase"

### [`anti-slop`](./anti-slop/) · [`anti-slop-fix`](./anti-slop-fix/)

`anti-slop` audits source files against a 7-category catalog of AI-generated patterns (narrating comments, over-engineering, defensive over-coding, AI voice, dead code, type workarounds, verbosity) and reports per file. `anti-slop-fix` runs the same analysis and applies the fixes, classified auto / semi-auto / manual.

**Triggers:** "check for slop", "anti-slop", "fix slop", "clean up AI patterns"

### [`code-quality`](./code-quality/)

Static reference of universal principles — DRY, KISS, YAGNI, SRP — with anti-pattern tables. Content, not a workflow: load it alongside a review or audit as the quality bar.

### [`convergence-loop`](./convergence-loop/)

Crash-safe orchestration engine for audits too big for one pass: rounds of auditor+skeptic micro-batches over rotating decomposition axes, an on-disk findings ledger, convergence at two dry rounds. The engine the focused audits below run on when the scope is large.

**Triggers:** "run to convergence", "resumable audit", "keep auditing until dry"

### [`release-audit`](./release-audit/)

One go/no-go gate before shipping: detects what the repo ships (package, app, docs site, CLI), dispatches the matching dimension audits, returns a single scorecard with ordered ship-blockers.

**Triggers:** "is this ready to ship", "release readiness"

### [`handoff-readiness`](./handoff-readiness/)

Publish-readiness for packages/libraries/SDKs: exports maps and condition ordering, `.d.ts` reality, peerDependencies honesty, `files` allowlist, installability (publint / arethetypeswrong), per-consumption-channel scorecard.

**Triggers:** "is the package publish-ready", "npm handoff check"

### [`docs-deploy-readiness`](./docs-deploy-readiness/)

Pre-deploy audit of a docs/content site: coverage and orphans, page anatomy against the site's own template, prose quality, accuracy vs code, SEO/OG/sitemap/robots/404/search, prerender.

**Triggers:** "are the docs deploy-ready", "docs site audit"

### [`security-surface-audit`](./security-surface-audit/)

Surface-first security audit: detects what the project exposes (web, local server, CLI, library, deploy pipeline), builds a per-surface threat model, runs CVE-informed check blocks, reports by severity.

**Triggers:** "security audit", "what attack surface does this expose"

## React suite

11 skills. Use individually or start with `react-senior-guide` as the entry point.

### [`react-senior-guide`](./react-senior-guide/) — start here

Routes to the specialized skills below, plus cross-cutting principles and an AI code review checklist.

### [`react-usecallback`](./react-usecallback/) · [`react-usememo`](./react-usememo/)

When to memoize and when not to — React Compiler impact, the memo() requirement, valid cases, decision heuristics.

### [`react-usecontext`](./react-usecontext/)

Context patterns — when to use context, value optimization, compound components, alternatives table.

### [`react-useref`](./react-useref/)

useRef vs useState — 4 valid cases, useEffectEvent replacement, decision table.

### [`react-useeffect`](./react-useeffect/)

When useEffect is needed — decision tree, 6 valid cases, 7 anti-patterns, dependency pitfalls, cleanup checklist.

### [`react-design-patterns`](./react-design-patterns/)

13 React patterns ranked by popularity — Custom Hook, Compound Components, Headless, Container/Presentational, Provider, Render Props, Children as Function, Props Getters, Error Boundary, Portal, HOC (legacy), Atomic Design.

### [`react-anti-patterns`](./react-anti-patterns/)

18 anti-patterns organized by detection difficulty — stale closures, state mutation, boolean explosion, useEffect abuse. Includes the review checklist the guards build on.

### [`react-hook-authoring`](./react-hook-authoring/) · [`react-hook-authoring-fix`](./react-hook-authoring-fix/)

Designing custom hooks other developers consume: start unmemoized, controlled/uncontrolled patterns, consumer DX — with a survey of how Mantine/TanStack/SWR actually do it. The `-fix` variant audits existing hooks against those principles and applies the fixes.

### [`react-guard`](./react-guard/)

Validation guard for React changes: loads the review skills and runs a BLOCKER/WARNING/INFO checklist over the diff.

## Stack guards

### [`nextjs-guard`](./nextjs-guard/)

App Router validation checklist plus the Next.js skill set to load with it.

### [`nextjs-supabase-guard`](./nextjs-supabase-guard/)

Full-stack validation orchestrator for Next.js + Supabase projects: phased workflow, domain-grouped skill loading, report template.

### [`expo-bulletproof-structure`](./expo-bulletproof-structure/)

Expo Router + features/ directory doctrine: dependency rule, naming conventions, test colocation.

### [`test-behavior-not-implementation`](./test-behavior-not-implementation/)

Testing philosophy enforcement (Testing Trophy): behavior-based tests, mocking discipline, accessible queries, fewer-better tests, and no flaky ones: a test waits for the effect, never for a fixed time.

## Contributing

Each skill is a directory at the root of this repo. See [skills.sh](https://skills.sh/) for the ecosystem.
