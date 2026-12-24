# ADR 0008: Validate threat models with explicit evidence and expiring risk acceptance

- Status: accepted
- Date: 2026-12-24

## Context

A threat model is useful during a review only when its links still resolve. A threat can point at a removed asset, reuse an id, carry a mitigation with no verification, or keep an accepted risk past its expiry. Those failures are easy to miss in prose.

## Decision

Store the threat model as versioned JSON with assets, trust boundaries, STRIDE threats, mitigations, and optional risk acceptance. Each threat must reference an existing asset and boundary, have an owner, and carry at least one mitigation with a verification string unless it is accepted. Accepted risk needs a reason, owner, and future expiry measured against the model's `assessedAt` time.

Validate references, duplicates, ownership, mitigation coverage, verification coverage, high residual risk, and expired acceptance. Return structured issue codes with JSON paths. Treat the verification string as a pointer to evidence, not proof that the mitigation works.

## Consequences

- The portfolio has a reusable model of its own trust boundaries.
- Missing evidence and stale risk acceptance fail validation with a specific path.
- The browser page and CLI share one validator.
- The model needs a review when assets, boundaries, or test paths change.

## Alternatives rejected

- Prose threat model only: easy to read, but links and ownership drift silently.
- Require every threat to be mitigated: blocks time-boxed risk acceptance and hides real residual risk.
- Treat a verification string as proof: a path can exist while the test checks the wrong thing.
- Add automated threat generation: hides the human judgement that makes a threat model useful.
