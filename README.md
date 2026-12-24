# Cyber Portfolio

Reusable cyber security portfolio pieces. The first piece is the **Control Evidence Workbench**, a TypeScript and Next.js app that turns security controls into automated checks, hashed evidence, human reviews, time-boxed exceptions, and an audit report. The second piece is the **Evidence Bundle Verifier**, which checks that an exported bundle still matches its evidence, reviews, exceptions, and report.

Both demos run against a bundled sample target. They never test a real system.

![Control Evidence Workbench dashboard](docs/evidence/workbench.png)

## Portfolio pieces

| Piece | What it shows | Status |
| --- | --- | --- |
| Control Evidence Workbench | Control to check to evidence to review to report. TypeScript domain logic, Next.js UI, tests, and audit trail. | Working demo |
| Evidence Bundle Verifier | Offline integrity and optional Ed25519 authenticity checks for exported bundles. Browser page and CLI. | Working demo |

## Quick start

```bash
pnpm install
pnpm run dev
```

Open `http://localhost:3000/workbench`.

Open `http://localhost:3000/verifier` for the bundle verifier.

## Demo flow

1. Open `/workbench` and review the 8-control Essential Eight sample pack.
2. Accept or reject unreviewed evidence. Coverage updates from the ledger, not from a stored badge.
3. Record a time-boxed exception for the failed operating-system patch check.
4. Click **Export bundle**, open `/verifier`, and verify the downloaded JSON. The exported bundle is valid and unsigned.
5. Download the Markdown audit report or run the sample checks again to see append-only records.

## Verifier flow

![Evidence Bundle Verifier dashboard](docs/evidence/verifier.png)

1. Open `/verifier` and confirm the clean sample bundle passes all checks with authenticity `Signed`.
2. Click **Simulate tamper** to edit one evidence summary outside the app.
3. Confirm the verifier reports the changed content hash, record digest, derived report, and invalid signature.
4. Click **Load clean sample** to recover.
5. Download the bundle, then verify the file from the shell with the demo trust store:

```bash
pnpm run verify:bundle evidence-bundle.json --demo-trust --require-signature
```

![Evidence Bundle Verifier showing tamper failures](docs/evidence/verifier-tampered.png)

The command exits `0` for a valid bundle, `1` for an invalid bundle, and `2` when the file cannot be read. Add `--json` for machine-readable output.
Pass `--trust-store trust-store.json` for a real trust store. Omitting both trust flags leaves a signed bundle untrusted, because the verifier has no key to check.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm run dev` | Start the local app |
| `pnpm run build` | Production build |
| `pnpm run test` | Vitest unit, component, and axe checks |
| `pnpm run test:coverage` | Coverage gate |
| `pnpm run test:e2e` | Playwright end-to-end flow |
| `pnpm run verify:bundle <file>` | Verify one exported JSON bundle from the shell |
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
- `src/lib/workbench/canonical-hash.ts`: deterministic canonical JSON and SHA-256 hashing.
- `src/lib/workbench/evidence-bundle.ts`: builds versioned bundles and their integrity manifests.
- `src/lib/workbench/bundle-signature.ts`: builds the canonical signing payload and verifies Ed25519 signatures against a trust store.
- `src/lib/workbench/demo-signed-bundle.ts`: fixed signed demo bundle and demo trust store. The private key is not in the repo.
- `src/lib/workbench/evidence-bundle-verifier.ts`: validates shape, hashes, review fields, exceptions, report derivation, and duplicate ids.
- `src/lib/workbench/bundle-cli.ts`: file-based CLI output and exit codes.
- `src/components/workbench/workbench-dashboard.tsx`: interactive demo UI.
- `src/app/workbench/page.tsx`: public route that loads the sample session.
- `src/components/verifier/evidence-verifier.tsx`: interactive verifier UI.
- `src/app/verifier/page.tsx`: public verifier route.
- `scripts/verify-evidence-bundle.ts`: CLI entry point.

## Design and decisions

- [Design brief](docs/design/0001-control-evidence-workbench.md)
- [Verifier design brief](docs/design/0002-evidence-bundle-verifier.md)
- [Signed bundles design brief](docs/design/0003-signed-evidence-bundles.md)
- [Interview walkthrough](docs/interview-walkthrough.md)
- [Glossary](GLOSSARY.md)
- [ADR 0001: immutable evidence ledger](docs/adr/0001-immutable-evidence-ledger.md)
- [ADR 0002: bundled sample target](docs/adr/0002-bundled-sample-target.md)
- [ADR 0003: tamper-evident bundle manifests](docs/adr/0003-tamper-evident-bundle-manifests.md)
- [ADR 0004: verify signatures against a trust store](docs/adr/0004-verify-bundle-signatures-against-a-trust-store.md)
- [Learning note](docs/learning/0001-control-evidence.md)
- [Verifier learning note](docs/learning/0002-tamper-evident-bundles.md)
- [Signed bundles learning note](docs/learning/0003-signed-evidence-bundles.md)

## Safety rules

- Do not test systems without written permission.
- Keep secrets out of evidence detail and repository files.
- A failed adapter records an error. It never becomes a pass.
- An exception is a visible, time-boxed gap. It is not coverage.
- A human reviewer accepts or rejects evidence. The app does not auto-approve.
- A bundle manifest detects edits and report drift. Without a trusted signature it does not prove who created the bundle.
- A public key must come from a separate trust store. The verifier never trusts a key embedded in the bundle.
- Demo signing keys exist only for the sample bundle. Their private keys were discarded and must not be reused.
- Input bundles are untrusted. The verifier checks sizes, types, and paths without executing bundle content.

## Quality gates

`pnpm run check` runs format, lint, typecheck, coverage, build, smoke, end-to-end tests, link checks, and the generated `llms.txt` check. `.github/workflows/ci.yml` mirrors the gate.

## More documentation

- [Engineering guide](docs/engineering.md)
- [Testing guide](docs/testing.md)
- [Accessibility policy](docs/a11y.md)
- [Security policy](SECURITY.md)
- [Contributing guide](CONTRIBUTING.md)
