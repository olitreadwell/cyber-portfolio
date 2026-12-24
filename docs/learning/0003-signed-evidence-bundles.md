# Learning note: signed evidence bundles

- Concept: hashes detect edits, signatures bind a bundle to a key, and a trust store decides which keys the reviewer accepts.
- Why this choice: the verifier stays offline and needs no shared secret, while the signing key never leaves the producer.
- Alternative rejected: storing a public key inside the bundle, which only proves the bundle signed itself.
- What changes at 10x: trust store lookup needs an index and revocation needs a publication channel.
- Read next: RFC 8032 Ed25519, RFC 8785 JSON Canonicalization Scheme, and Sigstore trust root design.
