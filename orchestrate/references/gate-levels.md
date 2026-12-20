# Gate levels (template)

Three levels, each a project command line resolved in preflight from the repository instructions or the
manifest scripts. Ask once when the docs do not name them; print the three lines before the first
dispatch; never run the full suite per package when a scoped one exists.

| Level | When | What (fill with the project's commands) | Typical time |
|---|---|---|---|
| 1 | after each package, by the owner | lint on the changed files · typecheck · the tests of the owned files and their directories | 1–3 min |
| 2 | after each wave, by the gate agent; before a commit | full typecheck · full lint · the tests affected by the delta (or the full unit suite) · the project's invariant checks | 3–20 min |
| 3 | after the last wave; before a release or a long live run | the project's complete gate (format check, typecheck, lint, all tests, e2e, invariants, generated-file sync) | 20–60 min |

## Filling the template

| Stack signal | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| `package.json` with `biome`/`eslint`, `tsc`, `vitest`/`jest` | `npx biome check <files>` or `npx eslint <files>` · `npx tsc --noEmit` · `npx vitest run <paths>` | `npm run typecheck && npm run lint && npx vitest run --changed <baseline>` plus any `check:*` script | the `release-check`, `ci`, or `test:all` script when one exists; else level 2 plus e2e |
| `pyproject.toml` with `ruff`, `mypy`, `pytest` | `ruff check <files>` · `mypy <pkg>` · `pytest <paths>` | `ruff check . && mypy . && pytest` | the `tox`/`nox`/`make ci` target |
| `go.mod` | `gofmt -l <files>` · `go vet ./<pkg>/...` · `go test ./<pkg>/...` | `go vet ./... && go test ./...` | `make ci` or the CI workflow's steps |
| `Cargo.toml` | `cargo fmt --check` · `cargo clippy -p <crate>` · `cargo test -p <crate>` | `cargo clippy --all-targets && cargo test` | `cargo test --all-features` plus the CI steps |

Rules that hold at every level:

- A change under a module that everything imports (schemas, shared state, core types) runs the full
  unit suite at level 1; its importers are everywhere.
- Grep the output (`FAIL`, `error`, the runner's summary line); never cat a whole log into a context.
- Never weaken a test to make a gate green. A test of a behaviour the contract changes is updated by
  the package that owns it; no other red test is dead.
- Level-2 red after the gate agent's trivial fixes: STOP the next wave and report the names.
- A commit happens only at a green level 2 (or 3 when the step says so) and only when the user
  authorised commits in preflight.
