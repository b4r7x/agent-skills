# Evidence & Sources

Measured data and citations backing SKILL.md. Collected 2026-06 from primary sources (GitHub trees via API, official docs, first-party engineering blogs).

## File naming in elite repos

Scope: real product/library source (`.ts/.tsx/.js/.jsx`), tests/fixtures/examples excluded; hyphen count on the basename stem.

| Repo (scope) | Convention | 2+ hyphens / total | Examples |
|---|---|---|---|
| vercel/vercel (`packages/cli/src`) | kebab-case | 173/949 = 18.2% | `operation-request-builder.ts`, `resolve-edge-config-id.ts` |
| shadcn-ui/ui (`apps/v4`) | kebab-case | 47/310 = 15.2% | `use-action-menu.ts`, `chart-area-interactive.tsx` |
| shadcn-ui/ui (`packages/shadcn/src`) | kebab-case | 17/127 = 13.4% | `get-package-manager.ts`, `transform-css-vars.ts` |
| TanStack/query (`packages/*/src`) | camelCase (core) | 33/288 = 11.5% | core has zero kebab: `useBaseQuery.ts`, `queryClient.ts` |
| TanStack/router (`packages/*/src`) | camelCase/lowercase | 45/605 = 7.4% | kebab only in tooling/eslint plugins |
| vitest-dev/vitest (`packages/*/src`) | lowercase/camel | 6/472 = 1.3% | mostly single-word files |
| alan2207/bulletproof-react (`apps/react-vite/src`) | kebab-case | 0/115 = 0.0% | max two words: `api-client.ts`, `dashboard-layout.tsx` |

Takeaways: kebab-case is the multi-word convention in the React/TS open-source mainstream (TanStack/vitest camelCase is an older per-repo tradition); **no repo enforces a hyphen cap**, yet elite repos sit at 82–99% of files ≤1 hyphen — achieved through folder context, not abbreviations. Angular v20 (2025) dropped `.component`/`.service` dot-suffixes for dash-separated names explicitly to converge with the React/TS ecosystem.

No authoritative style source (eslint-plugin-unicorn `filename-case`, eslint-plugin-check-file, Biome `useFilenamingConvention`, Google TS Style Guide, Next.js docs) caps name length or hyphen count — linters constrain case only.

## Barrel files — measured costs

| Source | URL | Number |
|---|---|---|
| TkDodo, "Please Stop Using Barrel Files" (2024) | https://tkdodo.eu/blog/please-stop-using-barrel-files | 11k → 3.5k modules (−68%) after removing internal barrels; only OK barrel = a library's single public entry |
| bulletproof-react `project-structure.md` | https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md | barrels "can cause issues for Vite to do tree shaking and can lead to performance issues … it is recommended to import the files directly" |
| Vitest profiling guide | https://vitest.dev/guide/profiling-test-performance | "importing files without barrel file reduces amount of transformed files by ~85%" |
| Atlassian Engineering | https://www.atlassian.com/blog/atlassian-engineering/faster-builds-when-removing-barrel-files | −75% build minutes per commit (Jira); +30% TS highlighting; ~50% faster local tests |
| Marvin Hagemeister, "Speeding up the JavaScript ecosystem, part 7" | https://marvinh.dev/blog/speeding-up-javascript-ecosystem-part-7/ | barrels are a top cause of slow tooling; lint module-graph cost paid per file |
| Vercel, "How we optimized package imports in Next.js" | https://vercel.com/blog/how-we-optimized-package-imports-in-next-js | `@mui/icons` 11738 → 632 modules; prod builds ~28% faster; cold starts up to 40% faster |

## Test placement

- React docs FAQ, Kent C. Dodds "Colocation" (https://kentcdodds.com/blog/colocation), Testing Library ecosystem, bulletproof-react, Robin Wieruch: colocate unit tests next to source.
- Vitest default include: `**/*.{test,spec}.?(c|m)[jt]s?(x)` — colocated discovery out of the box. `__tests__/` is legacy-tolerated, not recommended in Vitest stacks.
- Separate `tests/` roots are for integration/e2e, not units.

## Structure taxonomies

- bulletproof-react project structure: https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md — `app/`, `features/` (primary unit), shared tier; unidirectional `shared → features → app` enforced via ESLint `import/no-restricted-paths`; no cross-feature imports.
- Hono Best Practices: https://hono.dev/docs/guides/best-practices — "Don't make Controllers when possible"; one Hono instance per route group + `app.route()`; path params "cannot be inferred in the Controller without writing complex generics".
- CLI structure (read from source): vercel CLI splits each command into `command.ts` (spec) + `index.ts` (handler) with domain logic in `util/<domain>/`; shadcn CLI: `commands/` + `utils/` + `transformers/`/`updaters/`; oclif blesses commands == folders.
- Ink: official `create-ink-app` scaffold is `cli.tsx` + `app.tsx`; larger apps grow `components/` + `screens/`; Ink is a React render target so feature slices transfer.
- Turborepo repo structuring: https://turborepo.com/docs/crafting-your-repository/structuring-a-repository — `apps/` + `packages/` is a soft convention; discovery is glob-based; vercel/turborepo itself ships custom groups (`cli/`, `crates/`, `docs/`).

## File size & splitting

- ESLint `max-lines` default: 300 (off by default) — the de-facto anchor; 100–500 tolerated band; no numeric guidance in React docs.
- Locality of Behaviour (Carson Gross, https://htmx.org/essays/locality-of-behaviour/) and Carmack's inlining email argue against reflexive splitting of cohesive sequential code.
- AI-era guidance (2025/2026, incl. Anthropic's context framing): cohesive, single-responsibility, feature-colocated files that are individually small-to-medium maximize signal per loaded context — it sharpened, not reversed, the SRP consensus.

## Refactor verification

- TypeScript #59136 (cross-package move-with-import-update): closed not-planned → use ts-morph for codemods.
- `tsc -b` with project references + composite: un-rewritten cross-package imports become hard compile errors — the primary gate.
- dependency-cruiser (boundaries, no-circular, no-orphans) + knip (dead files/exports/deps) is the standard post-restructure enforcement pair.
- Staged process (Google Small CLs, Fowler's Two Hats, MSR PR-size data): pure-move commit with zero logic changes first, so git similarity-based rename detection survives review.
