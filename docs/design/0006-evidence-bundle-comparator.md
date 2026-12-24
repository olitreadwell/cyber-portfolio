# Design brief: Evidence Bundle Comparator

- Status: accepted for sixth build
- Date: 2026-12-24
- Owner: Oli Treadwell

## Round 1: frame

### Problem

An auditor can verify one bundle, but a second audit needs a different question answered. What
changed since the baseline? A raw JSON diff is noisy because timestamps, bundle ids, hashes, and
signature bytes change every run. A reviewer needs a short list of control, evidence, review,
exception, and signature changes.

### User and moment

A security lead compares last week's exported bundle with this week's export. They open the
comparator, paste both bundles, and look for regressions: lost evidence, reversed reviews, new
exceptions, coverage drops, and signing key changes.

### Success

Comparing two bundles shows coverage movement, control status changes, added and removed evidence,
review changes, exception changes, signature key changes, and compatibility warnings. Comparing a
bundle with itself reports no drift. Invalid bundles are refused before comparison.

### Non-goals

- No trust decision. The comparator does not replace the signature verifier or a trust store.
- No new evidence collection or live system access.
- No semantic comparison of free-text summaries.
- No cross-target assurance claim when targets or control packs differ.

### Constraints

- Compare only bundles whose payload integrity passes the existing verifier.
- Compare by stable identifiers: evidence id, exception id, control id, target id, and pack id.
- Use each bundle's own generation time to derive exception status.
- Run in the browser and from the shell with the same domain module.

## Round 2: sketch

### Modules

- **bundle-comparator**: compares two verified bundles and produces structured drift.
- **comparison-report**: renders the drift as plain text and Markdown.
- **comparison-cli**: reads two files, verifies payload integrity, and prints text, JSON, or Markdown.
- **comparator-ui**: accepts baseline and current JSON, shows drift, and downloads the report.

### Seams

- **Bundle integrity**: reuse the existing verifier on payloads with any signature removed, so a
  signed bundle can be compared without a trust store.
- **Comparison input**: two `EvidenceBundle` values produce one pure comparison result.
- **Report output**: plain text, JSON, and Markdown all render from the same result.

### State

The baseline and current bundles are inputs. The drift result is derived and never stored. The UI
keeps the two JSON texts in memory while the page is open.

### Data shape

- `BundleComparison`: status, compatibility, snapshot metadata, coverage change, signature
  summary, warnings, and lists of control, evidence, review, and exception changes.
- `ControlStatusChange`: control id, title, baseline status, current status, and evidence counts.
- `EvidenceComparisonChange`: record id, kind, check id, control ids, and changed fields.
- `EvidenceExceptionChange`: exception id, control id, kind, derived status, owner, expiry, and
  changed fields.

### Interfaces

- `compareEvidenceBundles(baseline, current): BundleComparison`
- `compareEvidenceBundleJson(baselineText, currentText): BundleComparisonOutcome`
- `renderBundleComparisonMarkdown(comparison): string`
- `compareBundleFiles(baselinePath, currentPath, options): BundleCompareFileOutcome`
- `pnpm run compare:bundles <baseline.json> <current.json> [--json | --markdown]`

### First slice

Compare the clean demo bundle with a later bundle that accepts MFA, adds accepted restore evidence,
records one exception, and loses its signature. The page shows 50% to 75% coverage, three control
changes, one added record, one review change, one new exception, and a signature removal.

## Round 3: stress

### Failure

Missing files return exit `2`. Malformed JSON, invalid bundle integrity, and oversized input return
exit `1` with the verifier issue codes. A different target or pack produces a warning and marks the
comparison as not comparable, while still showing the diff for inspection.

### Volume

Comparison is linear in record and exception counts. At 100x, indexed maps already handle lookup.
The next limit is rendering thousands of changed rows, which needs grouping and pagination.

### Reversibility

The comparison result is derived, so its shape can change without migrating stored data. The CLI
JSON output is a public interface, so additive fields are safe and renames need a version bump.

### Trust

Both bundles are untrusted input. Comparison does not establish authenticity. A signature key
change is metadata only until the verifier checks the key against the reviewer's trust store.

### Cost

Integrity verification and comparison are local CPU work. There is no network or storage cost.

## Build order

1. Add the design brief, ADR, glossary entries, and learning note. Check: links resolve.
2. Add comparator types and pure comparison logic. Check: changed, removed, and unchanged cases pass.
3. Add JSON input handling, Markdown rendering, and CLI. Check: valid files compare and invalid files fail.
4. Add the `/compare` page and deterministic demo. Check: drift sample and unchanged sample render.
5. Update README, walkthrough, e2e, accessibility, screenshot, and smoke checks. Check: `pnpm run check` passes.
