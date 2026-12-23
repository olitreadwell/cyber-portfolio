# ADR 0003: Detect bundle edits with canonical SHA-256 manifests

- Status: accepted
- Date: 2026-12-23

## Context

The workbench hashes each evidence payload, but review fields sit outside that hash. A package
that leaves the app also needs to prove that its report matches its ledger and that no record was
edited between export and review.

## Decision

Wrap exported workbench state in a versioned bundle. Hash every full evidence record and exception
with SHA-256 over canonical JSON. Hash the derived report and the rest of the bundle payload.
Store those digests in a manifest and recompute every one during verification.

This slice does not sign bundles. It detects edits and drift, but an attacker who controls the
whole file can recompute the manifest. Signing belongs in a later slice with explicit key
ownership and rotation.

## Consequences

- A reviewer can detect changed evidence, review decisions, exceptions, and reports offline.
- The bundle schema and canonical JSON rule become versioned interfaces.
- The verifier must distinguish integrity checks from authenticity claims in its language.

## Alternatives rejected

- Trust the stored `contentHash` only: misses edits to review fields and the report.
- Sign with an embedded demo key: looks stronger than it is and teaches unsafe key handling.
- Store the report as the source of truth: stops an auditor from checking the derivation.
