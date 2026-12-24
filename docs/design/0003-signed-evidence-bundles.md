# Design brief: Signed Evidence Bundles

- Status: accepted for third build
- Date: 2026-12-24
- Owner: Oli Treadwell

## Round 1: frame

### Problem

The bundle manifest detects edits, but anyone who rewrites the whole bundle can
recompute the manifest. A reviewer who receives a bundle cannot tell whether a
known team produced it or someone rebuilt it from scratch.

### User and moment

A security lead or external auditor receives a signed bundle and a trust store
from the supplier. They open the verifier, confirm the bundle integrity, and
check that a trusted, unrevoked signing key produced the signature over the
bundle digest.

### Success

A signed sample bundle reports integrity valid and authenticity signed by a
trusted key. Editing the bundle and recomputing the manifest fails the signature
check. An unsigned bundle still passes integrity checks and is labelled
unsigned. Unknown, expired, and revoked keys fail with a specific issue code.
Key rotation works by matching `keyId` against a trust store that holds more than
one key.

### Non-goals

- No private keys in the repository, browser, or evidence bundle.
- No key generation UI and no trust-on-first-use for unknown keys.
- No certificate chain, certificate authority, or Sigstore transparency log.
- No claim that a valid signature proves the underlying checks are correct.
- No mandatory signatures for bundles that only need integrity checks.

### Constraints

- Ed25519 signatures verified in both the browser and the CLI.
- Trust comes from a caller-supplied trust store, never from a public key stored
  inside the signed bundle.
- The bundle stays schema version 1. The signature is optional and sits outside
  the payload digest.
- Input is untrusted. Bad hex, bad dates, and unknown fields must return issues
  instead of throwing.
- The demo key is labelled as a demo key. Its private key is discarded and never
  committed.

## Round 2: sketch

### Modules

- **bundle-signature**: builds the canonical signing payload, validates signature
  and trust-store records, and verifies Ed25519 signatures.
- **trust-store**: caller-owned list of trusted public keys with owner, validity
  window, and revocation fields.
- **bundle-verifier**: runs integrity checks and, when a signature exists, adds
  an authenticity result and signature issue codes.
- **demo-signing-key**: public key, trust metadata, and one precomputed signature
  for the fixed sample bundle. The private key is not stored.
- **verifier-ui** and **bundle-cli**: show integrity and authenticity as separate
  facts.

### Seams

- **Key lookup**: the verifier asks the trust store for a key by `keyId`, so key
  rotation and revocation do not change bundle verification code.
- **Clock**: verification accepts an optional current time so revocation tests
  stay deterministic.
- **Signature check**: returns a structured authenticity state and issues, so
  the UI and CLI render one result shape.

### State

The bundle payload, optional signature, and trust store are inputs. The
authenticity result is derived. The trust store lives outside the bundle, so a
bundle cannot vouch for itself.

### Data shape

- `EvidenceBundleSignature`: algorithm, key id, signed timestamp, signature hex.
- `TrustedSigningKey`: key id, algorithm, public key hex, owner, valid from,
  valid to, revoked at.
- `SignaturePayload`: algorithm, schema version, bundle id, recomputed payload
  digest, declared manifest digest, key id, and signed timestamp.
- `VerificationResult.authenticity`: `signed`, `unsigned`, `untrusted`, or
  `invalid`.

### Interfaces

- `buildSignaturePayload(bundle, signature): string`
- `verifyBundleSignature(input): SignatureVerification`
- `verifyEvidenceBundle(input, options?): VerificationResult`
- `verifyEvidenceBundleJson(text, options?): VerificationResult`
- `pnpm run verify:bundle <file> [--trust-store <file>] [--json]`

### First slice

Build a fixed sample bundle, attach one precomputed Ed25519 signature, and pass
the demo trust store to the verifier. The page shows integrity valid and
authenticity signed. Simulated tamper fails integrity and signature checks.

## Round 3: stress

### Failure

Malformed signature fields, unknown keys, revoked keys, keys outside their
validity window at signing time, and bad signature bytes each produce a specific
issue. Verification still runs integrity checks so the reviewer sees every
problem in one pass.

### Volume

Ed25519 verification is constant time for one signature. At 1000 trust-store
keys, lookup should move to a map keyed by `keyId`. The first slice scans a
small list.

### Reversibility

The signature payload shape and algorithm become part of the bundle contract.
Changing either needs a new signature format version or a new bundle schema
version.

### Trust

The public key must arrive through a channel the reviewer already trusts. A key
embedded in the bundle is self-signed and gives no assurance. Revocation applies
at verification time. Validity is checked at signing time so archived bundles
stay verifiable after a key is rotated out.

### Cost

The recurring cost is key distribution and revocation. Signing is local. The
verifier makes no network calls and needs no account.

## Build order

1. Add the design brief, ADR, glossary entries, and learning note. Check: links resolve.
2. Add the signature payload and signature verifier with unit tests. Check: a valid signature passes and one changed byte fails.
3. Add trust-store checks for unknown, expired, revoked, and malformed keys. Check: each case has a distinct issue code.
4. Wire signatures into `verifyEvidenceBundle` without breaking unsigned bundles. Check: existing verifier tests still pass.
5. Add a fixed signed demo bundle and trust store. Check: the clean sample reports signed and a tamper fails the signature check.
6. Update the verifier UI and CLI to show authenticity separately. Check: browser and CLI show the same result.
7. Add a generic interview walkthrough and five-minute demo script. Check: every command in the script works.
8. Run the full gate and update screenshots. Check: `pnpm run check` passes.
