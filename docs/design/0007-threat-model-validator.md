# Design brief: Threat Model Validator

- Status: accepted for seventh build
- Date: 2026-12-24
- Owner: Oli Treadwell

## Round 1: frame

### Problem

A threat model becomes stale when a threat loses its mitigation, points at a deleted asset, has no verification evidence, or carries an expired risk acceptance. A text document cannot show those gaps before an interview, review, or audit.

### User and moment

A security engineer reviews the portfolio's trust boundaries before an interview or architecture review. They open the threat model page and check that every threat has an owner, a real asset and boundary, a mitigation, verification evidence, and a valid risk decision.

### Success

The clean demo model is valid across all six STRIDE categories. A simulated broken model reports unknown asset and boundary references, missing mitigation, missing verification, missing owner, expired risk acceptance, and unmitigated high risk with exact paths. The same validator runs from the shell.

### Non-goals

- No automatic threat generation.
- No penetration test result or live system scan.
- No claim that a mitigation is effective just because a record exists.
- No replacement for a human architecture review.

### Constraints

- Model data is JSON with assets, trust boundaries, and STRIDE threats.
- Every non-accepted threat needs at least one mitigation and one verification string.
- Accepted risk needs a reason, owner, and future expiry.
- Validation is deterministic and runs in the browser and from the shell.

## Round 2: sketch

### Modules

- **threat-model**: types and validator for assets, boundaries, threats, mitigations, and risk acceptance.
- **demo-threat-model**: deterministic clean model and one broken model for the public page.
- **threat-model-cli**: reads a JSON model, validates it, and prints text or JSON.
- **threat-model-ui**: shows validation status, issues, boundaries, and threats grouped by STRIDE category.

### Seams

- **Model input**: a typed `ThreatModel` value produces one validation result.
- **JSON input**: one parser checks shape before the validator sees untrusted input.
- **Issue codes**: validation returns code, severity, path, and message for the UI and CLI.

### State

The model is input. Validation, counts, and category summaries are derived. The UI keeps the JSON text and current result in memory.

### Data shape

- `ThreatAsset`: id, name, description, owner.
- `TrustBoundary`: id, name, description, from, to.
- `ThreatEntry`: id, title, STRIDE category, asset id, boundary id, scenario, impact, likelihood, residual risk, status, owner, mitigations, optional risk acceptance.
- `ThreatMitigation`: id, description, verification.
- `RiskAcceptance`: reason, owner, expires at.
- `ThreatModelValidationResult`: status, model metadata, summary, category counts, and issues.

### Interfaces

- `validateThreatModel(model): ThreatModelValidationResult`
- `validateThreatModelJson(text): ThreatModelValidationResult`
- `pnpm run validate:threat-model <model.json> [--json]`
- `/threat-model` route

### First slice

Build a nine-threat model for the portfolio's own trust boundaries: bundle tampering, report drift, ledger rewrite, private key exposure, self-signed bundles, oversized input, key rotation, key file permissions, and a time-boxed accepted browser risk. Validate the clean model, then simulate broken references and missing evidence.

## Round 3: stress

### Failure

Malformed JSON, oversized input, missing fields, invalid timestamps, and bad STRIDE values return an invalid result with a path. A missing asset or boundary makes the model invalid. An expired risk acceptance is invalid at the model's assessment time.

### Volume

Validation is linear in threats and mitigations. At 100x, the page needs category filters and the CLI needs pagination or a summary-only mode.

### Reversibility

The model schema is versioned. Adding optional fields is safe. Renaming STRIDE category ids or required fields needs a schema version bump.

### Trust

The model is documentation, not proof. A verification path shows where evidence should exist. The reviewer still checks that the test or control actually covers the threat.

### Cost

Validation is local and has no network or storage cost. The recurring cost is reviewing the model when trust boundaries or controls change.

## Build order

1. Add the design brief, ADR, glossary entries, and learning note. Check: links resolve.
2. Add threat model types and validator with tests. Check: clean model passes and every broken rule has a code.
3. Add clean and broken demo models with tests. Check: clean demo is valid and broken demo reports the expected issues.
4. Add JSON parser, CLI formatter, and script. Check: valid file exits 0, invalid model exits 1, missing file exits 2.
5. Add the `/threat-model` page and component tests. Check: clean, broken, and invalid JSON states render.
6. Add navigation, sitemap, e2e, accessibility, smoke, README, walkthrough, and screenshot. Check: `pnpm run check` passes.
