# template: workspace contract

One job: a production-baseline Next.js starter that new repos are created from.

## Inputs
- Working: none; this is a repo template, not a per-run pipeline.
- Reference (every run): `../AGENTS.md`, `../docs/contributing/00-index.md`, `../CONSTRAINTS.md`.

## Where things live
- `../src/` — app code.
- `../scripts/` — setup, link checks, smoke, security and template sync.
- `../e2e/` — Playwright and axe checks.
- `../evals/` — prompt evals.
- `../docs/` — architecture, contributing, audits and operations.
- `../template-manifest.json` — files kept in sync from this template.

## Change impacts
- Changing `package.json` scripts hits `pnpm run check`, CI and every repo created from this template.
- Changing `scripts/sync-from-template.mjs` or `template-manifest.json` hits downstream repos that sync from this template.
- Changing `AGENTS.md` or `docs/contributing/` hits every repo scaffolded from it.
- Changing `src/` hits the starter app and smoke/e2e tests.

## Check
Run `pnpm run check`. It is the one-command contract and mirrors CI.
