# Glossary

Terms used by the Control Evidence Workbench and the rest of this portfolio.

- **Control**: a requirement that describes a security outcome.
- **Control pack**: a versioned set of controls for a framework or standard.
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
- **Verifier**: a local tool that recomputes digests and derives the report again from an evidence bundle.
- **Tamper-evident**: an edit can be detected, but the file is not signed and an attacker who rewrites everything can recompute the hashes.
- **Control Evidence Workbench**: the first portfolio piece in this repo.
- **Evidence Bundle Verifier**: the second portfolio piece. It checks an exported bundle and shows any integrity issue with its JSON path.
