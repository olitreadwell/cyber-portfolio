# ADR 0001: Use an immutable evidence ledger

- Status: accepted
- Date: 2026-12-23

## Context

An audit report is only useful if a reviewer can trace each claim back to what a
check observed. Mutable rows make it hard to tell whether evidence changed after
review.

## Decision

Evidence records are append-only. Each record carries a content hash and a
versioned schema. A review adds a new review event or a review field that only
moves from `unreviewed` to `accepted` or `rejected` once.

## Consequences

- Reports can verify that evidence did not change after review.
- Corrections require a new evidence record that points at the old one.
- The ledger needs a small migration path when the schema changes.

## Alternatives rejected

- Editing evidence rows in place: simpler, but destroys auditability.
- Storing only a status: smaller, but loses the reason and source.
