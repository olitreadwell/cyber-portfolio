# ADR 0002: Use a bundled sample target for the public demo

- Status: accepted
- Date: 2026-12-23

## Context

The portfolio needs a demo that anyone can run without credentials or access to
a real company system. The workbench should still show how a real adapter would
work.

## Decision

The public demo runs against a bundled sample target. Check adapters read from a
target snapshot interface. A future GitHub or cloud adapter can implement the
same interface and require explicit credentials outside the demo.

## Consequences

- The demo is safe to run and test offline.
- The adapter seam proves the design without pretending to test real systems.
- Live adapters need their own permission, retry, and rate-limit work.
