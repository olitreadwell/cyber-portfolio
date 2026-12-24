# Cyber Portfolio

Reusable cyber security portfolio pieces. The **Control Evidence Workbench** turns security controls into automated checks, hashed evidence, human reviews, time-boxed exceptions, and an audit report. The **Evidence Bundle Verifier** checks bundle integrity and optional Ed25519 signatures. The **Control Mapping Validator** checks a crosswalk from the Essential Eight to ISO/IEC 27001:2022, NIST CSF 2.0, and SOC 2. The **Evidence Bundle Comparator** reports assurance drift between two verified bundles. The **Threat Model Validator** checks assets, trust boundaries, STRIDE threats, mitigations, verification paths, and time-boxed risk acceptance.

All demos run against bundled sample data. They never test a real system.

![Control Evidence Workbench dashboard](docs/evidence/workbench.png)

## Portfolio pieces

| Piece | What it shows | Status |
| --- | --- | --- |
| Control Evidence Workbench | Control to check to evidence to review to report. TypeScript domain logic, Next.js UI, tests, and audit trail. | Working demo |
| Evidence Bundle Verifier | Offline integrity and optional Ed25519 authenticity checks for exported bundles. Browser page and CLI. | Working demo |
| Control Mapping Validator | Cross-framework crosswalk validation with catalog lookups, coverage by framework, and partial-mapping warnings. | Working demo |
| Evidence Bundle Comparator | Structured drift report for coverage, controls, evidence, reviews, exceptions, and signing key changes. Browser page and CLI. | Working demo |
| Threat Model Validator | Structured STRIDE threat model for the portfolio trust boundaries with reference, owner, mitigation, verification, and risk-acceptance checks. | Working demo |

## Quick start

```bash
pnpm install
pnpm run dev
```

Open `http://localhost:3000/workbench`.

Open `http://localhost:3000/verifier` for the bundle verifier.

Open `http://localhost:3000/mappings` for the control mapping validator.

Open `http://localhost:3000/compare` for the bundle comparator.

Open `http://localhost:3000/threat-model` for the threat model validator.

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

To sign a workbench export with your own Ed25519 key, keep the private key in an owner-only file:

```bash
chmod 600 signing-key.hex
pnpm run sign:bundle evidence-bundle.json --key-file signing-key.hex --key-id team-key-2026 --out signed-bundle.json
pnpm run verify:bundle signed-bundle.json --trust-store trust-store.json --require-signature
```

The key file must contain 64 hex characters and must not be readable by group or others. The signer verifies bundle integrity first, replaces any existing signature, self-checks the result, and never prints key material.

## Mapping flow

![Control Mapping Validator dashboard](docs/evidence/mappings.png)

1. Open `/mappings` and confirm the demo crosswalk is `Valid` with 24 mappings across 3 target frameworks.
2. Point at the per-framework coverage. ISO and NIST are complete. SOC 2 shows `Partial` because one mapping is partial, which appears as a `PARTIAL_COVERAGE` warning.
3. Click **Simulate broken mapping**. The target id `A.99.99` triggers `UNKNOWN_TARGET_CONTROL` and `MISSING_CONTROL_COVERAGE`, and ISO coverage drops to 7/8.
4. Click **Load clean sample** to recover.

## Comparator flow

![Evidence Bundle Comparator dashboard](docs/evidence/compare.png)

1. Open `/compare`. The baseline is the signed demo bundle at 50% coverage. The current bundle accepts MFA evidence, adds accepted restore evidence, records an operating-system patch exception, and is unsigned. Coverage rises to 75%.
2. Point at the three control changes: MFA moves to pass, backups move to manual, and operating-system patching moves from fail to an open exception.
3. Point at the evidence, review, exception, and signature sections. The page shows one added evidence record, one modified MFA record, one review change, one added exception, and a signature removal.
4. Click **Show unchanged** to compare the current bundle with itself. The result shows no drift. Click **Load drift sample** to restore the demo.
5. Click **Download drift report** to save the Markdown report, or compare files from the shell:

```bash
pnpm run compare:bundles baseline.json current.json
pnpm run compare:bundles baseline.json current.json --markdown
pnpm run compare:bundles baseline.json current.json --json
```

The command verifies payload integrity for both bundles before comparing them. It exits `0` when both bundles compare, `1` when either bundle is invalid, and `2` when a file cannot be read.

## Threat model flow

![Threat Model Validator dashboard](docs/evidence/threat-model.png)

1. Open `/threat-model`. The clean model covers 5 assets, 4 trust boundaries, and 9 STRIDE threats, with 8 mitigated and 1 accepted.
2. Point at the six STRIDE coverage cards and confirm every category has at least one threat.
3. Point at the threat register. Each threat names an owner, asset, boundary, likelihood, residual risk, mitigations, and verification paths. The accepted browser risk has a reason, owner, and expiry.
4. Click **Simulate broken model**. The validator reports unknown references, a duplicate threat id, missing mitigation, missing verification, missing owner, unmitigated high risk, and expired risk acceptance.
5. Click **Load clean sample** to recover, or validate a model file from the shell:

```bash
pnpm run validate:threat-model threat-model.json
pnpm run validate:threat-model threat-model.json --json
```

The command exits `0` for a valid model, `1` for an invalid model, and `2` when the file cannot be read.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm run dev` | Start the local app |
| `pnpm run build` | Production build |
| `pnpm run test` | Vitest unit, component, and axe checks |
| `pnpm run test:coverage` | Coverage gate |
| `pnpm run test:e2e` | Playwright end-to-end flow |
| `pnpm run verify:bundle <file>` | Verify one exported JSON bundle from the shell |
| `pnpm run compare:bundles <baseline.json> <current.json>` | Compare two verified bundles from the shell |
| `pnpm run validate:threat-model <model.json>` | Validate a threat model from the shell |
| `pnpm run sign:bundle <file> --key-file <key.hex> --key-id <id>` | Sign a verified bundle with a local Ed25519 key |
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
- `src/lib/workbench/bundle-signing-cli.ts`: loads an owner-only key file, verifies bundle integrity, signs, self-checks, and writes signed JSON.
- `src/lib/workbench/demo-signed-bundle.ts`: fixed signed demo bundle and demo trust store. The private key is not in the repo.
- `src/lib/workbench/evidence-bundle-verifier.ts`: validates shape, hashes, review fields, exceptions, report derivation, and duplicate ids.
- `src/lib/workbench/control-mapping.ts`: validates crosswalk references, duplicates, per-framework coverage, and partial warnings.
- `src/lib/workbench/mapping-catalog.ts`: versioned framework and target control catalog plus the demo Essential Eight crosswalk.
- `src/lib/workbench/evidence-bundle-compare.ts`: compares two verified bundles by stable identifiers and derives drift.
- `src/lib/workbench/bundle-comparison-report.ts`: formats drift as terminal text and Markdown.
- `src/lib/workbench/bundle-compare-cli.ts`: reads two bundle files, verifies integrity, and returns text, JSON, or Markdown.
- `src/lib/workbench/demo-bundle-comparison.ts`: deterministic baseline and current bundles for the public demo.
- `src/lib/workbench/threat-model.ts`: validates assets, trust boundaries, STRIDE threats, mitigations, verification paths, and risk acceptance.
- `src/lib/workbench/threat-model-types.ts`: threat model and validation result types.
- `src/lib/workbench/demo-threat-model.ts`: deterministic clean and broken portfolio threat models.
- `src/lib/workbench/threat-model-cli.ts`: reads a threat model file, validates it, and returns text or JSON.
- `src/lib/workbench/bundle-cli.ts`: file-based CLI output and exit codes.
- `src/components/workbench/workbench-dashboard.tsx`: interactive demo UI.
- `src/app/workbench/page.tsx`: public route that loads the sample session.
- `src/components/verifier/evidence-verifier.tsx`: interactive verifier UI.
- `src/app/verifier/page.tsx`: public verifier route.
- `src/components/mappings/control-mapping-validator.tsx`: interactive mapping validator UI.
- `src/app/mappings/page.tsx`: public mapping validator route.
- `src/components/compare/bundle-comparator.tsx`: interactive bundle comparator UI.
- `src/app/compare/page.tsx`: public comparator route.
- `src/components/threat-model/threat-model-validator.tsx`: interactive threat model validator UI.
- `src/app/threat-model/page.tsx`: public threat model route.
- `scripts/verify-evidence-bundle.ts`: CLI entry point.
- `scripts/compare-evidence-bundles.ts`: comparator CLI entry point.
- `scripts/validate-threat-model.ts`: threat model CLI entry point.
- `scripts/sign-evidence-bundle.ts`: signing CLI entry point.

## Design and decisions

- [Design brief](docs/design/0001-control-evidence-workbench.md)
- [Verifier design brief](docs/design/0002-evidence-bundle-verifier.md)
- [Signed bundles design brief](docs/design/0003-signed-evidence-bundles.md)
- [Mapping validator design brief](docs/design/0004-control-mapping-validator.md)
- [Local signing design brief](docs/design/0005-local-bundle-signing.md)
- [Comparator design brief](docs/design/0006-evidence-bundle-comparator.md)
- [Threat model design brief](docs/design/0007-threat-model-validator.md)
- [Interview walkthrough](docs/interview-walkthrough.md)
- [Glossary](GLOSSARY.md)
- [ADR 0001: immutable evidence ledger](docs/adr/0001-immutable-evidence-ledger.md)
- [ADR 0002: bundled sample target](docs/adr/0002-bundled-sample-target.md)
- [ADR 0003: tamper-evident bundle manifests](docs/adr/0003-tamper-evident-bundle-manifests.md)
- [ADR 0004: verify signatures against a trust store](docs/adr/0004-verify-bundle-signatures-against-a-trust-store.md)
- [ADR 0005: validate crosswalks against a versioned catalog](docs/adr/0005-validate-crosswalks-with-a-catalog.md)
- [ADR 0006: sign bundles from an owner-only key file](docs/adr/0006-sign-bundles-from-an-owner-only-key-file.md)
- [ADR 0007: compare verified bundles by stable identifiers](docs/adr/0007-compare-verified-bundles-by-stable-identifiers.md)
- [ADR 0008: validate threat models with explicit evidence and expiring risk acceptance](docs/adr/0008-validate-threat-models-with-explicit-evidence.md)
- [Learning note](docs/learning/0001-control-evidence.md)
- [Verifier learning note](docs/learning/0002-tamper-evident-bundles.md)
- [Signed bundles learning note](docs/learning/0003-signed-evidence-bundles.md)
- [Mapping validator learning note](docs/learning/0004-control-mapping-validator.md)
- [Local signing learning note](docs/learning/0005-local-bundle-signing.md)
- [Comparator learning note](docs/learning/0006-evidence-bundle-comparator.md)
- [Threat model learning note](docs/learning/0007-threat-model-validator.md)

## Safety rules

- Do not test systems without written permission.
- Keep secrets out of evidence detail and repository files.
- A failed adapter records an error. It never becomes a pass.
- An exception is a visible, time-boxed gap. It is not coverage.
- A human reviewer accepts or rejects evidence. The app does not auto-approve.
- A bundle manifest detects edits and report drift. Without a trusted signature it does not prove who created the bundle.
- A public key must come from a separate trust store. The verifier never trusts a key embedded in the bundle.
- Demo signing keys exist only for the sample bundle. Their private keys were discarded and must not be reused.
- Private key files must stay owner-only and out of git. The signing command refuses group or world readable keys.
- Bundle comparison verifies payload integrity and shows signature metadata. It does not decide whether a signing key is trusted.
- A threat model verification path is a pointer to evidence, not proof that the mitigation works.
- Input bundles are untrusted. The verifier checks sizes, types, and paths without executing bundle content.
- Crosswalk mappings are illustrative. A control owner must review every rationale before relying on a mapping for an audit.

## Quality gates

`pnpm run check` runs format, lint, typecheck, coverage, build, smoke, end-to-end tests, link checks, and the generated `llms.txt` check. `.github/workflows/ci.yml` mirrors the gate.

## More documentation

- [Engineering guide](docs/engineering.md)
- [Testing guide](docs/testing.md)
- [Accessibility policy](docs/a11y.md)
- [Security policy](SECURITY.md)
- [Contributing guide](CONTRIBUTING.md)
