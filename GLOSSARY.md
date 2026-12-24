# Glossary

Terms used by the Control Evidence Workbench and the rest of this portfolio.

- **Control**: a requirement that describes a security outcome.
- **Control pack**: a versioned set of controls for a framework or standard.
- **Crosswalk**: a set of mappings from source controls to controls in other frameworks.
- **Mapping**: one link from a source control to a target control with a coverage level and rationale.
- **Mapping catalog**: versioned target frameworks and target controls that a crosswalk must resolve against.
- **Mapping coverage**: the share of source controls with a valid mapping to a target framework.
- **Partial mapping**: a real link that covers only part of the source control outcome. It is a warning, not broken references.
- **Check**: an automated or manual procedure that produces evidence for a control.
- **Check run**: one execution of a check against a target.
- **Target**: the system or snapshot being assessed.
- **Evidence**: a timestamped and hashed record of what a check observed.
- **Evidence ledger**: an append-only list of evidence records.
- **Review**: a human accept or reject decision on an evidence record.
- **Exception**: a time-boxed accepted gap with an owner and an expiry date.
- **Coverage**: the share of controls with at least one passing or accepted evidence record.
- **Audit report**: an exported summary of control status, evidence, reviews, and exceptions.
- **Evidence bundle**: a versioned JSON package of a control pack, target summary, ledger, exceptions, report, and integrity manifest.
- **Bundle manifest**: digests for every evidence record, the exceptions, the report, and the bundle payload.
- **Bundle signature**: an optional Ed25519 signature over a canonical payload containing the bundle digest, key id, and signing time.
- **Trust store**: the verifier-owned list of public keys it accepts, with owner, validity window, and revocation fields.
- **Signing key**: an Ed25519 key pair. Only the public key belongs in a trust store. The private key never belongs in the repository or bundle.
- **Private key file**: a local file holding one Ed25519 private key as hex. It must be owner-only and never enters the repository or bundle.
- **Key rotation**: adding a new trusted key with a new key id while old bundles still verify with the old key.
- **Revocation**: marking a trusted key as no longer acceptable so signatures from it fail at verification time.
- **Authenticity**: evidence that a trusted key produced the bundle. Separate from integrity, which only shows that the bundle was not edited after export.
- **Verifier**: a local tool that recomputes digests and derives the report again from an evidence bundle.
- **Tamper-evident**: an edit can be detected. Without a valid signature, an attacker who rewrites everything can recompute the hashes.
- **Control Evidence Workbench**: the first portfolio piece in this repo.
- **Evidence Bundle Verifier**: the second portfolio piece. It checks an exported bundle and shows any integrity issue with its JSON path.
- **Evidence bundle comparison**: a structured diff between a baseline bundle and a current bundle by stable identifiers.
- **Baseline bundle**: the earlier verified bundle used as the reference point for drift.
- **Current bundle**: the later verified bundle under review for changes since the baseline.
- **Drift report**: the human-readable record of control, evidence, review, exception, and signature changes between two bundles.
- **Compatibility warning**: a comparison warning that the target, pack, version, or timestamp order makes the drift less meaningful.
