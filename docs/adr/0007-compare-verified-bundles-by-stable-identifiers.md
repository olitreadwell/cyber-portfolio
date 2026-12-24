# ADR 0007: Compare verified bundles by stable identifiers

- Status: accepted
- Date: 2026-12-24

## Context

Two exports from the same target contain different bundle ids, timestamps, record digests, report
digests, and signature bytes. A text diff shows every line as changed and hides the review
question. A comparator also needs to work on signed bundles without asking every user to configure
a trust store.

## Decision

Verify the payload integrity of each bundle after removing any signature, then compare the two
verified bundles by stable identifiers. Evidence records match by `id`, exceptions by `id`,
controls by control id, and signatures by `keyId` and presence. Derive exception status at each
bundle's own `generatedAt` time.

Report compatibility warnings when target ids, pack ids, pack versions, or timestamp order do not
line up. A high severity warning sets `comparable` to false. The comparison still returns the
diff for inspection.

The comparator reports signature metadata. It does not decide whether the signing key is trusted.
That decision stays with the verifier and its trust store.

## Consequences

- Repeated exports become short drift reports instead of large text diffs.
- A signed bundle can be compared without a trust store while payload integrity still holds.
- A signature key change is visible, but authenticity remains a separate check.
- New bundle fields need an explicit comparator rule to appear in changed fields.

## Alternatives rejected

- Raw JSON text diff: noisy and unreadable because every digest changes.
- Compare only reports: hides which evidence record or review changed.
- Re-run checks during comparison: adds system access and turns a review tool into an assessment tool.
- Require a trust store for every comparison: blocks integrity review and mixes two separate decisions.
