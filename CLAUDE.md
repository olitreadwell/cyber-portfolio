Read `CODING_STANDARDS.md` and `AGENTS.md` before changing behaviour.

# CLAUDE.md

Stack-specific notes for this template.

- Node 22 (`.nvmrc` is the source of truth. `mise` and `asdf` read it).
- pnpm with a committed `pnpm-lock.yaml`. `pnpm install --frozen-lockfile`
  in automated checks and Docker. Pick one package manager per repo.
- Next.js standalone output. The Dockerfile runs `server.js`.
- Vitest coverage gates live in `vitest.config.ts` (v8, 80% lines).
- Playwright config in `playwright.config.ts`. Specs in `e2e/`.
- Tailwind 4 via `@tailwindcss/postcss`. Radix primitives in
  `src/components/ui` (shadcn aliases in `components.json`).
- `src/lib` = pure domain logic + shared services. `src/server` = contracts.
  `src/app` = routes only.
- Artificial intelligence work: read `docs/ai.md` before changing `src/lib/ai/` or a prompt.

## Agent skills

### Issue tracker

Issues live as GitHub issues, driven with the `gh` command line. See
`docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles map onto labels with the same names. See
`docs/agents/triage-labels.md`.

### Domain docs

See `docs/agents/domain.md`.
