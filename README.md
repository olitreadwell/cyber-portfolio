# Cyber Portfolio

Reusable cyber security portfolio pieces. The first piece is the **Control Evidence Workbench**, a TypeScript and Next.js app that turns security controls into automated checks, hashed evidence, human reviews, time-boxed exceptions, and an audit report.

The demo runs against a bundled sample target. It never tests a real system.

![Control Evidence Workbench dashboard](docs/evidence/workbench.png)

## Portfolio pieces

| Piece | What it shows | Status |
| --- | --- | --- |
| Control Evidence Workbench | Control to check to evidence to review to report. TypeScript domain logic, Next.js UI, tests, and audit trail. | Working demo |

## Quick start

```bash
pnpm install
pnpm run dev
```

Open `http://localhost:3000/workbench`.

## Demo flow

1. Open `/workbench` and review the 8-control Essential Eight sample pack.
2. Accept or reject unreviewed evidence. Coverage updates from the ledger, not from a stored badge.
3. Record a time-boxed exception for the failed operating-system patch check.
4. Download the Markdown audit report or open the preview.
5. Run the sample checks again to see append-only evidence records.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm run dev` | Start the local app |
| `pnpm run build` | Production build |
| `pnpm run test` | Vitest unit, component, and axe checks |
| `pnpm run test:coverage` | Coverage gate |
| `pnpm run test:e2e` | Playwright end-to-end flow |
| `pnpm run lint` | ESLint |
| `pnpm run typecheck` | TypeScript strict check |
| `pnpm run check` | Full gate before a commit |

## Architecture

- `src/lib/workbench/control-pack.ts`: loads and validates control packs.
- `src/lib/workbench/check-runner.ts`: runs check adapters and turns failures into error evidence.
- `src/lib/workbench/adapters.ts`: sample adapters for allowlists, patching, macros, browser hardening, MFA, and manual attestations.
- `src/lib/workbench/evidence-ledger.ts`: append-only evidence records with SHA-256 content hashes and one-time human review.
- `src/lib/workbench/exception-register.ts`: time-boxed exceptions with owner, expiry, and close rules.
- `src/lib/workbench/report-builder.ts`: derives control status, coverage, and the Markdown report.
- `src/components/workbench/workbench-dashboard.tsx`: interactive demo UI.
- `src/app/workbench/page.tsx`: public route that loads the sample session.

## Design and decisions

- [Design brief](docs/design/0001-control-evidence-workbench.md)
- [Glossary](GLOSSARY.md)
- [ADR 0001: immutable evidence ledger](docs/adr/0001-immutable-evidence-ledger.md)
- [ADR 0002: bundled sample target](docs/adr/0002-bundled-sample-target.md)
- [Learning note](docs/learning/0001-control-evidence.md)

## Safety rules

- Do not test systems without written permission.
- Keep secrets out of evidence detail and repository files.
- A failed adapter records an error. It never becomes a pass.
- An exception is a visible, time-boxed gap. It is not coverage.
- A human reviewer accepts or rejects evidence. The app does not auto-approve.

## Quality gates

`pnpm run check` runs format, lint, typecheck, coverage, build, smoke, end-to-end tests, link checks, and the generated `llms.txt` check. `.github/workflows/ci.yml` mirrors the gate.

## More documentation

- [Engineering guide](docs/engineering.md)
- [Testing guide](docs/testing.md)
- [Accessibility policy](docs/a11y.md)
- [Security policy](SECURITY.md)
- [Contributing guide](CONTRIBUTING.md)
