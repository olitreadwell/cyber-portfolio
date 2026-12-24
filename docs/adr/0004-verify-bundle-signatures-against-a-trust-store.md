# ADR 0004: Verify bundle signatures against an explicit trust store

- Status: accepted
- Date: 2026-12-24

## Context

Canonical SHA-256 manifests detect edits. They cannot show who produced a bundle,
because an attacker who rewrites the bundle can recompute every digest. A
reviewer needs an authenticity check that does not depend on a secret held by
the verifier and does not trust a public key stored inside the bundle.

## Decision

Add an optional detached Ed25519 signature to evidence bundles. The signature
covers a canonical payload containing the algorithm, schema version, bundle id,
recomputed payload digest, declared manifest digest, signing key id, and signed
timestamp. The public key lives in a trust store supplied by the verifier. The
verifier matches the key by `keyId`, checks the signing time against the key
validity window, checks revocation at verification time, and verifies the
signature bytes.

Unsigned bundles keep their current integrity behaviour and report authenticity
as `unsigned`. A caller can pass `requireSignature: true` to reject them. A
signature present with no matching trusted key reports `untrusted` and fails
verification.

The demo key pair was generated for the sample bundle. Only the public key and
the signature are committed. The private key was discarded.

## Consequences

- A reviewer can separate integrity from authenticity in the UI and CLI.
- Trust distribution and revocation become explicit reviewer responsibilities.
- Key rotation works by keeping old and new public keys in the trust store and
  selecting one by `keyId`.
- The bundle schema stays at version 1. Signature fields are outside the hashed
  payload, so existing unsigned bundles remain valid.

## Alternatives rejected

- Embed the public key in the bundle: self-signed bundles give no assurance.
- Use HMAC with a shared secret: the verifier could forge signatures and would
  need a secret.
- Make signatures mandatory: breaks simple integrity-only workflows and older
  bundles.
- Add a certificate authority or transparency log: useful later, but far beyond
  the scope of a local portfolio piece.
