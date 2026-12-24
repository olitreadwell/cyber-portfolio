# Interview walkthrough

Reusable walkthrough for security engineering, GRC, and application security roles. Every step runs locally against a bundled sample target.

## 60-second summary

This repo turns security controls into checks, hashed evidence, human reviews, time-boxed exceptions, and derived audit reports. Exported bundles carry SHA-256 manifests. An optional Ed25519 signature binds a bundle to a key in the reviewer's trust store.

The workbench answers which controls have accepted evidence, which gaps are open, and who owns each exception. The verifier answers whether a bundle still matches its ledger and report, and whether a trusted key signed it.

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

## Architecture in one minute

- `src/lib/workbench/evidence-ledger.ts`: append-only records with content hashes and one-time human review.
- `src/lib/workbench/report-builder.ts`: derives control status, coverage, and the Markdown report from the ledger and exceptions.
- `src/lib/workbench/evidence-bundle.ts`: wraps the payload and a canonical SHA-256 manifest.
- `src/lib/workbench/bundle-signature.ts`: signs and verifies Ed25519 signatures over canonical JSON, including key validity and revocation checks.
- `src/lib/workbench/evidence-bundle-verifier.ts`: verifies untrusted bundle input and returns issue codes with JSON paths.

## Design decisions to explain

- The ledger is append-only. A correction creates a new evidence record, so the history stays visible.
- A failed adapter records `error`, never `pass`. The system fails closed.
- An exception needs an owner and an expiry. It is a visible gap, not coverage.
- Hashes detect edits. A signature proves that a key in the verifier's trust store signed the bundle. Trust never comes from the bundle itself.
- Keys rotate by `keyId`. Validity is checked at signing time, and revocation is checked at verification time, so old bundles stay verifiable after a rotation.
- Private keys never enter the repository, browser, or bundle. The demo public key has no matching private key in the repo.

## Questions interviewers ask

**What stops someone editing the bundle and recomputing every hash?**

A valid signature covers the recomputed payload digest and the declared manifest digest. An attacker without the trusted private key can rewrite the bundle but cannot produce a passing signature. An unsigned bundle is only tamper-evident.

**Why not store the public key inside the bundle?**

A bundle that carries its own public key can vouch for itself. The reviewer needs a key from a separate trust store that they already accept.

**Why canonical JSON?**

The browser and CLI must hash the same bytes. Sorting object keys and rejecting non-JSON values gives one deterministic representation for both.

**How is untrusted input handled?**

The verifier bounds input size, checks types before using fields, never executes bundle content, and returns structured issue codes with paths. Malformed dates, bad hex, invalid JSON, and oversized input return invalid results instead of throwing.

**What breaks at 10x or 100x?**

Verification is linear in evidence records. At 100x, a Merkle tree and streaming parser would bound memory and allow selective disclosure. Trust-store lookup would move to a map keyed by `keyId`.

**What does this not prove?**

A signature does not prove the control checks are correct or complete. The repo makes no certification claim, has no certificate authority, and has no transparency log.

## Reuse in other interviews

- For application security roles, focus on untrusted input, trust boundaries, and the signed bundle flow.
- For GRC roles, focus on Essential Eight controls, exception ownership, evidence expectations, and report derivation.
- For platform roles, focus on the append-only ledger, deterministic hashing, and parity between the browser verifier and the CLI.
- For general developer roles, focus on pure domain modules, typed boundaries, tests, and the design record in `docs/design/`.
