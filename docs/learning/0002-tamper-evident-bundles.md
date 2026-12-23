# Learning note: tamper-evident bundles

- Concept: hash what you export, recompute it on receipt, and call out the difference between integrity and authenticity.
- Why this choice: an auditor can spot changed evidence without giving the verifier a private key or live access.
- Alternative rejected: trusting a stored hash field that does not cover review decisions or the report.
- What changes at 10x: Merkle proofs keep verification fast and allow selective disclosure of records.
- Read next: RFC 8785 JSON Canonicalization Scheme and Sigstore bundle verification.
