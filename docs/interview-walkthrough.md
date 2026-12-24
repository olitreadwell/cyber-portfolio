# Interview walkthrough

Reusable walkthrough for security engineering, GRC, and application security roles. Every step runs locally against a bundled sample target.

## 60-second summary

This repo turns security controls into checks, hashed evidence, human reviews, time-boxed exceptions, and derived audit reports. Exported bundles carry SHA-256 manifests. An optional Ed25519 signature binds a bundle to a key in the reviewer's trust store. A mapping validator checks a crosswalk from the Essential Eight to three target frameworks. A comparator reports drift between two verified bundles. A threat model validator checks the portfolio's own trust boundaries, STRIDE threats, mitigations, verification paths, and risk acceptance.

The workbench answers which controls have accepted evidence, which gaps are open, and who owns each exception. The verifier answers whether a bundle still matches its ledger and report, and whether a trusted key signed it. The mapping validator answers which target references resolve and where crosswalk coverage is incomplete. The comparator answers what changed since the baseline and whether the two bundles are comparable. The threat model validator answers whether each threat still has a real asset, boundary, owner, mitigation, verification path, and valid risk decision.

## Five-minute demo

1. Run `pnpm run dev`, open `http://localhost:3000/workbench`, and point at the 8 Essential Eight controls and 50% coverage.
2. Accept the multi-factor authentication evidence and show coverage rise to 63%. Coverage comes from accepted ledger records, not a stored badge.
3. Record an exception for operating system patching with an owner and an expiry. The control becomes an exception and does not count as coverage.
4. Click **Export bundle**. Open `http://localhost:3000/verifier`, paste the downloaded JSON, and click **Verify bundle**. The result is `Valid` and `Unsigned` because workbench exports have no signature by default.
5. Click **Load clean sample**. The result is `Valid` and `Signed`, with the signer shown as `Demo auditor (demo-auditor-2026)`.
6. Click **Simulate tamper**. Point at the content hash, record digest, report derivation, and signature failures. The authenticity badge changes to `Invalid signature`.
7. Click **Load clean sample**, download the bundle, and run:

```bash
pnpm run verify:bundle evidence-bundle.json --demo-trust --require-signature
```

The command exits `0` with `Authenticity: SIGNED`. Remove `--demo-trust` to show the same bundle fail with `SIGNATURE_KEY_UNTRUSTED`, because the key is not trusted until the reviewer supplies a trust store.

To show local signing, keep an Ed25519 private key in a `0600` file and run:

```bash
pnpm run sign:bundle evidence-bundle.json --key-file signing-key.hex --key-id team-key-2026 --out signed-bundle.json
pnpm run verify:bundle signed-bundle.json --trust-store trust-store.json --require-signature
```

The signer refuses a tampered bundle or a key file readable by group or others. It never prints key material and never writes a trust store.

## Mapping validator demo (60 seconds)

1. Open `http://localhost:3000/mappings` and confirm the crosswalk is `Valid` with 24 mappings across 3 frameworks.
2. Point at the SOC 2 coverage row. It shows `Partial` because one mapping is partial, and the issue list shows `PARTIAL_COVERAGE`.
3. Click **Simulate broken mapping**. The target id `A.99.99` produces `UNKNOWN_TARGET_CONTROL` and `MISSING_CONTROL_COVERAGE`, and ISO coverage falls to 7/8.
4. Click **Load clean sample** to recover.

## Compare bundles demo (60 seconds)

1. Open `http://localhost:3000/compare` and confirm the drift sample moves coverage from 50% to 75%.
2. Point at the three control changes: MFA moves to pass, backups move to manual, and operating-system patching becomes an exception.
3. Point at the evidence and review sections. One restore record was added and the MFA record review changed from unreviewed to accepted.
4. Point at the signature section. The baseline is signed by `demo-auditor-2026` and the current bundle is unsigned. Say that trust still comes from the verifier trust store.
5. Click **Show unchanged** to show zero drift, then click **Load drift sample** to restore the demo.
6. Run the same comparison from the shell:

```bash
pnpm run compare:bundles baseline.json current.json --markdown
```

## Threat model demo (60 seconds)

1. Open `http://localhost:3000/threat-model` and confirm the model is `Valid` with 5 assets, 4 boundaries, and 9 threats across all six STRIDE categories.
2. Point at the accepted browser risk and its reason, owner, and expiry.
3. Click **Simulate broken model**. Point at the unknown asset and boundary references, missing mitigation and verification, missing owner, high residual risk, and expired acceptance.
4. Click **Load clean sample** to recover, then run:

```bash
pnpm run validate:threat-model threat-model.json --json
```

## Architecture in one minute

- `src/lib/workbench/evidence-ledger.ts`: append-only records with content hashes and one-time human review.
- `src/lib/workbench/report-builder.ts`: derives control status, coverage, and the Markdown report from the ledger and exceptions.
- `src/lib/workbench/evidence-bundle.ts`: wraps the payload and a canonical SHA-256 manifest.
- `src/lib/workbench/bundle-signature.ts`: signs and verifies Ed25519 signatures over canonical JSON, including key validity and revocation checks.
- `src/lib/workbench/bundle-signing-cli.ts`: checks key file permissions, verifies bundle integrity, signs, and self-checks before writing.
- `src/lib/workbench/evidence-bundle-verifier.ts`: verifies untrusted bundle input and returns issue codes with JSON paths.
- `src/lib/workbench/control-mapping.ts`: resolves crosswalk references, rejects duplicates, and derives coverage by target framework.
- `src/lib/workbench/mapping-catalog.ts`: versioned target frameworks and controls plus the demo Essential Eight crosswalk.
- `src/lib/workbench/evidence-bundle-compare.ts`: compares verified bundles by stable identifiers and derives drift.
- `src/lib/workbench/bundle-comparison-report.ts`: formats the drift report for terminals and Markdown.
- `src/lib/workbench/bundle-compare-cli.ts`: verifies two bundle files and runs the comparison.
- `src/lib/workbench/threat-model.ts`: validates assets, boundaries, STRIDE threats, mitigations, verification paths, and risk acceptance.
- `src/lib/workbench/demo-threat-model.ts`: clean and broken threat models for the public demo.

## Design decisions to explain

- The ledger is append-only. A correction creates a new evidence record, so the history stays visible.
- A failed adapter records `error`, never `pass`. The system fails closed.
- An exception needs an owner and an expiry. It is a visible gap, not coverage.
- Hashes detect edits. A signature proves that a key in the verifier's trust store signed the bundle. Trust never comes from the bundle itself.
- Keys rotate by `keyId`. Validity is checked at signing time, and revocation is checked at verification time, so old bundles stay verifiable after a rotation.
- Private keys never enter the repository, browser, or bundle. The demo public key has no matching private key in the repo.
- The signing CLI reads one owner-only key file, refuses group or world permissions before reading it, and refuses to sign a bundle that fails integrity checks.
- A crosswalk resolves every target id through a catalog. Broken references make it invalid, while partial mappings stay visible as warnings.
- The comparator verifies payload integrity first, then matches evidence and exceptions by stable id. It reports signature metadata without making a trust decision.
- The threat model validator treats verification paths as evidence pointers, requires time-boxed risk acceptance, and flags high residual risk without an accepted decision.

## Questions interviewers ask

**What stops someone editing the bundle and recomputing every hash?**

A valid signature covers the recomputed payload digest and the declared manifest digest. An attacker without the trusted private key can rewrite the bundle but cannot produce a passing signature. An unsigned bundle is only tamper-evident.

**Why not store the public key inside the bundle?**

A bundle that carries its own public key can vouch for itself. The reviewer needs a key from a separate trust store that they already accept.

**How do you protect the private key during signing?**

The key lives in a `0600` file outside the repo. The CLI checks file permissions before reading it, never accepts key bytes as command arguments, never logs them, and refuses to sign invalid bundles.

**Why canonical JSON?**

The browser and CLI must hash the same bytes. Sorting object keys and rejecting non-JSON values gives one deterministic representation for both.

**How is untrusted input handled?**

The verifier bounds input size, checks types before using fields, never executes bundle content, and returns structured issue codes with paths. Malformed dates, bad hex, invalid JSON, and oversized input return invalid results instead of throwing.

**What breaks at 10x or 100x?**

Verification is linear in evidence records. At 100x, a Merkle tree and streaming parser would bound memory and allow selective disclosure. Trust-store lookup would move to a map keyed by `keyId`.

**What does this not prove?**

A signature does not prove the control checks are correct or complete. The repo makes no certification claim, has no certificate authority, and has no transparency log.

**Why validate a crosswalk instead of trusting a spreadsheet?**

A spreadsheet cannot tell a stale target control id from a current one. The catalog lookup catches unknown references, duplicate rows, and missing coverage before a reviewer relies on the mapping.

**Why compare bundles by id instead of using a text diff?**

Every export has new timestamps, digests, and signature bytes. Comparing by stable id turns that noise into a short list of control, evidence, review, exception, and signature changes.

**Why validate a threat model instead of keeping a document?**

A document cannot tell a deleted asset from a current one. Structured validation catches broken trust-boundary links, missing verification, missing owners, and expired risk acceptance before a review.

## Reuse in other interviews

- For application security roles, focus on untrusted input, trust boundaries, and the signed bundle flow.
- For GRC roles, focus on Essential Eight controls, exception ownership, crosswalk validation, and report derivation.
- For assurance roles, focus on baseline comparison, exception expiry, review drift, and signature key changes.
- For security architecture roles, focus on trust boundaries, STRIDE coverage, mitigation verification, and time-boxed risk acceptance.
- For platform roles, focus on the append-only ledger, deterministic hashing, and parity between the browser verifier and the CLI.
- For general developer roles, focus on pure domain modules, typed boundaries, tests, and the design record in `docs/design/`.
