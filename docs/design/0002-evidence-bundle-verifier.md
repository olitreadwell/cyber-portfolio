# Design brief: Evidence Bundle Verifier

- Status: accepted for second build
- Date: 2026-12-23
- Owner: Oli Treadwell

## Round 1: frame

### Problem

An exported audit report is easy to edit outside the app. A reviewer who receives a JSON or
Markdown report cannot tell whether the evidence, review decisions, and report still match the
ledger that produced them. They need an offline check before trusting a package.

### User and moment

A security lead or external auditor receives a bundle from a supplier. They open the verifier,
load the bundle, and check that every record hash, review field, exception, derived report, and
bundle digest still matches.

### Success

A clean bundle passes every check. Changing an evidence summary, a review decision, an exception,
or a report field produces a specific failure with the affected path. The same verifier runs in
the browser and from a local command.

### Non-goals

- No private-key signatures in this slice. The bundle is tamper-evident, not tamper-proof.
- No claim that the underlying control checks are correct or complete.
- No live system access, uploads to a server, or third-party storage.
- No PDF export or formal certification statement.

### Constraints

- Pure TypeScript domain logic beside a small interactive page.
- SHA-256 over deterministic canonical JSON with the existing `@noble/hashes` dependency.
- Safe on untrusted bundle input: bounded size, no HTML injection, clear issue paths.
- Reusable across security, compliance, and software engineering roles.

## Round 2: sketch

### Modules

- **bundle-builder**: turns a workbench session into a versioned evidence bundle and manifest.
- **bundle-verifier**: validates shape, hashes, review state, report derivation, and duplicates.
- **verifier-ui**: loads a sample bundle, accepts pasted JSON, shows checks and issues.
- **bundle-cli**: verifies a JSON file from the shell and exits non-zero on failure.

### Seams

- **Canonical hashing**: one function hashes any JSON value after deterministic key ordering.
- **Verification checks**: each check returns structured issues, so new checks can be added
  without changing the result shape or UI.
- **Bundle source**: the UI can supply the bundled sample, pasted JSON, or a verified file payload.

### State

The bundle is input. The verification result is derived and never stored. The builder is
deterministic for a fixed session and timestamp.

### Data shape

- `EvidenceBundle`: schema version, bundle id, generated timestamp, pack, target summary, ledger,
  exceptions, report, and manifest.
- `BundleManifest`: algorithm, record digests, exception digest, report digest, bundle digest.
- `VerificationIssue`: code, severity, path, message.
- `VerificationResult`: status, summary counts, check rows, and issues.

### Interfaces

- `buildEvidenceBundle(input): EvidenceBundle`
- `verifyEvidenceBundle(input): VerificationResult`
- `verifyEvidenceBundleJson(text): VerificationResult`
- `pnpm run verify:bundle <file>`

### First slice

Build a sample bundle from the workbench session. Open `/verifier`, verify the clean bundle, then
edit one evidence summary and verify again. The page shows a failed record digest and report
mismatch. The CLI verifies the same file and returns exit code 1 on tampering.

## Round 3: stress

### Failure

Invalid JSON, an unknown schema version, missing manifest fields, and oversized input return an
invalid result instead of throwing into the page. A missing report row is reported as a derived
report mismatch.

### Volume

At 10x records, hashing every record is still linear and fast. At 100x, a Merkle tree and
streaming JSON parser would keep memory bounded and allow partial proof.

### Reversibility

The bundle schema and canonical hash rule are versioned. Changing either breaks existing bundles,
so the schema version must move with the change.

### Trust

The bundle is attacker-controlled. The verifier treats every field as untrusted, checks types
before use, bounds input length, and never trusts the manifest without recomputing it.
Without a signature, an attacker who can rewrite the bundle can also rewrite the manifest. This
is stated in the UI, README, and ADR.

### Cost

The recurring cost is CPU for hashing and report derivation on every verification. It stays local
and has no network or provider cost.

## Build order

1. Add the design brief, ADR, glossary entries, and learning note. Check: links resolve.
2. Add bundle types and canonical hashing. Check: key order does not change a digest.
3. Add the bundle builder. Check: a clean sample bundle has deterministic manifest digests.
4. Add the verifier. Check: edits to evidence, review, exception, and report each fail.
5. Add the verifier UI. Check: clean bundle passes and tampered bundle shows the exact issue.
6. Add the command line verifier. Check: clean file exits 0 and tampered file exits 1.
7. Add tests, e2e, accessibility coverage, README, and screenshots. Check: `pnpm run check` passes.
